const { ethers, upgrades } = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await ethers.getSigners();

  const SAFE_OWNER = process.env.SAFE_CONTROLLER_ADDRESS;

  if (!ethers.isAddress(SAFE_OWNER)) {
    throw new Error("Invalid SAFE_CONTROLLER_ADDRESS");
  }

  // Guardian disabled permanently
  const GUARDIAN = ethers.ZeroAddress;

  // Production security parameters
  const MIN_DELAY = 2 * 24 * 60 * 60;      // 2 days
  const GRACE_PERIOD = 60 * 24 * 60 * 60;  // 60 days

  console.log("Deploying Timelock...");
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);
  console.log("Safe owner:", SAFE_OWNER);
  console.log("Guardian:", GUARDIAN);
  console.log("Min delay:", MIN_DELAY);
  console.log("Grace period:", GRACE_PERIOD);

  const Timelock = await ethers.getContractFactory("Timelock");

  const timelock = await upgrades.deployProxy(
    Timelock,
    [SAFE_OWNER, GUARDIAN, MIN_DELAY, GRACE_PERIOD],
    {
      kind: "uups",
      initializer: "initialize"
    }
  );

  await timelock.waitForDeployment();

  const proxyAddress = await timelock.getAddress();

  const implementationAddress =
    await upgrades.erc1967.getImplementationAddress(proxyAddress);

  console.log("====================================");
  console.log("TIMELOCK PROXY DEPLOYED TO:");
  console.log(proxyAddress);

  console.log("TIMELOCK IMPLEMENTATION:");
  console.log(implementationAddress);
  console.log("====================================");

  const deployment = {
    network: hre.network.name,
    deployer: deployer.address,
    timelockProxy: proxyAddress,
    timelockImplementation: implementationAddress,
    safeOwner: SAFE_OWNER,
    guardian: GUARDIAN,
    minDelay: MIN_DELAY,
    gracePeriod: GRACE_PERIOD,
    deployedAt: new Date().toISOString()
  };

  fs.mkdirSync("deployments", { recursive: true });

  fs.writeFileSync(
    `deployments/Timelock-${hre.network.name}.json`,
    JSON.stringify(deployment, null, 2)
  );

  console.log("Saved deployment file.");
  console.log("IMPORTANT: Put proxy address into TIMELOCK_ADDRESS in .env");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});