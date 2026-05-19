const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await ethers.getSigners();

  const TIMELOCK_ADDRESS = process.env.TIMELOCK_ADDRESS;
  const SAFE_CONTROLLER_ADDRESS = process.env.SAFE_CONTROLLER_ADDRESS;

  if (!ethers.isAddress(TIMELOCK_ADDRESS)) {
    throw new Error("Invalid TIMELOCK_ADDRESS");
  }

  if (!ethers.isAddress(SAFE_CONTROLLER_ADDRESS)) {
    throw new Error("Invalid SAFE_CONTROLLER_ADDRESS");
  }

  const timelockCode = await ethers.provider.getCode(TIMELOCK_ADDRESS);
  if (timelockCode === "0x") {
    throw new Error("TIMELOCK_ADDRESS has no contract code");
  }

  const safeCode = await ethers.provider.getCode(SAFE_CONTROLLER_ADDRESS);
  if (safeCode === "0x") {
    throw new Error("SAFE_CONTROLLER_ADDRESS has no contract code");
  }

  console.log("Deploying TokenActionRecorder...");
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);
  console.log("Timelock:", TIMELOCK_ADDRESS);
  console.log("Safe:", SAFE_CONTROLLER_ADDRESS);

  const Recorder = await ethers.getContractFactory("TokenActionRecorder");
  const recorder = await Recorder.deploy(TIMELOCK_ADDRESS, SAFE_CONTROLLER_ADDRESS);

  await recorder.waitForDeployment();

  const recorderAddress = await recorder.getAddress();

  console.log("====================================");
  console.log("TOKEN ACTION RECORDER DEPLOYED TO:");
  console.log(recorderAddress);
  console.log("====================================");

  const deployment = {
    network: hre.network.name,
    deployer: deployer.address,
    tokenActionRecorder: recorderAddress,
    timelock: TIMELOCK_ADDRESS,
    safe: SAFE_CONTROLLER_ADDRESS,
    deployedAt: new Date().toISOString()
  };

  fs.mkdirSync("deployments", { recursive: true });
  fs.writeFileSync(
    `deployments/TokenActionRecorder-${hre.network.name}.json`,
    JSON.stringify(deployment, null, 2)
  );

  console.log("Saved deployment file.");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});