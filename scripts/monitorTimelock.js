require("dotenv").config();
const { ethers } = require("ethers");

const TIMELOCK_PROXY = "0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e";

const ABI = [
  "event OperationScheduled(bytes32 indexed id,address indexed target,uint64 executeAfter,uint64 executeBefore,bytes32 indexed salt,bytes32 predecessor)",
  "event OperationExecuted(bytes32 indexed id,address indexed target)",
  "event OperationCancelled(bytes32 indexed id,address indexed canceller)",
];

async function main() {
  const url = process.env.MAINNET_RPC_URL;
  if (!url) throw new Error("Missing MAINNET_RPC_URL in env");

  const provider = new ethers.JsonRpcProvider(url);
  const tl = new ethers.Contract(TIMELOCK_PROXY, ABI, provider);

  console.log("Monitoring Timelock:", TIMELOCK_PROXY);

  tl.on("OperationScheduled", (id, target, executeAfter, executeBefore, salt, predecessor, ev) => {
    console.log("\n[OperationScheduled]");
    console.log("  id:", id);
    console.log("  target:", target);
    console.log("  executeAfter:", executeAfter.toString());
    console.log("  executeBefore:", executeBefore.toString());
    console.log("  salt:", salt);
    console.log("  predecessor:", predecessor);
    console.log("  tx:", ev.log.transactionHash);
  });

  tl.on("OperationExecuted", (id, target, ev) => {
    console.log("\n[OperationExecuted]");
    console.log("  id:", id);
    console.log("  target:", target);
    console.log("  tx:", ev.log.transactionHash);
  });

  tl.on("OperationCancelled", (id, canceller, ev) => {
    console.log("\n[OperationCancelled]");
    console.log("  id:", id);
    console.log("  canceller:", canceller);
    console.log("  tx:", ev.log.transactionHash);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
