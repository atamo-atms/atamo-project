const { ethers, upgrades } = require("hardhat");

async function main() {
  // Mainnet Timelock PROXY (Deliberation Period) -> already deployed
  const TIMELOCK_PROXY = process.env.TIMELOCK_ADDRESS;;

  console.log("Deploying SecureToken (ATAMO) proxy...");
  console.log("Timelock proxy:", TIMELOCK_PROXY);

  const Token = await ethers.getContractFactory("SecureToken");

  const token = await upgrades.deployProxy(
    Token,
    [TIMELOCK_PROXY],
    { kind: "uups", initializer: "initialize" }
  );

  await token.waitForDeployment();

  const tokenProxy = await token.getAddress();

  console.log("====================================");
  console.log("ATAMO TOKEN PROXY DEPLOYED TO:");
  console.log(tokenProxy);
  console.log("====================================");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});