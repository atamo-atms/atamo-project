const { ethers, upgrades } = require("hardhat");

async function main() {
  const proxyAddress = process.env.TIMELOCK_ADDRESS;

  if (!ethers.isAddress(proxyAddress)) {
    throw new Error("Invalid TIMELOCK_ADDRESS");
  }

  const code = await ethers.provider.getCode(proxyAddress);
  if (code === "0x") {
    throw new Error("TIMELOCK_ADDRESS has no contract code");
  }

  console.log("Validating upgrade compatibility for Timelock proxy:", proxyAddress);

  const Timelock = await ethers.getContractFactory("Timelock");

  await upgrades.validateUpgrade(proxyAddress, Timelock);

  console.log("OK: Timelock storage layout & upgrade safety checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});