const { expect } = require("chai");
const { ethers, upgrades, network } = require("hardhat");

describe("SecureToken upgrade authorization path", function () {
  let timelock;
  let token;
  let safeOwner;
  let recipient;

  const MIN_DELAY = 2 * 24 * 60 * 60; // 2 days
  const GRACE_PERIOD = 60 * 24 * 60 * 60; // 60 days

  beforeEach(async function () {
    [safeOwner, recipient] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await upgrades.deployProxy(
      Timelock,
      [
        safeOwner.address,
        ethers.ZeroAddress,
        MIN_DELAY,
        GRACE_PERIOD,
      ],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    token = await upgrades.deployProxy(
      SecureToken,
      [await timelock.getAddress()],
      { kind: "uups", initializer: "initialize" }
    );
    await token.waitForDeployment();
  });

  async function increaseTime(seconds) {
    await network.provider.send("evm_increaseTime", [seconds]);
    await network.provider.send("evm_mine");
  }

  it("requires requestUpgrade -> approveUpgrade -> upgradeToAndCall through timelock", async function () {
    const tokenAddress = await token.getAddress();
    const timelockAddress = await timelock.getAddress();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    const newImplementation = await SecureToken.deploy();
    await newImplementation.waitForDeployment();
    const newImplementationAddress = await newImplementation.getAddress();

    const secret = "upgrade-secret-1";
    const nonce = await token.upgradeNonce();
    const commitHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ["address", "string", "uint256"],
        [newImplementationAddress, secret, nonce]
      )
    );

    // Step 1: requestUpgrade(commitHash) through timelock
    const requestData = token.interface.encodeFunctionData("requestUpgrade", [
      commitHash,
    ]);
    const requestPredecessor = ethers.ZeroHash;
    const requestSalt = ethers.keccak256(
      ethers.toUtf8Bytes("request-upgrade-1")
    );

    await timelock.schedule(
      tokenAddress,
      requestData,
      requestPredecessor,
      requestSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    await timelock.execute(
      tokenAddress,
      requestData,
      requestPredecessor,
      requestSalt
    );

    expect(await token.lastUpgradeCommitHash()).to.equal(commitHash);

    // Step 2: wait for token proposal delay, then approveUpgrade
    await increaseTime(MIN_DELAY + 1);

    const approveData = token.interface.encodeFunctionData("approveUpgrade", [
      newImplementationAddress,
      secret,
      nonce,
    ]);
    const approvePredecessor = ethers.ZeroHash;
    const approveSalt = ethers.keccak256(
      ethers.toUtf8Bytes("approve-upgrade-1")
    );

    await timelock.schedule(
      tokenAddress,
      approveData,
      approvePredecessor,
      approveSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    await timelock.execute(
      tokenAddress,
      approveData,
      approvePredecessor,
      approveSalt
    );

    expect(await token.lastUpgradeCommitHash()).to.equal(ethers.ZeroHash);
    expect(await token.lastUpgradeRequestTimestamp()).to.equal(0n);
    expect(await token.upgradeNonce()).to.equal(nonce + 1n);

    // Step 3: upgradeToAndCall(newImplementation, "0x") through timelock
    const upgradeData = token.interface.encodeFunctionData("upgradeToAndCall", [
      newImplementationAddress,
      "0x",
    ]);
    const upgradePredecessor = ethers.ZeroHash;
    const upgradeSalt = ethers.keccak256(
      ethers.toUtf8Bytes("execute-upgrade-1")
    );

    await timelock.schedule(
      tokenAddress,
      upgradeData,
      upgradePredecessor,
      upgradeSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    await timelock.execute(
      tokenAddress,
      upgradeData,
      upgradePredecessor,
      upgradeSalt
    );

    expect(await token.owner()).to.equal(timelockAddress);
    expect(await token.timelock()).to.equal(timelockAddress);
  });

  it("cannot approve upgrade with wrong secret", async function () {
    const tokenAddress = await token.getAddress();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    const newImplementation = await SecureToken.deploy();
    await newImplementation.waitForDeployment();
    const newImplementationAddress = await newImplementation.getAddress();

    const correctSecret = "correct-secret";
    const wrongSecret = "wrong-secret";
    const nonce = await token.upgradeNonce();

    const commitHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ["address", "string", "uint256"],
        [newImplementationAddress, correctSecret, nonce]
      )
    );

    const requestData = token.interface.encodeFunctionData("requestUpgrade", [
      commitHash,
    ]);
    const requestSalt = ethers.keccak256(ethers.toUtf8Bytes("bad-secret-req"));

    await timelock.schedule(
      tokenAddress,
      requestData,
      ethers.ZeroHash,
      requestSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    await timelock.execute(
      tokenAddress,
      requestData,
      ethers.ZeroHash,
      requestSalt
    );

    await increaseTime(MIN_DELAY + 1);

    const approveData = token.interface.encodeFunctionData("approveUpgrade", [
      newImplementationAddress,
      wrongSecret,
      nonce,
    ]);
    const approveSalt = ethers.keccak256(ethers.toUtf8Bytes("bad-secret-app"));

    await timelock.schedule(
      tokenAddress,
      approveData,
      ethers.ZeroHash,
      approveSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    let reverted = false;
    try {
      await timelock.execute(
        tokenAddress,
        approveData,
        ethers.ZeroHash,
        approveSalt
      );
    } catch (error) {
      reverted = true;
      expect(error.message).to.include("Call failed");
    }

    expect(reverted).to.equal(true);
    expect(await token.lastUpgradeCommitHash()).to.equal(commitHash);
  });

  it("cannot upgrade after requestUpgrade but before approveUpgrade clears the commit hash", async function () {
    const tokenAddress = await token.getAddress();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    const newImplementation = await SecureToken.deploy();
    await newImplementation.waitForDeployment();
    const newImplementationAddress = await newImplementation.getAddress();

    const secret = "pending-upgrade-secret";
    const nonce = await token.upgradeNonce();

    const commitHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ["address", "string", "uint256"],
        [newImplementationAddress, secret, nonce]
      )
    );

    // Step 1: request upgrade through timelock
    const requestData = token.interface.encodeFunctionData("requestUpgrade", [
      commitHash,
    ]);
    const requestSalt = ethers.keccak256(
      ethers.toUtf8Bytes("premature-upgrade-request")
    );

    await timelock.schedule(
      tokenAddress,
      requestData,
      ethers.ZeroHash,
      requestSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    await timelock.execute(
      tokenAddress,
      requestData,
      ethers.ZeroHash,
      requestSalt
    );

    expect(await token.lastUpgradeCommitHash()).to.equal(commitHash);

    // Step 2: try to upgrade BEFORE approveUpgrade
    const upgradeData = token.interface.encodeFunctionData("upgradeToAndCall", [
      newImplementationAddress,
      "0x",
    ]);
    const upgradeSalt = ethers.keccak256(
      ethers.toUtf8Bytes("premature-upgrade-execute")
    );

    await timelock.schedule(
      tokenAddress,
      upgradeData,
      ethers.ZeroHash,
      upgradeSalt,
      MIN_DELAY
    );

    await increaseTime(MIN_DELAY + 1);

    let reverted = false;
    try {
      await timelock.execute(
        tokenAddress,
        upgradeData,
        ethers.ZeroHash,
        upgradeSalt
      );
    } catch (error) {
      reverted = true;
      expect(error.message).to.include("Call failed");
    }

    expect(reverted).to.equal(true);
    expect(await token.lastUpgradeCommitHash()).to.equal(commitHash);
  });
});