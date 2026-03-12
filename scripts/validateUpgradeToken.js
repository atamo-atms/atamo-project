const { ethers, upgrades } = require("hardhat");

async function main() {
  const proxyAddress = "0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82"; //Token proxy
  console.log("Validating upgrade compatibility for:", proxyAddress);

  const SecureToken = await ethers.getContractFactory("SecureToken"); //SecureToken contract
  await upgrades.validateUpgrade(proxyAddress, SecureToken);

  console.log("OK: storage layout & upgrade safety checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
