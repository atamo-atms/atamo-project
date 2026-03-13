require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const TIMELOCK_ADDRESS = "0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e";
const RPC_URL = process.env.MAINNET_RPC_MONITORING_URL;

if (!RPC_URL) {
  throw new Error("Missing MAINNET_RPC_MONITORING_URL in .env");
}

const LOG_DIR = path.resolve(process.cwd(), "logs");
const TEXT_LOG_FILE = path.join(LOG_DIR, "timelock-monitor.log");
const JSON_LOG_FILE = path.join(LOG_DIR, "timelock-monitor.jsonl");
const STATE_FILE = path.join(LOG_DIR, "timelock-monitor-state.json");

const RECONNECT_DELAY_MS = Number(process.env.TIMELOCK_RECONNECT_DELAY_MS || 5000);
const STARTUP_SCAN_BLOCKS = BigInt(process.env.TIMELOCK_STARTUP_SCAN_BLOCKS || 10000);
const FROM_BLOCK_ENV = process.env.TIMELOCK_MONITOR_FROM_BLOCK;
const FROM_BLOCK = FROM_BLOCK_ENV && FROM_BLOCK_ENV.trim() !== "" ? BigInt(FROM_BLOCK_ENV) : null;
const HIGH_RISK_ALERTS = String(process.env.TIMELOCK_HIGH_RISK_ALERTS || "true").toLowerCase() !== "false";
const IMPLEMENTATION_CHECKS = String(process.env.TIMELOCK_IMPLEMENTATION_CHECKS || "true").toLowerCase() !== "false";

const ABI = [
  "event OperationScheduled(bytes32 indexed id, address indexed target, uint256 value, bytes data, bytes32 predecessor, bytes32 salt, uint256 eta)",
  "event OperationExecuted(bytes32 indexed id, address indexed target, uint256 value, bytes data)",
  "event OperationCancelled(bytes32 indexed id)",
  "function minDelay() view returns (uint256)",
  "function gracePeriod() view returns (uint256)",
  "function owner() view returns (address)"
];

const KNOWN_TARGETS = {
  "0x2e37facba45c3dc73073899c817d0c55ee6c7b82": "ATAMO Token Proxy",
  "0x8d7896bf6326cf1a17496136d13a3c8c916d07f9": "ATAMO Token Implementation",
  "0x3a4df2897ae83c71cc9720404891ff55b6df786e": "Timelock Proxy",
  "0xaa6ac50f21ffa895c0f1e5446e41f34bb3c7fe5c": "Timelock Implementation",
  "0x90a8215e7c9a7993927c7e9f1de48808548ac491": "Governance Helper",
  "0xe3b72bdb899364ce86949746d31ccba5f384b949": "ATAMO Custodian Safe"
};

const INTERFACES = [
  {
    name: "Proxy / Upgrade / Ownership",
    iface: new ethers.Interface([
      "function upgradeTo(address newImplementation)",
      "function upgradeToAndCall(address newImplementation, bytes data)",
      "function changeAdmin(address newAdmin)",
      "function transferOwnership(address newOwner)",
      "function renounceOwnership()",
      "function initialize(address owner)",
      "function initialize(address owner, address guardian)",
      "function initialize(address owner, string name, string symbol)",
      "function initializeV2(address guardian)",
      "function setGuardian(address newGuardian)"
    ])
  },
  {
    name: "Token Functions",
    iface: new ethers.Interface([
      "function mint(address to, uint256 amount)",
      "function burn(uint256 amount)",
      "function pause()",
      "function unpause()",
      "function transfer(address to, uint256 amount)",
      "function approve(address spender, uint256 amount)",
      "function transferFrom(address from, address to, uint256 amount)",
      "function requestUpgrade(address newImplementation, bytes32 secretHash)",
      "function approveUpgrade(bytes32 secret)",
      "function revokeUpgrade()"
    ])
  },
  {
    name: "Timelock / Governance Admin",
    iface: new ethers.Interface([
      "function setMinDelay(uint256 newDelay)",
      "function setGracePeriod(uint256 newGracePeriod)",
      "function setGuardian(address newGuardian)",
      "function transferOwnership(address newOwner)",
      "function renounceOwnership()",
      "function initialize(address owner_, uint256 minDelay_, uint256 gracePeriod_, address guardian_)",
      "function queue(address target, uint256 value, bytes data, bytes32 predecessor, bytes32 salt)",
      "function execute(address target, uint256 value, bytes data, bytes32 predecessor, bytes32 salt)",
      "function cancel(bytes32 id)",
      "function pauseToken()",
      "function unpauseToken()",
      "function upgradeToken(address newImplementation)",
      "function mintToken(address to, uint256 amount)"
    ])
  }
];

const HIGH_RISK_FUNCTIONS = new Set([
  "upgradeTo(address)",
  "upgradeToAndCall(address,bytes)",
  "changeAdmin(address)",
  "transferOwnership(address)",
  "renounceOwnership()",
  "setMinDelay(uint256)",
  "setGracePeriod(uint256)",
  "setGuardian(address)",
  "mint(address,uint256)",
  "mintToken(address,uint256)",
  "requestUpgrade(address,bytes32)",
  "approveUpgrade(bytes32)",
  "revokeUpgrade()",
  "initialize(address owner)",
  "initialize(address owner, address guardian)",
  "initialize(address owner_, uint256 minDelay_, uint256 gracePeriod_, address guardian_)"
]);

const HIGH_RISK_TARGETS = new Set([
  "ATAMO Token Proxy",
  "ATAMO Token Implementation",
  "Timelock Proxy",
  "Timelock Implementation",
  "ATAMO Custodian Safe"
]);

function ensureLogDir() {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function loadState() {
  ensureLogDir();
  if (!fs.existsSync(STATE_FILE)) return { scheduledImplementations: {}, knownImplementationHashes: {} };
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      scheduledImplementations: parsed.scheduledImplementations || {},
      knownImplementationHashes: parsed.knownImplementationHashes || {}
    };
  } catch {
    return { scheduledImplementations: {}, knownImplementationHashes: {} };
  }
}

function saveState(state) {
  ensureLogDir();
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function textLog(line = "") {
  ensureLogDir();
  fs.appendFileSync(TEXT_LOG_FILE, `${line}\n`);
  console.log(line);
}

function jsonLog(obj) {
  ensureLogDir();
  fs.appendFileSync(JSON_LOG_FILE, `${JSON.stringify(obj)}\n`);
}

function divider(char = "=") {
  return char.repeat(76);
}

function shortHex(value, left = 18, right = 16) {
  if (!value || typeof value !== "string") return String(value);
  if (value.length <= left + right) return value;
  return `${value.slice(0, left)}...${value.slice(-right)}`;
}

function normalizeAddress(address) {
  if (!address || typeof address !== "string") return address;
  return address.toLowerCase();
}

function labelAddress(address) {
  const label = KNOWN_TARGETS[normalizeAddress(address)];
  return label ? `${label} (${address})` : address;
}

function stringifyValue(value) {
  if (typeof value === "bigint") return value.toString();
  if (value == null) return value;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(stringifyValue);
  if (typeof value === "object") {
    if (value.type === "BigNumber" && value.hex) return BigInt(value.hex).toString();
    if (value.toString && value.toString !== Object.prototype.toString) {
      try {
        return value.toString();
      } catch {}
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = stringifyValue(v);
    return out;
  }
  return value;
}

function formatArgValue(value) {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return `[${value.map(formatArgValue).join(", ")}]`;
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    try {
      return JSON.stringify(stringifyValue(value));
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function decodeCalldata(data) {
  if (!data || data === "0x") {
    return {
      status: "empty",
      functionSignature: "no calldata",
      selector: null,
      args: [],
      source: null,
      raw: data || "0x"
    };
  }

  const selector = data.slice(0, 10).toLowerCase();

  for (const entry of INTERFACES) {
    try {
      const parsed = entry.iface.parseTransaction({ data });
      const args = parsed.fragment.inputs.map((input, index) => ({
        name: input.name || `arg${index}`,
        type: input.type,
        value: stringifyValue(parsed.args[index])
      }));

      return {
        status: "decoded",
        functionSignature: parsed.signature,
        selector,
        args,
        source: entry.name,
        raw: data
      };
    } catch {
      // continue
    }
  }

  return {
    status: "unknown",
    functionSignature: `unknown selector ${selector}`,
    selector,
    args: [],
    source: null,
    raw: data
  };
}

async function inspectImplementation(provider, implementationAddress, state) {
  const result = {
    address: implementationAddress,
    hasCode: false,
    byteLength: 0,
    runtimeCodeHash: null,
    riskFlags: []
  };

  if (!implementationAddress || !ethers.isAddress(implementationAddress)) {
    result.riskFlags.push("implementation_invalid_address");
    return result;
  }

  const code = await provider.getCode(implementationAddress);
  if (!code || code === "0x") {
    result.riskFlags.push("implementation_missing_code");
    return result;
  }

  result.hasCode = true;
  result.byteLength = Math.max(0, (code.length - 2) / 2);
  result.runtimeCodeHash = ethers.keccak256(code);

  if (normalizeAddress(implementationAddress) === normalizeAddress(TIMELOCK_ADDRESS)) {
    result.riskFlags.push("implementation_same_as_timelock_proxy");
  }

  if (normalizeAddress(implementationAddress) === "0x2e37facba45c3dc73073899c817d0c55ee6c7b82") {
    result.riskFlags.push("implementation_same_as_token_proxy");
  }

  if (result.byteLength > 0 && result.byteLength < 500) {
    result.riskFlags.push("implementation_very_small_runtime");
  }

  const knownHash = state.knownImplementationHashes[normalizeAddress(implementationAddress)];
  if (!knownHash) {
    state.knownImplementationHashes[normalizeAddress(implementationAddress)] = result.runtimeCodeHash;
    result.riskFlags.push("implementation_unknown_hash");
  } else if (knownHash !== result.runtimeCodeHash) {
    result.riskFlags.push("implementation_hash_mismatch");
  }

  return result;
}

function detectNestedUpgrade(decoding) {
  if (!decoding || decoding.status !== "decoded") return null;
  if (decoding.functionSignature !== "upgradeToAndCall(address,bytes)") return null;

  const innerDataArg = decoding.args.find((arg) => arg.type === "bytes");
  if (!innerDataArg || typeof innerDataArg.value !== "string") return null;

  const nested = decodeCalldata(innerDataArg.value);
  return {
    raw: innerDataArg.value,
    decoded: nested,
    danger: nested.status !== "decoded" ? ["dangerous_inner_calldata", "unrecognized_calldata"] : []
  };
}

function evaluateRisk(target, decoding, implementationReview, nestedUpgrade) {
  const reasons = [];
  const targetName = KNOWN_TARGETS[normalizeAddress(target)];

  if (targetName && HIGH_RISK_TARGETS.has(targetName)) {
    reasons.push(`sensitive_target:${targetName}`);
  }

  if (decoding && HIGH_RISK_FUNCTIONS.has(decoding.functionSignature)) {
    reasons.push(`sensitive_function:${decoding.functionSignature}`);
  }

  if (decoding && decoding.status !== "decoded" && decoding.status !== "empty") {
    reasons.push("unrecognized_calldata");
  }

  if (implementationReview && implementationReview.riskFlags.length > 0) {
    reasons.push(...implementationReview.riskFlags);
  }

  if (nestedUpgrade && nestedUpgrade.danger.length > 0) {
    reasons.push(...nestedUpgrade.danger);
  }

  return {
    level: reasons.length > 0 ? "high" : "normal",
    reasons
  };
}

function formatArgs(args) {
  if (!args || args.length === 0) return ["  Arguments    : none"];
  return args.map((arg) => `  - ${arg.name} (${arg.type}) = ${formatArgValue(arg.value)}`);
}

function printRiskBanner(risk) {
  if (!HIGH_RISK_ALERTS || risk.level !== "high") return;
  textLog(divider("!"));
  textLog("HIGH-RISK ALERT");
  for (const reason of risk.reasons) {
    textLog(`- ${reason}`);
  }
  textLog(divider("!"));
}

async function printHeader(contract) {
  const [owner, minDelay, gracePeriod] = await Promise.all([
    contract.owner(),
    contract.minDelay(),
    contract.gracePeriod()
  ]);

  textLog(divider());
  textLog("ATAMO TIMELOCK MONITOR");
  textLog(divider());
  textLog(`Timelock     : ${TIMELOCK_ADDRESS}`);
  textLog(`Owner        : ${labelAddress(owner)}`);
  textLog(`Min delay    : ${minDelay.toString()} seconds`);
  textLog(`Grace period : ${gracePeriod.toString()} seconds`);
  textLog(`Network      : Ethereum Mainnet`);
  textLog(`Logs         : ${TEXT_LOG_FILE}`);
  textLog(`JSON logs    : ${JSON_LOG_FILE}`);
  textLog(`State file   : ${STATE_FILE}`);
  textLog(divider());
  textLog("");
}

async function emitRecord(kind, payload) {
  const record = {
    timestamp: new Date().toISOString(),
    kind,
    ...payload
  };
  jsonLog(record);
}

async function handleScheduled(state, provider, id, target, value, data, predecessor, salt, eta, meta = {}) {
  const decoding = decodeCalldata(data);
  const nestedUpgrade = detectNestedUpgrade(decoding);

  let implementationReview = null;
  if (IMPLEMENTATION_CHECKS && decoding.status === "decoded") {
    if (decoding.functionSignature === "upgradeTo(address)") {
      const implementationAddress = decoding.args[0]?.value;
      implementationReview = await inspectImplementation(provider, implementationAddress, state);
      state.scheduledImplementations[id] = {
        implementationAddress,
        runtimeCodeHash: implementationReview.runtimeCodeHash,
        scheduledAt: new Date().toISOString()
      };
      saveState(state);
    }

    if (decoding.functionSignature === "upgradeToAndCall(address,bytes)") {
      const implementationAddress = decoding.args[0]?.value;
      implementationReview = await inspectImplementation(provider, implementationAddress, state);
      state.scheduledImplementations[id] = {
        implementationAddress,
        runtimeCodeHash: implementationReview.runtimeCodeHash,
        scheduledAt: new Date().toISOString()
      };
      saveState(state);
    }
  }

  const risk = evaluateRisk(target, decoding, implementationReview, nestedUpgrade);
  printRiskBanner(risk);

  textLog(divider());
  textLog(meta.historical ? "TIMELOCK HISTORY: Operation Scheduled" : "TIMELOCK ALERT: Operation Scheduled");
  textLog(divider());
  textLog(`Operation ID  : ${id}`);
  textLog(`Target        : ${labelAddress(target)}`);
  textLog(`Function      : ${decoding.functionSignature}`);
  textLog(`Value         : ${value.toString()}`);
  textLog(`ETA           : ${new Date(Number(eta) * 1000).toISOString()}`);
  textLog(`Predecessor   : ${predecessor === ethers.ZeroHash ? "None" : predecessor}`);
  textLog(`Salt          : ${salt}`);
  textLog(`Selector      : ${decoding.selector || "none"}`);
  textLog(`Calldata      : ${shortHex(data)}`);
  textLog(`Decode source : ${decoding.source || "none"}`);
  for (const line of formatArgs(decoding.args)) textLog(line);

  if (nestedUpgrade) {
    textLog("Nested call   :");
    textLog(`  Function     : ${nestedUpgrade.decoded.functionSignature}`);
    textLog(`  Selector     : ${nestedUpgrade.decoded.selector || "none"}`);
    for (const line of formatArgs(nestedUpgrade.decoded.args)) textLog(line);
    textLog(`  Raw          : ${shortHex(nestedUpgrade.raw)}`);
  }

  if (implementationReview) {
    textLog("Implementation review:");
    textLog(`  Address       : ${implementationReview.address}`);
    textLog(`  Code present  : ${implementationReview.hasCode}`);
    textLog(`  Byte length   : ${implementationReview.byteLength}`);
    textLog(`  Code hash     : ${implementationReview.runtimeCodeHash || "none"}`);
    textLog(`  Risk flags    : ${implementationReview.riskFlags.length ? implementationReview.riskFlags.join(", ") : "none"}`);
  }

  textLog(`Risk level    : ${risk.level}`);
  textLog(`Risk reasons  : ${risk.reasons.length ? risk.reasons.join(", ") : "none"}`);
  textLog(divider());
  textLog("");

  await emitRecord("operation_scheduled", {
    historical: !!meta.historical,
    operationId: id,
    target,
    targetLabel: KNOWN_TARGETS[normalizeAddress(target)] || null,
    value: value.toString(),
    eta: Number(eta),
    predecessor,
    salt,
    calldata: data,
    decoding,
    nestedUpgrade,
    implementationReview,
    risk
  });
}

async function handleExecuted(state, provider, id, target, value, data, meta = {}) {
  const decoding = decodeCalldata(data);
  const nestedUpgrade = detectNestedUpgrade(decoding);
  let implementationReview = null;

  if (IMPLEMENTATION_CHECKS && (decoding.functionSignature === "upgradeTo(address)" || decoding.functionSignature === "upgradeToAndCall(address,bytes)")) {
    const implementationAddress = decoding.args[0]?.value;
    implementationReview = await inspectImplementation(provider, implementationAddress, state);
    const snapshot = state.scheduledImplementations[id];
    if (snapshot && snapshot.runtimeCodeHash && implementationReview.runtimeCodeHash && snapshot.runtimeCodeHash !== implementationReview.runtimeCodeHash) {
      implementationReview.riskFlags.push("implementation_changed_since_schedule");
    }
  }

  const risk = evaluateRisk(target, decoding, implementationReview, nestedUpgrade);
  printRiskBanner(risk);

  textLog(divider());
  textLog(meta.historical ? "TIMELOCK HISTORY: Operation Executed" : "TIMELOCK NOTICE: Operation Executed");
  textLog(divider());
  textLog(`Operation ID  : ${id}`);
  textLog(`Target        : ${labelAddress(target)}`);
  textLog(`Function      : ${decoding.functionSignature}`);
  textLog(`Value         : ${value.toString()}`);
  textLog(`Selector      : ${decoding.selector || "none"}`);
  textLog(`Calldata      : ${shortHex(data)}`);
  textLog(`Decode source : ${decoding.source || "none"}`);
  for (const line of formatArgs(decoding.args)) textLog(line);

  if (nestedUpgrade) {
    textLog("Nested call   :");
    textLog(`  Function     : ${nestedUpgrade.decoded.functionSignature}`);
    textLog(`  Selector     : ${nestedUpgrade.decoded.selector || "none"}`);
    for (const line of formatArgs(nestedUpgrade.decoded.args)) textLog(line);
    textLog(`  Raw          : ${shortHex(nestedUpgrade.raw)}`);
  }

  if (implementationReview) {
    textLog("Implementation review:");
    textLog(`  Address       : ${implementationReview.address}`);
    textLog(`  Code present  : ${implementationReview.hasCode}`);
    textLog(`  Byte length   : ${implementationReview.byteLength}`);
    textLog(`  Code hash     : ${implementationReview.runtimeCodeHash || "none"}`);
    textLog(`  Risk flags    : ${implementationReview.riskFlags.length ? implementationReview.riskFlags.join(", ") : "none"}`);
  }

  textLog(`Risk level    : ${risk.level}`);
  textLog(`Risk reasons  : ${risk.reasons.length ? risk.reasons.join(", ") : "none"}`);
  textLog(divider());
  textLog("");

  await emitRecord("operation_executed", {
    historical: !!meta.historical,
    operationId: id,
    target,
    targetLabel: KNOWN_TARGETS[normalizeAddress(target)] || null,
    value: value.toString(),
    calldata: data,
    decoding,
    nestedUpgrade,
    implementationReview,
    risk
  });
}

async function handleCancelled(id, meta = {}) {
  textLog(divider());
  textLog(meta.historical ? "TIMELOCK HISTORY: Operation Cancelled" : "TIMELOCK NOTICE: Operation Cancelled");
  textLog(divider());
  textLog(`Operation ID  : ${id}`);
  textLog(divider());
  textLog("");

  await emitRecord("operation_cancelled", {
    historical: !!meta.historical,
    operationId: id
  });
}

async function getStartBlock(provider) {
  if (FROM_BLOCK !== null) return FROM_BLOCK;
  const current = BigInt(await provider.getBlockNumber());
  if (current <= STARTUP_SCAN_BLOCKS) return 0n;
  return current - STARTUP_SCAN_BLOCKS;
}

async function runHistoricalScan(state, provider, contract) {
  const currentBlock = BigInt(await provider.getBlockNumber());
  const startBlock = await getStartBlock(provider);

  textLog(divider("-"));
  textLog(`Historical scan from block ${startBlock.toString()} to ${currentBlock.toString()}`);
  textLog(divider("-"));

  const scheduledEvents = await contract.queryFilter(contract.filters.OperationScheduled(), Number(startBlock), Number(currentBlock));
  const executedEvents = await contract.queryFilter(contract.filters.OperationExecuted(), Number(startBlock), Number(currentBlock));
  const cancelledEvents = await contract.queryFilter(contract.filters.OperationCancelled(), Number(startBlock), Number(currentBlock));

  const normalized = [];

  for (const event of scheduledEvents) {
    normalized.push({ type: "scheduled", blockNumber: event.blockNumber, logIndex: event.index ?? event.logIndex ?? 0, args: event.args });
  }
  for (const event of executedEvents) {
    normalized.push({ type: "executed", blockNumber: event.blockNumber, logIndex: event.index ?? event.logIndex ?? 0, args: event.args });
  }
  for (const event of cancelledEvents) {
    normalized.push({ type: "cancelled", blockNumber: event.blockNumber, logIndex: event.index ?? event.logIndex ?? 0, args: event.args });
  }

  normalized.sort((a, b) => a.blockNumber - b.blockNumber || a.logIndex - b.logIndex);

  for (const entry of normalized) {
    if (entry.type === "scheduled") {
      await handleScheduled(
        state,
        provider,
        entry.args[0],
        entry.args[1],
        entry.args[2],
        entry.args[3],
        entry.args[4],
        entry.args[5],
        entry.args[6],
        { historical: true }
      );
    } else if (entry.type === "executed") {
      await handleExecuted(state, provider, entry.args[0], entry.args[1], entry.args[2], entry.args[3], { historical: true });
    } else {
      await handleCancelled(entry.args[0], { historical: true });
    }
  }

  textLog(`Historical scan complete. Scheduled: ${scheduledEvents.length}, Executed: ${executedEvents.length}, Cancelled: ${cancelledEvents.length}`);
  textLog("");
}

function attachProviderLifecycle(provider) {
  const ws = provider.websocket;
  if (!ws || typeof ws.on !== "function") return;

  ws.on("close", async () => {
    textLog("WebSocket closed. Reconnecting...");
    await emitRecord("provider_close", { reconnectDelayMs: RECONNECT_DELAY_MS });
    setTimeout(() => {
      main().catch((err) => {
        console.error("Fatal reconnect error:", err);
      });
    }, RECONNECT_DELAY_MS);
  });

  ws.on("error", async (error) => {
    textLog(`WebSocket error: ${error?.message || error}`);
    await emitRecord("provider_error", { error: String(error?.message || error) });
  });
}

let started = false;

async function main() {
  if (started) return;
  started = true;

  const state = loadState();
  const provider = new ethers.WebSocketProvider(RPC_URL);
  attachProviderLifecycle(provider);

  provider.on("error", async (error) => {
    textLog(`Provider error: ${error?.message || error}`);
    await emitRecord("provider_error", { error: String(error?.message || error) });
  });

  const contract = new ethers.Contract(TIMELOCK_ADDRESS, ABI, provider);

  await printHeader(contract);
  await runHistoricalScan(state, provider, contract);

  contract.on("OperationScheduled", async (id, target, value, data, predecessor, salt, eta) => {
    try {
      await handleScheduled(state, provider, id, target, value, data, predecessor, salt, eta);
    } catch (error) {
      textLog(`Handler error (scheduled): ${error?.message || error}`);
      await emitRecord("handler_error", { type: "scheduled", error: String(error?.message || error) });
    }
  });

  contract.on("OperationExecuted", async (id, target, value, data) => {
    try {
      await handleExecuted(state, provider, id, target, value, data);
    } catch (error) {
      textLog(`Handler error (executed): ${error?.message || error}`);
      await emitRecord("handler_error", { type: "executed", error: String(error?.message || error) });
    }
  });

  contract.on("OperationCancelled", async (id) => {
    try {
      await handleCancelled(id);
    } catch (error) {
      textLog(`Handler error (cancelled): ${error?.message || error}`);
      await emitRecord("handler_error", { type: "cancelled", error: String(error?.message || error) });
    }
  });

  textLog("Listening for live timelock events...");
  textLog("");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
