require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const TIMELOCK_ADDRESS = (process.env.TIMELOCK_ADDRESS || '0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e').trim();
const PRIMARY_RPC_URL = process.env.MAINNET_RPC_MONITORING_URL;
const SECONDARY_RPC_URL = process.env.MAINNET_RPC_MONITORING_URL_2 || '';

if (!PRIMARY_RPC_URL) {
  throw new Error('Missing MAINNET_RPC_MONITORING_URL in .env');
}

const HIGH_RISK_ALERT_MODE = String(process.env.HIGH_RISK_ALERT_MODE || 'true').toLowerCase() === 'true';
const PAST_SCAN_BLOCKS = Number(process.env.PAST_SCAN_BLOCKS || 50000);
const HEALTHCHECK_INTERVAL_MS = Number(process.env.HEALTHCHECK_INTERVAL_MS || 30000);
const RECONNECT_DELAY_MS = Number(process.env.RECONNECT_DELAY_MS || 5000);
const MONITORING_LOG_DIR = process.env.MONITORING_LOG_DIR || 'monitoring-logs';
const RECONNECT_CATCHUP_BLOCKS = Number(process.env.RECONNECT_CATCHUP_BLOCKS || 2000);
const MAX_SEEN_LOG_KEYS = Number(process.env.MAX_SEEN_LOG_KEYS || 20000);

const LOG_DIR = path.resolve(process.cwd(), MONITORING_LOG_DIR);
fs.mkdirSync(LOG_DIR, { recursive: true });
const TEXT_LOG_PATH = path.join(LOG_DIR, 'monitorTimelock.log');
const JSON_LOG_PATH = path.join(LOG_DIR, 'monitorTimelock.jsonl');

const TIMELOCK_ABI = [
  'event CallScheduled(bytes32 indexed id, uint256 indexed index, address target, uint256 value, bytes data, bytes32 predecessor, uint256 delay)',
  'event CallExecuted(bytes32 indexed id, uint256 indexed index, address target, uint256 value, bytes data)',
  'event Cancelled(bytes32 indexed id)',
  'event MinDelayChange(uint256 oldDuration, uint256 newDuration)',
  'event RoleGranted(bytes32 indexed role, address indexed account, address indexed sender)',
  'event RoleRevoked(bytes32 indexed role, address indexed account, address indexed sender)',
  'event RoleAdminChanged(bytes32 indexed role, bytes32 indexed previousAdminRole, bytes32 indexed newAdminRole)',
  'function getMinDelay() view returns (uint256)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
  'function isOperation(bytes32 id) view returns (bool)',
  'function isOperationPending(bytes32 id) view returns (bool)',
  'function isOperationReady(bytes32 id) view returns (bool)',
  'function isOperationDone(bytes32 id) view returns (bool)',
  'function getTimestamp(bytes32 id) view returns (uint256)'
];

const TARGET_ABI_FRAGMENTS = [
  'function upgradeTo(address newImplementation)',
  'function upgradeToAndCall(address newImplementation, bytes data)',
  'function changeAdmin(address newAdmin)',
  'function transferOwnership(address newOwner)',
  'function acceptOwnership()',
  'function grantRole(bytes32 role, address account)',
  'function revokeRole(bytes32 role, address account)',
  'function renounceRole(bytes32 role, address account)',
  'function updateDelay(uint256 newDelay)',
  'function setPendingAdmin(address newPendingAdmin)',
  'function setImplementation(address newImplementation)',
  'function initialize()',
  'function initialize(address owner)',
  'function initialize(address owner, address guardian)',
  'function initialize(address owner, address guardian, address treasury)',
  'function initialize(address owner, uint256 initialSupply)',
  'function initialize(string name_, string symbol_)',
  'function initialize(string name_, string symbol_, address owner)',
  'function initialize(address initialOwner, address initialTimelock, uint256 initialSupply)',
  'function setGuardian(address newGuardian)',
  'function setTreasury(address newTreasury)',
  'function pause()',
  'function unpause()',
  'function mint(address to, uint256 amount)',
  'function burn(address from, uint256 amount)',
  'function setMinter(address account, bool allowed)',
  'function setOperator(address account, bool allowed)',
  'function rescueTokens(address token, address to, uint256 amount)',
  'function rescueETH(address to, uint256 amount)'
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
    (_, v) => (typeof v === 'bigint' ? v.toString() : v),
    2
  );
}

function formatValue(v) {
  if (typeof v === 'bigint') return v.toString();
  if (Array.isArray(v)) return v.map(formatValue);
  if (v && typeof v === 'object') {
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
  if (!data) return '0x';
  return data.startsWith('0x') ? data : `0x${data}`;
}

function selector(hexData) {
  const data = normalizeHex(hexData);
  return data.length >= 10 ? data.slice(0, 10) : data;
}

function getLogKey(rawLog) {
  const txHash = rawLog.transactionHash || 'noTxHash';
  const logIndex = rawLog.index ?? rawLog.logIndex ?? 'noIndex';
  const blockNumber = rawLog.blockNumber ?? 'noBlock';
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

function rankRisk(decoded) {
  if (!decoded) return { score: 1, reasons: ['Unknown calldata'] };
  const name = decoded.name || 'unknown';
  const reasons = [];
  let score = 1;

  if (name === 'upgradeTo' || name === 'upgradeToAndCall') {
    score = 5;
    reasons.push('Proxy upgrade authority action');
  }
  if (name === 'changeAdmin' || name === 'setPendingAdmin' || name === 'transferOwnership' || name === 'acceptOwnership') {
    score = Math.max(score, 4);
    reasons.push('Administrative control change');
  }
  if (name === 'grantRole' || name === 'revokeRole' || name === 'renounceRole') {
    score = Math.max(score, 3);
    reasons.push('Role/permission mutation');
  }
  if (name === 'updateDelay') {
    score = Math.max(score, 4);
    reasons.push('Timelock delay modification');
  }
  if (name === 'pause' || name === 'unpause') {
    score = Math.max(score, 2);
    reasons.push('Protocol availability control');
  }
  if (name === 'mint' || name === 'burn' || name === 'setMinter' || name === 'rescueTokens' || name === 'rescueETH') {
    score = Math.max(score, 4);
    reasons.push('Token supply / asset movement authority');
  }
  if (decoded.innerDecoded) {
    score = Math.max(score, 5);
    reasons.push('Nested upgrade initializer payload detected');
  }

  return { score, reasons };
}

function decodeCalldata(data, depth = 0) {
  const hexData = normalizeHex(data);
  if (hexData === '0x') {
    return { ok: true, name: '(empty)', signature: '(empty)', args: [], raw: '0x' };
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

    if (depth < 2 && parsed.name === 'upgradeToAndCall' && parsed.args?.length >= 2) {
      const innerData = parsed.args[1];
      decoded.innerRaw = typeof innerData === 'string' ? innerData : '0x';
      decoded.innerDecoded = decodeCalldata(decoded.innerRaw, depth + 1);
    }

    return decoded;
  } catch (_) {
    return {
      ok: false,
      name: 'unknown',
      signature: 'unknown',
      selector: selector(hexData),
      raw: hexData,
      note: 'Calldata selector not present in local ABI fragment set'
    };
  }
}

function renderDecoded(decoded, indent = '') {
  if (!decoded) return `${indent}- decode: unavailable`;
  const lines = [];
  lines.push(`${indent}- function: ${decoded.name}`);
  lines.push(`${indent}- selector: ${decoded.selector || 'n/a'}`);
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
  return lines.join('\n');
}

async function enrichOperationState(id) {
  if (!contract) return {};
  const out = {};
  try { out.timestamp = (await contract.getTimestamp(id)).toString(); } catch (_) {}
  try { out.isPending = await contract.isOperationPending(id); } catch (_) {}
  try { out.isReady = await contract.isOperationReady(id); } catch (_) {}
  try { out.isDone = await contract.isOperationDone(id); } catch (_) {}
  return out;
}

function renderRiskBanner(risk) {
  if (!risk) return 'Risk: unknown';
  const label = risk.score >= 5 ? 'CRITICAL' : risk.score >= 4 ? 'HIGH' : risk.score >= 3 ? 'MEDIUM' : 'LOW';
  return `Risk: ${label} (score ${risk.score}/5)${risk.reasons.length ? ` | ${risk.reasons.join('; ')}` : ''}`;
}

async function analyzeScheduledEvent(eventName, args, logMeta) {
  const decoded = decodeCalldata(args.data);
  const risk = rankRisk(decoded);
  const state = await enrichOperationState(args.id);
  const readyAt = state.timestamp && state.timestamp !== '0' ? new Date(Number(state.timestamp) * 1000).toISOString() : 'unknown';

  const messageLines = [
    `${eventName}: operation ${args.id}`,
    `Target: ${args.target}`,
    `Value: ${args.value.toString()}`,
    `Delay: ${args.delay ? args.delay.toString() : 'n/a'} seconds`,
    `Predecessor: ${args.predecessor || 'n/a'}`,
    `Ready at: ${readyAt}`,
    renderRiskBanner(risk),
    'Decoded calldata:',
    renderDecoded(decoded, '  ')
  ];

  const level = HIGH_RISK_ALERT_MODE && risk.score >= 4 ? 'ALERT' : 'INFO';
  log(level, messageLines.join('\n'), {
    event: eventName,
    operationId: args.id,
    target: args.target,
    value: args.value.toString(),
    predecessor: args.predecessor,
    delay: args.delay ? args.delay.toString() : undefined,
    calldata: normalizeHex(args.data),
    decoded,
    risk,
    operationState: state,
    ...logMeta
  });
}

async function analyzeExecutedEvent(eventName, args, logMeta) {
  const decoded = decodeCalldata(args.data);
  const risk = rankRisk(decoded);
  const level = HIGH_RISK_ALERT_MODE && risk.score >= 4 ? 'ALERT' : 'INFO';

  log(level, [
    `${eventName}: operation ${args.id}`,
    `Target: ${args.target}`,
    `Value: ${args.value.toString()}`,
    renderRiskBanner(risk),
    'Decoded calldata:',
    renderDecoded(decoded, '  ')
  ].join('\n'), {
    event: eventName,
    operationId: args.id,
    target: args.target,
    value: args.value.toString(),
    calldata: normalizeHex(args.data),
    decoded,
    risk,
    ...logMeta
  });
}

function handleCancelled(args, logMeta) {
  log('WARN', `Cancelled: operation ${args.id}`, {
    event: 'Cancelled',
    operationId: args.id,
    ...logMeta
  });
}

function handleMinDelayChange(args, logMeta) {
  const oldDuration = args.oldDuration?.toString?.() || String(args.oldDuration);
  const newDuration = args.newDuration?.toString?.() || String(args.newDuration);
  const level = HIGH_RISK_ALERT_MODE ? 'ALERT' : 'WARN';
  log(level, `MinDelayChange: ${oldDuration} -> ${newDuration} seconds`, {
    event: 'MinDelayChange',
    oldDuration,
    newDuration,
    ...logMeta
  });
}

function handleRoleEvent(eventName, args, logMeta) {
  const level = HIGH_RISK_ALERT_MODE ? 'ALERT' : 'WARN';
  log(level, `${eventName}: role=${args.role} account=${args.account} sender=${args.sender}`, {
    event: eventName,
    role: args.role,
    account: args.account,
    sender: args.sender,
    ...logMeta
  });
}

async function processLog(rawLog, source) {
  const logKey = getLogKey(rawLog);
  if (!rememberLogKey(logKey)) {
    log('INFO', `Skipping duplicate log ${logKey}`, {
      event: 'duplicate_log_skipped',
      source,
      logKey,
      blockNumber: rawLog.blockNumber,
      transactionHash: rawLog.transactionHash,
      logIndex: rawLog.index ?? rawLog.logIndex
    });
    return;
  }

  let parsed;
  try {
    parsed = timelockInterface.parseLog(rawLog);
  } catch (_) {
    log('WARN', `Unrecognized log from timelock: topic0=${rawLog.topics?.[0] || 'n/a'}`, { source, rawLog, logKey });
    return;
  }

  const baseMeta = {
    source,
    logKey,
    blockNumber: rawLog.blockNumber,
    transactionHash: rawLog.transactionHash,
    logIndex: rawLog.index ?? rawLog.logIndex
  };

  const args = parsed.args;
  const name = parsed.name;

  if (rawLog.blockNumber && rawLog.blockNumber > lastSeenBlock) lastSeenBlock = rawLog.blockNumber;

  switch (name) {
    case 'CallScheduled':
      await analyzeScheduledEvent(name, args, baseMeta);
      break;
    case 'CallExecuted':
      await analyzeExecutedEvent(name, args, baseMeta);
      break;
    case 'Cancelled':
      handleCancelled(args, baseMeta);
      break;
    case 'MinDelayChange':
      handleMinDelayChange(args, baseMeta);
      break;
    case 'RoleGranted':
    case 'RoleRevoked':
      handleRoleEvent(name, args, baseMeta);
      break;
    case 'RoleAdminChanged':
      log(HIGH_RISK_ALERT_MODE ? 'ALERT' : 'WARN', `${name}: role=${args.role} previousAdminRole=${args.previousAdminRole} newAdminRole=${args.newAdminRole}`, {
        event: name,
        role: args.role,
        previousAdminRole: args.previousAdminRole,
        newAdminRole: args.newAdminRole,
        ...baseMeta
      });
      break;
    default:
      log('INFO', `Unhandled but decoded event ${name}`, { event: name, args: formatValue(args), ...baseMeta });
  }
}

async function pastEventScan() {
  const currentBlock = await wsProvider.getBlockNumber();
  const fromBlock = Math.max(0, currentBlock - PAST_SCAN_BLOCKS);
  const filter = { address: TIMELOCK_ADDRESS, fromBlock, toBlock: currentBlock };

  log('INFO', `Startup scan beginning from block ${fromBlock} to ${currentBlock}`, {
    event: 'startup_scan_begin',
    fromBlock,
    toBlock: currentBlock
  });

  const logs = await wsProvider.getLogs(filter);
  log('INFO', `Startup scan found ${logs.length} timelock log(s)`, {
    event: 'startup_scan_count',
    count: logs.length,
    fromBlock,
    toBlock: currentBlock
  });

  for (const rawLog of logs) {
    await processLog(rawLog, 'startup_scan');
  }

  lastSeenBlock = currentBlock;
}

async function catchUpMissedLogs() {
  if (!lastSeenBlock) return;

  const currentBlock = await wsProvider.getBlockNumber();
  const fromBlock = Math.max(0, lastSeenBlock - 1, currentBlock - RECONNECT_CATCHUP_BLOCKS);
  const toBlock = currentBlock;

  if (toBlock < fromBlock) return;

  log('INFO', `Reconnect catch-up scan from block ${fromBlock} to ${toBlock}`, {
    event: 'reconnect_catchup_begin',
    fromBlock,
    toBlock
  });

  const logs = await wsProvider.getLogs({
    address: TIMELOCK_ADDRESS,
    fromBlock,
    toBlock
  });

  log('INFO', `Reconnect catch-up found ${logs.length} timelock log(s)`, {
    event: 'reconnect_catchup_count',
    count: logs.length,
    fromBlock,
    toBlock
  });

  for (const rawLog of logs) {
    await processLog(rawLog, 'reconnect_catchup');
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
    try { contract.removeAllListeners(); } catch (_) {}
    contract = null;
  }
  if (wsProvider) {
    try { wsProvider.removeAllListeners(); } catch (_) {}
    try { wsProvider.destroy(); } catch (_) {}
    wsProvider = null;
  }
}

function scheduleReconnect(reason) {
  if (isShuttingDown || reconnectTimer) return;

  log('WARN', `Scheduling reconnect in ${RECONNECT_DELAY_MS} ms (${reason})`, {
    event: 'reconnect_scheduled',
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

  websocket.on('open', () => {
    log('INFO', `WebSocket connected: ${rpcUrls[currentRpcIndex]}`, {
      event: 'ws_open',
      rpcUrl: rpcUrls[currentRpcIndex]
    });
  });

  websocket.on('close', (code) => {
    log('WARN', `WebSocket closed with code ${code}`, { event: 'ws_close', code });
    scheduleReconnect(`close:${code}`);
  });

  websocket.on('error', (err) => {
    log('ERROR', `WebSocket error: ${err?.message || String(err)}`, {
      event: 'ws_error',
      error: err?.stack || err?.message || String(err)
    });
    scheduleReconnect('error');
  });
}

function startHealthcheck() {
  healthTimer = setInterval(async () => {
    try {
      const block = await wsProvider.getBlockNumber();
      if (block > lastSeenBlock) lastSeenBlock = block;
      log('INFO', `Healthcheck ok | latest block=${block} | active RPC=${rpcUrls[currentRpcIndex]}`, {
        event: 'healthcheck_ok',
        blockNumber: block,
        rpcUrl: rpcUrls[currentRpcIndex]
      });
    } catch (err) {
      log('ERROR', `Healthcheck failed: ${err?.message || String(err)}`, {
        event: 'healthcheck_failed',
        error: err?.stack || err?.message || String(err),
        rpcUrl: rpcUrls[currentRpcIndex]
      });
      scheduleReconnect('healthcheck_failed');
    }
  }, HEALTHCHECK_INTERVAL_MS);
}

async function bindLiveListeners() {
  const addressFilter = { address: TIMELOCK_ADDRESS };
  wsProvider.on(addressFilter, async (rawLog) => {
    try {
      await processLog(rawLog, 'live');
    } catch (err) {
      log('ERROR', `Live log processing failure: ${err?.message || String(err)}`, {
        event: 'live_processing_error',
        error: err?.stack || err?.message || String(err)
      });
    }
  });

  wsProvider.on('block', (blockNumber) => {
    lastSeenBlock = blockNumber;
  });
}

async function start(reason = 'initial') {
  await shutdownProvider();

  const rpcUrl = rpcUrls[currentRpcIndex];
  log('INFO', `Connecting watcher (${reason}) using ${rpcUrl}`, {
    event: 'connect_begin',
    reason,
    rpcUrl,
    timelock: TIMELOCK_ADDRESS
  });

  try {
    wsProvider = new ethers.WebSocketProvider(rpcUrl);
    installProviderEventHooks(wsProvider);
    contract = new ethers.Contract(TIMELOCK_ADDRESS, TIMELOCK_ABI, wsProvider);

    const network = await wsProvider.getNetwork();
    log('INFO', `Connected to chainId=${network.chainId.toString()} name=${network.name}`, {
      event: 'connect_ok',
      rpcUrl,
      chainId: network.chainId.toString(),
      networkName: network.name
    });

    if (!started) {
      await pastEventScan();
      started = true;
    } else {
      await catchUpMissedLogs();
    }

    await bindLiveListeners();
    startHealthcheck();

    log('INFO', `Watcher armed for timelock ${TIMELOCK_ADDRESS}`, {
      event: 'watcher_armed',
      timelock: TIMELOCK_ADDRESS,
      rpcUrl
    });
  } catch (err) {
    log('ERROR', `Failed to start watcher: ${err?.message || String(err)}`, {
      event: 'connect_failed',
      rpcUrl,
      error: err?.stack || err?.message || String(err)
    });
    scheduleReconnect('start_failed');
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  log('WARN', `Shutting down watcher due to ${signal}`, { event: 'shutdown', signal });
  await shutdownProvider();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (err) => {
  log('ERROR', `uncaughtException: ${err?.stack || err?.message || String(err)}`, {
    event: 'uncaughtException'
  });
  scheduleReconnect('uncaughtException');
});
process.on('unhandledRejection', (reason) => {
  log('ERROR', `unhandledRejection: ${reason?.stack || reason?.message || String(reason)}`, {
    event: 'unhandledRejection'
  });
  scheduleReconnect('unhandledRejection');
});

log('INFO', 'Timelock watcher booting', {
  event: 'boot',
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
  log('ERROR', `Fatal bootstrap error: ${err?.stack || err?.message || String(err)}`, {
    event: 'fatal_bootstrap'
  });
  process.exit(1);
});
