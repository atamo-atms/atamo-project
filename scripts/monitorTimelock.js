require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const TIMELOCK_ADDRESS = (process.env.TIMELOCK_ADDRESS || "").trim();
const PRIMARY_RPC_URL = process.env.MAINNET_RPC_MONITORING_URL;
const SECONDARY_RPC_URL = process.env.MAINNET_RPC_MONITORING_URL_2 || "";

if (!ethers.isAddress(TIMELOCK_ADDRESS)) {
  throw new Error("Missing or invalid TIMELOCK_ADDRESS in .env");
}

if (!PRIMARY_RPC_URL) {
  throw new Error("Missing MAINNET_RPC_MONITORING_URL in .env");
}

const HIGH_RISK_ALERT_MODE =
  String(process.env.HIGH_RISK_ALERT_MODE || "true").toLowerCase() === "true";

const PAST_SCAN_BLOCKS = Number(process.env.PAST_SCAN_BLOCKS || 50000);
const HEALTHCHECK_INTERVAL_MS = Number(process.env.HEALTHCHECK_INTERVAL_MS || 30000);
const RECONNECT_DELAY_MS = Number(process.env.RECONNECT_DELAY_MS || 5000);
const MONITORING_LOG_DIR = process.env.MONITORING_LOG_DIR || "monitoring-logs";
const RECONNECT_CATCHUP_BLOCKS = Number(process.env.RECONNECT_CATCHUP_BLOCKS || 2000);
const MAX_SEEN_LOG_KEYS = Number(process.env.MAX_SEEN_LOG_KEYS || 20000);

const LOG_DIR = path.resolve(process.cwd(), MONITORING_LOG_DIR);
fs.mkdirSync(LOG_DIR, { recursive: true });

const TEXT_LOG_PATH = path.join(LOG_DIR, "monitorTimelock.log");
const JSON_LOG_PATH = path.join(LOG_DIR, "monitorTimelock.jsonl");

const TIMELOCK_ABI = [
  "event OperationScheduled(bytes32 indexed id, address indexed target, uint64 executeAfter, uint64 executeBefore, bytes32 indexed salt, bytes32 predecessor)",
  "event OperationExecuted(bytes32 indexed id, address indexed target)",
  "event OperationCancelled(bytes32 indexed id, address indexed canceller)",
  "event OperationRescheduled(bytes32 indexed id, uint64 newExecuteAfter, uint64 newExecuteBefore)",
  "event MinDelayUpdated(uint64 newMinDelay)",
  "event GracePeriodUpdated(uint64 newGracePeriod)",
  "event GuardianUpdated(address indexed newGuardian)",
  "event TimelockSynced(bytes32 indexed id, uint256 indexed chainId)",

  "function minDelay() view returns (uint64)",
  "function gracePeriod() view returns (uint64)",
  "function guardian() view returns (address)",
  "function isReady(bytes32 id) view returns (bool)",
  "function isDone(bytes32 id) view returns (bool)",
  "function operations(bytes32 id) view returns (uint64 executeAfter, uint64 executeBefore, bool executed, bool cancelled)"
];

const TARGET_ABI_FRAGMENTS = [
  "function mintByTimelock(address to, uint256 amountBaseUnits)",
  "function pause()",
  "function unpause()",
  "function requestUpgrade(bytes32 commitHash)",
  "function approveUpgrade(address newImplementation, string secret, uint256 nonce)",
  "function upgradeToAndCall(address newImplementation, bytes data)",

  "function setMinDelay(uint64 newMinDelay)",
  "function setGracePeriod(uint64 newGracePeriod)",
  "function setGuardian(address newGuardian)",
  "function emitSync(bytes32 id)",

  "function expireProposal(uint256 proposalId)",
  "function linkProposalExecution(uint256 proposalId, uint256 governanceProposalId, bytes32 timelockOperationId)",
  "function markProposalExecuted(uint256 proposalId)",
  "function cancelProposal(uint256 proposalId)",
  "function recoverForeignToken(address foreignToken, address to, uint256 amount)"
];

const timelockInterface = new ethers.Interface(TIMELOCK_ABI);
const targetInterface = new ethers.Interface(TARGET_ABI_FRAGMENTS);

let wsProvider;
let contract;
let currentRpcIndex = 0;
let reconnectTimer = null;
let healthTimer = null;
let started = false;
let lastSeenBlock = 0;
let isShuttingDown = false;

const rpcUrls = [PRIMARY_RPC_URL, SECONDARY_RPC_URL].filter(Boolean);
const seenLogKeys = new Set();
const seenLogOrder = [];

// operationId => known scheduled metadata
const operationCache = new Map();

function nowIso() {
  return new Date().toISOString();
}

function appendText(line) {
  fs.appendFileSync(TEXT_LOG_PATH, `${line}\n`);
}

function appendJson(obj) {
  fs.appendFileSync(JSON_LOG_PATH, `${JSON.stringify(obj)}\n`);
}

function log(level, message, extra = {}) {
  const ts = nowIso();
  const line = `[${ts}] [${level}] ${message}`;
  console.log(line);
  appendText(line);
  appendJson({ ts, level, message, ...extra });
}

function safeStringify(value) {
  return JSON.stringify(
    value,
    (_, v) => (typeof v === "bigint" ? v.toString() : v),
    2
  );
}

function formatValue(v) {
  if (typeof v === "bigint") return v.toString();

  if (Array.isArray(v)) {
    return v.map(formatValue);
  }

  if (v && typeof v === "object") {
    const out = {};
    for (const [k, val] of Object.entries(v)) {
      if (!Number.isNaN(Number(k))) continue;
      out[k] = formatValue(val);
    }
    return out;
  }

  return v;
}

function normalizeHex(data) {
  if (!data) return "0x";
  return data.startsWith("0x") ? data : `0x${data}`;
}

function selector(hexData) {
  const data = normalizeHex(hexData);
  return data.length >= 10 ? data.slice(0, 10) : data;
}

function getLogKey(rawLog) {
  const txHash = rawLog.transactionHash || "noTxHash";
  const logIndex = rawLog.index ?? rawLog.logIndex ?? "noIndex";
  const blockNumber = rawLog.blockNumber ?? "noBlock";
  return `${blockNumber}:${txHash}:${logIndex}`;
}

function rememberLogKey(key) {
  if (seenLogKeys.has(key)) return false;

  seenLogKeys.add(key);
  seenLogOrder.push(key);

  while (seenLogOrder.length > MAX_SEEN_LOG_KEYS) {
    const oldest = seenLogOrder.shift();
    if (oldest) seenLogKeys.delete(oldest);
  }

  return true;
}

function decodeCalldata(data, depth = 0) {
  const hexData = normalizeHex(data);

  if (hexData === "0x") {
    return {
      ok: true,
      name: "(empty)",
      signature: "(empty)",
      selector: "0x",
      args: [],
      raw: "0x"
    };
  }

  try {
    const parsed = targetInterface.parseTransaction({ data: hexData });

    const decoded = {
      ok: true,
      name: parsed.name,
      signature: parsed.signature,
      selector: selector(hexData),
      args: formatValue(parsed.args),
      raw: hexData
    };

    if (depth < 2 && parsed.name === "upgradeToAndCall" && parsed.args?.length >= 2) {
      const innerData = parsed.args[1];
      decoded.innerRaw = typeof innerData === "string" ? innerData : "0x";
      decoded.innerDecoded = decodeCalldata(decoded.innerRaw, depth + 1);
    }

    return decoded;
  } catch (_) {
    return {
      ok: false,
      name: "unknown",
      signature: "unknown",
      selector: selector(hexData),
      raw: hexData,
      note: "Calldata selector not present in local ABI fragment set"
    };
  }
}

function rankRisk(decoded) {
  if (!decoded) return { score: 1, reasons: ["Unknown calldata"] };

  const name = decoded.name || "unknown";
  const reasons = [];
  let score = 1;

  if (name === "upgradeToAndCall") {
    score = 5;
    reasons.push("UUPS proxy upgrade execution");
  }

  if (name === "requestUpgrade" || name === "approveUpgrade") {
    score = Math.max(score, 5);
    reasons.push("Token upgrade approval lifecycle action");
  }

  if (name === "mintByTimelock") {
    score = Math.max(score, 4);
    reasons.push("Token mint action");
  }

  if (name === "setMinDelay" || name === "setGracePeriod" || name === "setGuardian") {
    score = Math.max(score, 4);
    reasons.push("Timelock security parameter change");
  }

  if (name === "recoverForeignToken") {
    score = Math.max(score, 4);
    reasons.push("Asset recovery action");
  }

  if (name === "cancelProposal" || name === "markProposalExecuted" || name === "linkProposalExecution") {
    score = Math.max(score, 3);
    reasons.push("Vault proposal lifecycle controller action");
  }

  if (name === "pause" || name === "unpause") {
    score = Math.max(score, 2);
    reasons.push("Protocol availability control");
  }

  if (decoded.innerDecoded) {
    score = Math.max(score, 5);
    reasons.push("Nested initializer/call payload detected");
  }

  if (reasons.length === 0) {
    reasons.push("Known low-risk or informational action");
  }

  return { score, reasons };
}

function renderDecoded(decoded, indent = "") {
  if (!decoded) return `${indent}- decode: unavailable`;

  const lines = [];
  lines.push(`${indent}- function: ${decoded.name}`);
  lines.push(`${indent}- selector: ${decoded.selector || "n/a"}`);
  lines.push(`${indent}- signature: ${decoded.signature}`);

  if (decoded.args !== undefined) {
    lines.push(`${indent}- args: ${safeStringify(decoded.args)}`);
  }

  if (decoded.note) {
    lines.push(`${indent}- note: ${decoded.note}`);
  }

  if (decoded.innerDecoded) {
    lines.push(`${indent}- nested call:`);
    lines.push(renderDecoded(decoded.innerDecoded, `${indent}  `));
  }

  return lines.join("\n");
}

function renderRiskBanner(risk) {
  if (!risk) return "Risk: unknown";

  const label =
    risk.score >= 5
      ? "CRITICAL"
      : risk.score >= 4
      ? "HIGH"
      : risk.score >= 3
      ? "MEDIUM"
      : "LOW";

  return `Risk: ${label} (score ${risk.score}/5) | ${risk.reasons.join("; ")}`;
}

async function enrichOperationState(id) {
  if (!contract) return {};

  const out = {};

  try {
    const op = await contract.operations(id);
    out.executeAfter = op.executeAfter.toString();
    out.executeBefore = op.executeBefore.toString();
    out.executed = op.executed;
    out.cancelled = op.cancelled;
  } catch (_) {}

  try {
    out.isReady = await contract.isReady(id);
  } catch (_) {}

  try {
    out.isDone = await contract.isDone(id);
  } catch (_) {}

  return out;
}

function readyIsoFromTimestamp(value) {
  if (!value || value === "0") return "unknown";
  return new Date(Number(value) * 1000).toISOString();
}

async function analyzeScheduled(args, logMeta) {
  const state = await enrichOperationState(args.id);

  operationCache.set(args.id, {
    id: args.id,
    target: args.target,
    executeAfter: args.executeAfter.toString(),
    executeBefore: args.executeBefore.toString(),
    salt: args.salt,
    predecessor: args.predecessor
  });

  const messageLines = [
    `OperationScheduled: operation ${args.id}`,
    `Target: ${args.target}`,
    `Execute after: ${args.executeAfter.toString()} (${readyIsoFromTimestamp(args.executeAfter.toString())})`,
    `Execute before: ${args.executeBefore.toString()} (${readyIsoFromTimestamp(args.executeBefore.toString())})`,
    `Salt: ${args.salt}`,
    `Predecessor: ${args.predecessor}`,
    "Note: this custom Timelock event does not include calldata, so calldata cannot be decoded from OperationScheduled alone."
  ];

  log("INFO", messageLines.join("\n"), {
    event: "OperationScheduled",
    operationId: args.id,
    target: args.target,
    executeAfter: args.executeAfter.toString(),
    executeBefore: args.executeBefore.toString(),
    salt: args.salt,
    predecessor: args.predecessor,
    operationState: state,
    ...logMeta
  });
}

async function analyzeExecuted(args, logMeta) {
  const cached = operationCache.get(args.id);
  const state = await enrichOperationState(args.id);

  const messageLines = [
    `OperationExecuted: operation ${args.id}`,
    `Target: ${args.target}`,
    cached
      ? `Cached schedule: executeAfter=${cached.executeAfter}, executeBefore=${cached.executeBefore}, salt=${cached.salt}`
      : "Cached schedule: not found in this monitor session/log scan",
    "Note: OperationExecuted does not include calldata in your custom Timelock, so this monitor cannot decode the executed call."
  ];

  log("WARN", messageLines.join("\n"), {
    event: "OperationExecuted",
    operationId: args.id,
    target: args.target,
    cachedSchedule: cached || null,
    operationState: state,
    ...logMeta
  });
}

function handleCancelled(args, logMeta) {
  log("WARN", `OperationCancelled: operation ${args.id} by ${args.canceller}`, {
    event: "OperationCancelled",
    operationId: args.id,
    canceller: args.canceller,
    ...logMeta
  });
}

function handleRescheduled(args, logMeta) {
  log("WARN", [
    `OperationRescheduled: operation ${args.id}`,
    `New execute after: ${args.newExecuteAfter.toString()} (${readyIsoFromTimestamp(args.newExecuteAfter.toString())})`,
    `New execute before: ${args.newExecuteBefore.toString()} (${readyIsoFromTimestamp(args.newExecuteBefore.toString())})`
  ].join("\n"), {
    event: "OperationRescheduled",
    operationId: args.id,
    newExecuteAfter: args.newExecuteAfter.toString(),
    newExecuteBefore: args.newExecuteBefore.toString(),
    ...logMeta
  });
}

function handleMinDelayUpdated(args, logMeta) {
  log(HIGH_RISK_ALERT_MODE ? "ALERT" : "WARN", `MinDelayUpdated: ${args.newMinDelay.toString()} seconds`, {
    event: "MinDelayUpdated",
    newMinDelay: args.newMinDelay.toString(),
    ...logMeta
  });
}

function handleGracePeriodUpdated(args, logMeta) {
  log(HIGH_RISK_ALERT_MODE ? "ALERT" : "WARN", `GracePeriodUpdated: ${args.newGracePeriod.toString()} seconds`, {
    event: "GracePeriodUpdated",
    newGracePeriod: args.newGracePeriod.toString(),
    ...logMeta
  });
}

function handleGuardianUpdated(args, logMeta) {
  log(HIGH_RISK_ALERT_MODE ? "ALERT" : "WARN", `GuardianUpdated: ${args.newGuardian}`, {
    event: "GuardianUpdated",
    newGuardian: args.newGuardian,
    ...logMeta
  });
}

function handleTimelockSynced(args, logMeta) {
  log("INFO", `TimelockSynced: operation=${args.id} chainId=${args.chainId.toString()}`, {
    event: "TimelockSynced",
    operationId: args.id,
    chainId: args.chainId.toString(),
    ...logMeta
  });
}

async function processLog(rawLog, source) {
  const logKey = getLogKey(rawLog);

  if (!rememberLogKey(logKey)) {
    return;
  }

  let parsed;

  try {
    parsed = timelockInterface.parseLog(rawLog);
  } catch (_) {
    log("WARN", `Unrecognized log from timelock: topic0=${rawLog.topics?.[0] || "n/a"}`, {
      source,
      rawLog,
      logKey
    });
    return;
  }

  const baseMeta = {
    source,
    logKey,
    blockNumber: rawLog.blockNumber,
    transactionHash: rawLog.transactionHash,
    logIndex: rawLog.index ?? rawLog.logIndex
  };

  if (rawLog.blockNumber && rawLog.blockNumber > lastSeenBlock) {
    lastSeenBlock = rawLog.blockNumber;
  }

  const args = parsed.args;
  const name = parsed.name;

  switch (name) {
    case "OperationScheduled":
      await analyzeScheduled(args, baseMeta);
      break;

    case "OperationExecuted":
      await analyzeExecuted(args, baseMeta);
      break;

    case "OperationCancelled":
      handleCancelled(args, baseMeta);
      break;

    case "OperationRescheduled":
      handleRescheduled(args, baseMeta);
      break;

    case "MinDelayUpdated":
      handleMinDelayUpdated(args, baseMeta);
      break;

    case "GracePeriodUpdated":
      handleGracePeriodUpdated(args, baseMeta);
      break;

    case "GuardianUpdated":
      handleGuardianUpdated(args, baseMeta);
      break;

    case "TimelockSynced":
      handleTimelockSynced(args, baseMeta);
      break;

    default:
      log("INFO", `Unhandled but decoded event ${name}`, {
        event: name,
        args: formatValue(args),
        ...baseMeta
      });
  }
}

async function pastEventScan() {
  const currentBlock = await wsProvider.getBlockNumber();
  const fromBlock = Math.max(0, currentBlock - PAST_SCAN_BLOCKS);

  log("INFO", `Startup scan beginning from block ${fromBlock} to ${currentBlock}`, {
    event: "startup_scan_begin",
    fromBlock,
    toBlock: currentBlock
  });

  const logs = await wsProvider.getLogs({
    address: TIMELOCK_ADDRESS,
    fromBlock,
    toBlock: currentBlock
  });

  log("INFO", `Startup scan found ${logs.length} timelock log(s)`, {
    event: "startup_scan_count",
    count: logs.length,
    fromBlock,
    toBlock: currentBlock
  });

  for (const rawLog of logs) {
    await processLog(rawLog, "startup_scan");
  }

  lastSeenBlock = currentBlock;
}

async function catchUpMissedLogs() {
  if (!lastSeenBlock) return;

  const currentBlock = await wsProvider.getBlockNumber();
  const fromBlock = Math.max(0, lastSeenBlock - 1, currentBlock - RECONNECT_CATCHUP_BLOCKS);
  const toBlock = currentBlock;

  if (toBlock < fromBlock) return;

  log("INFO", `Reconnect catch-up scan from block ${fromBlock} to ${toBlock}`, {
    event: "reconnect_catchup_begin",
    fromBlock,
    toBlock
  });

  const logs = await wsProvider.getLogs({
    address: TIMELOCK_ADDRESS,
    fromBlock,
    toBlock
  });

  log("INFO", `Reconnect catch-up found ${logs.length} timelock log(s)`, {
    event: "reconnect_catchup_count",
    count: logs.length,
    fromBlock,
    toBlock
  });

  for (const rawLog of logs) {
    await processLog(rawLog, "reconnect_catchup");
  }

  if (currentBlock > lastSeenBlock) {
    lastSeenBlock = currentBlock;
  }
}

function clearRuntimeTimers() {
  if (healthTimer) {
    clearInterval(healthTimer);
    healthTimer = null;
  }

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

async function shutdownProvider() {
  clearRuntimeTimers();

  if (contract) {
    try {
      contract.removeAllListeners();
    } catch (_) {}
    contract = null;
  }

  if (wsProvider) {
    try {
      wsProvider.removeAllListeners();
    } catch (_) {}
    try {
      wsProvider.destroy();
    } catch (_) {}
    wsProvider = null;
  }
}

function scheduleReconnect(reason) {
  if (isShuttingDown || reconnectTimer) return;

  log("WARN", `Scheduling reconnect in ${RECONNECT_DELAY_MS} ms (${reason})`, {
    event: "reconnect_scheduled",
    reason,
    delayMs: RECONNECT_DELAY_MS
  });

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    currentRpcIndex = (currentRpcIndex + 1) % rpcUrls.length;
    await start(`reconnect:${reason}`);
  }, RECONNECT_DELAY_MS);
}

function installProviderEventHooks(provider) {
  const websocket = provider.websocket;
  if (!websocket) return;

  websocket.on("open", () => {
    log("INFO", `WebSocket connected: ${rpcUrls[currentRpcIndex]}`, {
      event: "ws_open",
      rpcUrl: rpcUrls[currentRpcIndex]
    });
  });

  websocket.on("close", (code) => {
    log("WARN", `WebSocket closed with code ${code}`, {
      event: "ws_close",
      code
    });
    scheduleReconnect(`close:${code}`);
  });

  websocket.on("error", (err) => {
    log("ERROR", `WebSocket error: ${err?.message || String(err)}`, {
      event: "ws_error",
      error: err?.stack || err?.message || String(err)
    });
    scheduleReconnect("error");
  });
}

function startHealthcheck() {
  healthTimer = setInterval(async () => {
    try {
      const block = await wsProvider.getBlockNumber();

      if (block > lastSeenBlock) {
        lastSeenBlock = block;
      }

      log("INFO", `Healthcheck ok | latest block=${block} | active RPC=${rpcUrls[currentRpcIndex]}`, {
        event: "healthcheck_ok",
        blockNumber: block,
        rpcUrl: rpcUrls[currentRpcIndex]
      });
    } catch (err) {
      log("ERROR", `Healthcheck failed: ${err?.message || String(err)}`, {
        event: "healthcheck_failed",
        error: err?.stack || err?.message || String(err),
        rpcUrl: rpcUrls[currentRpcIndex]
      });

      scheduleReconnect("healthcheck_failed");
    }
  }, HEALTHCHECK_INTERVAL_MS);
}

async function bindLiveListeners() {
  const addressFilter = { address: TIMELOCK_ADDRESS };

  wsProvider.on(addressFilter, async (rawLog) => {
    try {
      await processLog(rawLog, "live");
    } catch (err) {
      log("ERROR", `Live log processing failure: ${err?.message || String(err)}`, {
        event: "live_processing_error",
        error: err?.stack || err?.message || String(err)
      });
    }
  });

  wsProvider.on("block", (blockNumber) => {
    lastSeenBlock = blockNumber;
  });
}

async function start(reason = "initial") {
  await shutdownProvider();

  const rpcUrl = rpcUrls[currentRpcIndex];

  log("INFO", `Connecting watcher (${reason}) using ${rpcUrl}`, {
    event: "connect_begin",
    reason,
    rpcUrl,
    timelock: TIMELOCK_ADDRESS
  });

  try {
    wsProvider = new ethers.WebSocketProvider(rpcUrl);
    installProviderEventHooks(wsProvider);

    contract = new ethers.Contract(TIMELOCK_ADDRESS, TIMELOCK_ABI, wsProvider);

    const network = await wsProvider.getNetwork();

    log("INFO", `Connected to chainId=${network.chainId.toString()} name=${network.name}`, {
      event: "connect_ok",
      rpcUrl,
      chainId: network.chainId.toString(),
      networkName: network.name
    });

    const code = await wsProvider.getCode(TIMELOCK_ADDRESS);
    if (code === "0x") {
      throw new Error("TIMELOCK_ADDRESS has no contract code");
    }

    try {
      const minDelay = await contract.minDelay();
      const gracePeriod = await contract.gracePeriod();
      const guardian = await contract.guardian();

      log("INFO", "Timelock config loaded", {
        event: "timelock_config",
        minDelay: minDelay.toString(),
        gracePeriod: gracePeriod.toString(),
        guardian
      });
    } catch (err) {
      log("WARN", `Could not read timelock config: ${err?.message || String(err)}`, {
        event: "timelock_config_read_failed"
      });
    }

    if (!started) {
      await pastEventScan();
      started = true;
    } else {
      await catchUpMissedLogs();
    }

    await bindLiveListeners();
    startHealthcheck();

    log("INFO", `Watcher armed for custom Timelock ${TIMELOCK_ADDRESS}`, {
      event: "watcher_armed",
      timelock: TIMELOCK_ADDRESS,
      rpcUrl
    });
  } catch (err) {
    log("ERROR", `Failed to start watcher: ${err?.message || String(err)}`, {
      event: "connect_failed",
      rpcUrl,
      error: err?.stack || err?.message || String(err)
    });

    scheduleReconnect("start_failed");
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  log("WARN", `Shutting down watcher due to ${signal}`, {
    event: "shutdown",
    signal
  });

  await shutdownProvider();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("uncaughtException", (err) => {
  log("ERROR", `uncaughtException: ${err?.stack || err?.message || String(err)}`, {
    event: "uncaughtException"
  });

  scheduleReconnect("uncaughtException");
});

process.on("unhandledRejection", (reason) => {
  log("ERROR", `unhandledRejection: ${reason?.stack || reason?.message || String(reason)}`, {
    event: "unhandledRejection"
  });

  scheduleReconnect("unhandledRejection");
});

log("INFO", "Custom Timelock watcher booting", {
  event: "boot",
  timelock: TIMELOCK_ADDRESS,
  primaryRpc: PRIMARY_RPC_URL,
  secondaryRpc: SECONDARY_RPC_URL || null,
  highRiskAlertMode: HIGH_RISK_ALERT_MODE,
  pastScanBlocks: PAST_SCAN_BLOCKS,
  reconnectCatchupBlocks: RECONNECT_CATCHUP_BLOCKS,
  healthcheckIntervalMs: HEALTHCHECK_INTERVAL_MS,
  reconnectDelayMs: RECONNECT_DELAY_MS,
  maxSeenLogKeys: MAX_SEEN_LOG_KEYS,
  logDir: LOG_DIR
});

start().catch((err) => {
  log("ERROR", `Fatal bootstrap error: ${err?.stack || err?.message || String(err)}`, {
    event: "fatal_bootstrap"
  });

  process.exit(1);
});