const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await ethers.getSigners();

  const ATMS_TOKEN_ADDRESS = process.env.ATMS_TOKEN_ADDRESS;
  const TIMELOCK_CONTROLLER_ADDRESS = process.env.TIMELOCK_ADDRESS;

  if (!ethers.isAddress(ATMS_TOKEN_ADDRESS)) {
    throw new Error("Invalid ATMS_TOKEN_ADDRESS");
  }

  if (!ethers.isAddress(TIMELOCK_CONTROLLER_ADDRESS)) {
    throw new Error("Invalid TIMELOCK_PROXY_ADDRESS");
  }

  const tokenCode = await ethers.provider.getCode(ATMS_TOKEN_ADDRESS);
  if (tokenCode === "0x") {
    throw new Error("ATMS token address has no contract code");
  }

  const timelockCode = await ethers.provider.getCode(TIMELOCK_CONTROLLER_ADDRESS);
  if (timelockCode === "0x") {
    throw new Error("Timelock controller address has no contract code");
  }

  // 50,000 ATMS with 18 decimals
  const MINIMUM_STAKE = ethers.parseUnits("50000", 18);

  // 7 days
  const COOLDOWN_PERIOD = 7 * 24 * 60 * 60;

  // Example: 500,000 weighted ATMS support threshold
  const SUPPORT_THRESHOLD = ethers.parseUnits("500000", 18);

  // 1 day proposal creation cooldown
  const PROPOSAL_CREATION_COOLDOWN = 24 * 60 * 60;

  console.log("Deploying ATMSParticipationVault...");
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);
  console.log("ATMS token:", ATMS_TOKEN_ADDRESS);
  console.log("Controller/Timelock:", TIMELOCK_CONTROLLER_ADDRESS);
  console.log("Minimum stake:", MINIMUM_STAKE.toString());
  console.log("Cooldown:", COOLDOWN_PERIOD);
  console.log("Support threshold:", SUPPORT_THRESHOLD.toString());
  console.log("Proposal creation cooldown:", PROPOSAL_CREATION_COOLDOWN);

  const Vault = await ethers.getContractFactory("ATMSParticipationVault");

  const vault = await Vault.deploy(
    ATMS_TOKEN_ADDRESS,
    TIMELOCK_CONTROLLER_ADDRESS,
    MINIMUM_STAKE,
    COOLDOWN_PERIOD,
    SUPPORT_THRESHOLD,
    PROPOSAL_CREATION_COOLDOWN
  );

  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();

  console.log("Vault deployed:", vaultAddress);

  const deployment = {
    network: hre.network.name,
    deployer: deployer.address,
    vault: vaultAddress,
    token: ATMS_TOKEN_ADDRESS,
    controller: TIMELOCK_CONTROLLER_ADDRESS,
    controllerType: "Timelock proxy",
    minimumStake: MINIMUM_STAKE.toString(),
    cooldownPeriod: COOLDOWN_PERIOD,
    supportThreshold: SUPPORT_THRESHOLD.toString(),
    proposalCreationCooldown: PROPOSAL_CREATION_COOLDOWN,
    deployedAt: new Date().toISOString()
  };

  fs.mkdirSync("deployments", { recursive: true });
  fs.writeFileSync(
    `deployments/ATMSParticipationVault-${hre.network.name}.json`,
    JSON.stringify(deployment, null, 2)
  );

  console.log("Saved deployment file.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});