const { ethers, upgrades } = require("hardhat");

async function main() {

    // ===============================
    // >>>>> REPLACE THIS <<<<<
    // ===============================
    const SAFE_OWNER = "0xe3b72bdb899364ce86949746D31CCba5f384b949";

    // No guardian (disabled)
    const GUARDIAN = ethers.ZeroAddress;

    // Production security parameters
    const MIN_DELAY = 2 * 24 * 60 * 60;      // 2 days
    const GRACE_PERIOD = 14 * 24 * 60 * 60;  // 14 days

    console.log("Deploying Timelock...");
    console.log("Safe owner:", SAFE_OWNER);
    console.log("Guardian:", GUARDIAN);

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

    console.log("====================================");
    console.log("TIMELOCK PROXY DEPLOYED TO:");
    console.log(proxyAddress);
    console.log("====================================");

    console.log("IMPORTANT: Save this address. This is the Deliberation Period contract.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});