const { ethers } = require("hardhat");

async function main() {
  const TIMELOCK_PROXY = "0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e";        // your deployed timelock proxy
  const SAFE_ADDRESS  = "0xe3b72bdb899364ce86949746D31CCba5f384b949";

  console.log("Deploying SecureTokenGovernance...");
  console.log("Timelock proxy:", TIMELOCK_PROXY);
  console.log("Safe:", SAFE_ADDRESS);

  const Gov = await ethers.getContractFactory("SecureTokenGovernance");
  const gov = await Gov.deploy(TIMELOCK_PROXY, SAFE_ADDRESS);
  await gov.waitForDeployment();

  console.log("====================================");
  console.log("GOVERNANCE DEPLOYED TO:");
  console.log(await gov.getAddress());
  console.log("====================================");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});