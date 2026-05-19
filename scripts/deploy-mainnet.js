const fs = require("fs");
const { ethers, upgrades, network } = require("hardhat");
const { getImplementationAddress } = require("@openzeppelin/upgrades-core");

async function main() {
  const [deployer] = await ethers.getSigners();

  const SAFE_CONTROLLER_ADDRESS = process.env.SAFE_CONTROLLER_ADDRESS;

  if (!SAFE_CONTROLLER_ADDRESS) {
    throw new Error("Missing SAFE_CONTROLLER_ADDRESS in .env");
  }

  const safe = ethers.getAddress(SAFE_CONTROLLER_ADDRESS);

  const guardian = safe;

  const MIN_DELAY = 2 * 24 * 60 * 60;
  const GRACE_PERIOD = 60 * 24 * 60 * 60;

  console.log("====================================");
  console.log("ATAMO MAINNET DEPLOYMENT");
  console.log("====================================");
  console.log("Network:", network.name);
  console.log("Deployer:", deployer.address);
  console.log("Safe controller:", safe);
  console.log("Guardian:", guardian);

  fs.mkdirSync("deployments", { recursive: true });

  console.log("\nDeploying Timelock proxy...");

  const Timelock = await ethers.getContractFactory("Timelock");

  const timelock = await upgrades.deployProxy(
    Timelock,
    [safe, guardian, MIN_DELAY, GRACE_PERIOD],
    {
      initializer: "initialize",
      kind: "uups",
    }
  );

  await timelock.waitForDeployment();

  const timelockProxy = await timelock.getAddress();

  const timelockImplementation = await getImplementationAddress(
    ethers.provider,
    timelockProxy
  );

  console.log("Timelock proxy:", timelockProxy);
  console.log("Timelock implementation:", timelockImplementation);

  console.log("\nDeploying SecureToken proxy...");

  const SecureToken = await ethers.getContractFactory("SecureToken");

  const token = await upgrades.deployProxy(
    SecureToken,
    [timelockProxy],
    {
      initializer: "initialize",
      kind: "uups",
    }
  );

  await token.waitForDeployment();

  const tokenProxy = await token.getAddress();

  const tokenImplementation = await getImplementationAddress(
    ethers.provider,
    tokenProxy
  );

  console.log("SecureToken proxy:", tokenProxy);
  console.log("SecureToken implementation:", tokenImplementation);

  console.log("\nDeploying ATMSParticipationVault...");

  const ATMSParticipationVault = await ethers.getContractFactory(
    "ATMSParticipationVault"
  );

  const minimumStake = ethers.parseUnits("50000", 18);
  const cooldownPeriod = 30 * 24 * 60 * 60;
  const supportThreshold = ethers.parseUnits("100000", 18);
  const proposalCreationCooldown = 24 * 60 * 60;

  const vault = await ATMSParticipationVault.deploy(
    tokenProxy,
    safe,
    minimumStake,
    cooldownPeriod,
    supportThreshold,
    proposalCreationCooldown
  );

  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();

  console.log("ATMSParticipationVault:", vaultAddress);

  console.log("\nDeploying TokenActionRecorder...");

  const TokenActionRecorder = await ethers.getContractFactory(
    "TokenActionRecorder"
  );

  const recorder = await TokenActionRecorder.deploy(
    timelockProxy,
    safe
  );

  await recorder.waitForDeployment();

  const recorderAddress = await recorder.getAddress();

  console.log("TokenActionRecorder:", recorderAddress);

  console.log("\nRunning post-deployment checks...");

  const timelockOwner = await timelock.owner();
  const tokenOwner = await token.owner();
  const tokenTimelock = await token.timelock();
  const vaultController = await vault.controller();
  const vaultToken = await vault.token();
  const recorderSafe = await recorder.safe();
  const recorderTimelock = await recorder.timelock();

  if (ethers.getAddress(timelockOwner) !== safe) {
    throw new Error(`Timelock owner mismatch: ${timelockOwner}`);
  }

  if (ethers.getAddress(tokenOwner) !== ethers.getAddress(timelockProxy)) {
    throw new Error(`SecureToken owner mismatch: ${tokenOwner}`);
  }

  if (ethers.getAddress(tokenTimelock) !== ethers.getAddress(timelockProxy)) {
    throw new Error(`SecureToken timelock mismatch: ${tokenTimelock}`);
  }

  if (ethers.getAddress(vaultController) !== safe) {
    throw new Error(`Vault controller mismatch: ${vaultController}`);
  }

  if (ethers.getAddress(vaultToken) !== ethers.getAddress(tokenProxy)) {
    throw new Error(`Vault token mismatch: ${vaultToken}`);
  }

  if (ethers.getAddress(recorderSafe) !== safe) {
    throw new Error(`Recorder safe mismatch: ${recorderSafe}`);
  }

  if (ethers.getAddress(recorderTimelock) !== ethers.getAddress(timelockProxy)) {
    throw new Error(`Recorder timelock mismatch: ${recorderTimelock}`);
  }

  console.log("Post-deployment checks passed.");

  const deployment = {
    network: network.name,
    chainId: 1,
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,

    envNames: {
      safeController: "SAFE_CONTROLLER_ADDRESS",
      timelockProxy: "TIMELOCK_ADDRESS",
      secureTokenProxy: "ATMS_TOKEN_ADDRESS",
      vault: "VAULT_ADDRESS",
      tokenActionRecorder: "TOKEN_ACTION_RECORDER_ADDRESS",
    },

    safeController: safe,
    guardian,

    contracts: {
      TIMELOCK_ADDRESS: timelockProxy,
      TIMELOCK_IMPLEMENTATION: timelockImplementation,

      ATMS_TOKEN_ADDRESS: tokenProxy,
      ATMS_TOKEN_IMPLEMENTATION: tokenImplementation,

      VAULT_ADDRESS: vaultAddress,

      TOKEN_ACTION_RECORDER_ADDRESS: recorderAddress,
    },

    parameters: {
      minDelaySeconds: MIN_DELAY,
      gracePeriodSeconds: GRACE_PERIOD,
      minimumStake: minimumStake.toString(),
      cooldownPeriodSeconds: cooldownPeriod,
      supportThreshold: supportThreshold.toString(),
      proposalCreationCooldownSeconds: proposalCreationCooldown,
    },
  };

  fs.writeFileSync(
    "deployments/mainnet-latest.json",
    JSON.stringify(deployment, null, 2)
  );

  console.log("\nSaved deployment file:");
  console.log("deployments/mainnet-latest.json");

  console.log("\nAdd these to .env:");
  console.log(`TIMELOCK_ADDRESS=${timelockProxy}`);
  console.log(`ATMS_TOKEN_ADDRESS=${tokenProxy}`);
  console.log(`VAULT_ADDRESS=${vaultAddress}`);
  console.log(`TOKEN_ACTION_RECORDER_ADDRESS=${recorderAddress}`);

  console.log("\n====================================");
  console.log("DEPLOYMENT COMPLETE");
  console.log("====================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});