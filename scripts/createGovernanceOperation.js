const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const LEDGER_PATH = path.join(__dirname, "..", "governance-ledger.json");

function loadLedger() {
  if (!fs.existsSync(LEDGER_PATH)) {
    return {
      nextNonce: 1,
      operations: []
    };
  }

  const ledger = JSON.parse(fs.readFileSync(LEDGER_PATH, "utf8"));

  if (!ledger.nextNonce || !Array.isArray(ledger.operations)) {
    throw new Error("Invalid governance-ledger.json format");
  }

  return ledger;
}

function saveLedger(ledger) {
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2));
}

function requireArg(name) {
  const value = process.env[name];

  if (!value || value.trim() === "") {
    throw new Error(`Missing ${name}`);
  }

  return value.trim();
}

async function main() {
  const ledger = loadLedger();

  const action = requireArg("ACTION");
  const target = requireArg("TARGET");
  const data = requireArg("DATA");

  if (!ethers.isAddress(target)) {
    throw new Error("Invalid TARGET address");
  }

  if (!ethers.isHexString(data)) {
    throw new Error("Invalid DATA hex string");
  }

  const predecessor = process.env.PREDECESSOR?.trim() || ethers.ZeroHash;

  if (!ethers.isHexString(predecessor, 32)) {
    throw new Error("Invalid PREDECESSOR bytes32");
  }

  const delay = BigInt(process.env.DELAY || "172800");

  if (delay <= 0n) {
    throw new Error("Invalid DELAY");
  }

  const chainId = (await ethers.provider.getNetwork()).chainId;
  const nonce = ledger.nextNonce;

  const salt = ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(
      ["string", "uint256", "string", "uint256"],
      ["ATAMO", chainId, action, nonce]
    )
  );

  const operationId = ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(
      ["address", "bytes", "bytes32", "bytes32"],
      [target, data, predecessor, salt]
    )
  );

  const entry = {
    nonce,
    action,
    network: network.name,
    chainId: chainId.toString(),
    target,
    data,
    predecessor,
    salt,
    delay: delay.toString(),
    operationId,
    createdAt: new Date().toISOString()
  };

  ledger.operations.push(entry);
  ledger.nextNonce = nonce + 1;

  saveLedger(ledger);

  console.log("\nGovernance operation created:");
  console.log(JSON.stringify(entry, null, 2));

  console.log("\nUse these Timelock.schedule args:");
  console.log("target:", target);
  console.log("data:", data);
  console.log("predecessor:", predecessor);
  console.log("salt:", salt);
  console.log("delay:", delay.toString());

  console.log("\noperationId:", operationId);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});