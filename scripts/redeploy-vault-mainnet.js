const fs = require("fs");
const { ethers, network } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  const tokenAddress = process.env.ATMS_TOKEN_ADDRESS;
  const safeController = process.env.SAFE_CONTROLLER_ADDRESS;

  if (!tokenAddress) throw new Error("Missing ATMS_TOKEN_ADDRESS in .env");
  if (!safeController) throw new Error("Missing SAFE_CONTROLLER_ADDRESS in .env");

  const token = ethers.getAddress(tokenAddress);
  const controller = ethers.getAddress(safeController);

  const minimumStake = ethers.parseUnits("50000", 18); // 50,000 ATMS
  const cooldownPeriod = 30 * 24 * 60 * 60; // 30 days
  const supportThreshold = ethers.parseUnits("100000", 18); // 100,000 ATMS
  const proposalCreationCooldown = 24 * 60 * 60; // 1 day

  console.log("====================================");
  console.log("ATAMO VAULT REDEPLOYMENT");
  console.log("====================================");
  console.log("Network:", network.name);
  console.log("Deployer:", deployer.address);
  console.log("Token:", token);
  console.log("Controller/Safe:", controller);
  console.log("Minimum stake:", minimumStake.toString());
  console.log("Cooldown:", cooldownPeriod);
  console.log("Support threshold:", supportThreshold.toString());
  console.log("Proposal cooldown:", proposalCreationCooldown);

  const Vault = await ethers.getContractFactory("ATMSParticipationVault");

  const vault = await Vault.deploy(
    token,
    controller,
    minimumStake,
    cooldownPeriod,
    supportThreshold,
    proposalCreationCooldown
  );

  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();

  console.log("New Vault:", vaultAddress);

  const deployedMinimumStake = await vault.minimumStake();
  const deployedToken = await vault.token();
  const deployedController = await vault.controller();

  if (deployedMinimumStake !== minimumStake) {
    throw new Error("minimumStake mismatch");
  }

  if (ethers.getAddress(deployedToken) !== token) {
    throw new Error("token mismatch");
  }

  if (ethers.getAddress(deployedController) !== controller) {
    throw new Error("controller mismatch");
  }

  fs.mkdirSync("deployments", { recursive: true });

  const record = {
    network: network.name,
    chainId: 1,
    redeployedAt: new Date().toISOString(),
    deployer: deployer.address,
    oldVault: process.env.VAULT_ADDRESS || "",
    newVault: vaultAddress,
    token,
    controller,
    parameters: {
      minimumStake: minimumStake.toString(),
      minimumStakeHuman: "50000 ATMS",
      cooldownPeriodSeconds: cooldownPeriod,
      cooldownPeriodHuman: "30 days",
      supportThreshold: supportThreshold.toString(),
      supportThresholdHuman: "100000 ATMS",
      proposalCreationCooldownSeconds: proposalCreationCooldown,
      proposalCreationCooldownHuman: "1 day",
    },
  };

  fs.writeFileSync(
    "deployments/mainnet-vault-redeploy.json",
    JSON.stringify(record, null, 2)
  );

  console.log("\nAdd/update this in .env:");
  console.log(`VAULT_ADDRESS=${vaultAddress}`);

  console.log("\nVerify command:");
  console.log(
    `npx hardhat verify --network mainnet ${vaultAddress} ${token} ${controller} ${minimumStake.toString()} ${cooldownPeriod} ${supportThreshold.toString()} ${proposalCreationCooldown}`
  );

  console.log("\nDONE");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});