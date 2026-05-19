const { ethers, upgrades } = require("hardhat");

async function main() {
  const proxyAddress = process.env.ATMS_TOKEN_ADDRESS;

  if (!ethers.isAddress(proxyAddress)) {
    throw new Error("Invalid ATMS_TOKEN_ADDRESS");
  }

  const code = await ethers.provider.getCode(proxyAddress);
  if (code === "0x") {
    throw new Error("ATMS_TOKEN_ADDRESS has no contract code");
  }

  console.log("Validating upgrade compatibility for SecureToken proxy:", proxyAddress);

  const SecureToken = await ethers.getContractFactory("SecureToken");

  await upgrades.validateUpgrade(proxyAddress, SecureToken);

  console.log("OK: SecureToken storage layout & upgrade safety checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});