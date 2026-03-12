const { ethers, upgrades } = require("hardhat");

async function main() {
  const proxyAddress = "0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e"; //Timelock proxy
  console.log("Validating upgrade compatibility for Timelock proxy:", proxyAddress);

  const Timelock = await ethers.getContractFactory("Timelock"); //Time lock contract
  await upgrades.validateUpgrade(proxyAddress, Timelock);

  console.log("OK: storage layout & upgrade safety checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
