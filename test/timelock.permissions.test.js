const { expect } = require("chai");
const { ethers, upgrades, network } = require("hardhat");

describe("Timelock permission controls", function () {
  let timelock;
  let token;
  let safeOwner;
  let guardian;
  let outsider;
  let recipient;

  const MIN_DELAY = 2 * 24 * 60 * 60; // 2 days
  const GRACE_PERIOD = 14 * 24 * 60 * 60; // 14 days

  beforeEach(async function () {
    [safeOwner, guardian, outsider, recipient] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await upgrades.deployProxy(
      Timelock,
      [
        safeOwner.address,   // owner
        guardian.address,    // guardian enabled for test only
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

  function buildMintCalldata(amount, to) {
    return token.interface.encodeFunctionData("mintByTimelock", [to, amount]);
  }

  it("only owner can schedule, execute, and reschedule", async function () {
    const amount = ethers.parseUnits("10", 18);
    const data = buildMintCalldata(amount, recipient.address);
    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("owner-only"));
    const tokenAddress = await token.getAddress();

    // outsider cannot schedule
    let scheduleReverted = false;
    try {
      await timelock
        .connect(outsider)
        .schedule(tokenAddress, data, predecessor, salt, MIN_DELAY);
    } catch (error) {
      scheduleReverted = true;
      expect(error.message).to.include("Ownable");
    }
    expect(scheduleReverted).to.equal(true);

    // owner schedules
    await timelock.schedule(tokenAddress, data, predecessor, salt, MIN_DELAY);

    const opId = await timelock.getOperationId(
      tokenAddress,
      data,
      predecessor,
      salt
    );

    // outsider cannot reschedule
    let rescheduleReverted = false;
    try {
      await timelock.connect(outsider).reschedule(opId, MIN_DELAY + 3600);
    } catch (error) {
      rescheduleReverted = true;
      expect(error.message).to.include("Ownable");
    }
    expect(rescheduleReverted).to.equal(true);

    // owner reschedules
    await timelock.reschedule(opId, MIN_DELAY + 3600);

    // outsider cannot execute even after time passes
    await network.provider.send("evm_increaseTime", [MIN_DELAY + 3600 + 1]);
    await network.provider.send("evm_mine");

    let executeReverted = false;
    try {
      await timelock
        .connect(outsider)
        .execute(tokenAddress, data, predecessor, salt);
    } catch (error) {
      executeReverted = true;
      expect(error.message).to.include("Ownable");
    }
    expect(executeReverted).to.equal(true);

    // owner executes
    await timelock.execute(tokenAddress, data, predecessor, salt);

    expect(await token.balanceOf(recipient.address)).to.equal(amount);
  });

  it("guardian can cancel, but cannot schedule or execute", async function () {
    const amount = ethers.parseUnits("15", 18);
    const data = buildMintCalldata(amount, recipient.address);
    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("guardian-test"));
    const tokenAddress = await token.getAddress();

    // guardian cannot schedule
    let scheduleReverted = false;
    try {
      await timelock
        .connect(guardian)
        .schedule(tokenAddress, data, predecessor, salt, MIN_DELAY);
    } catch (error) {
      scheduleReverted = true;
      expect(error.message).to.include("Ownable");
    }
    expect(scheduleReverted).to.equal(true);

    // owner schedules
    await timelock.schedule(tokenAddress, data, predecessor, salt, MIN_DELAY);

    const opId = await timelock.getOperationId(
      tokenAddress,
      data,
      predecessor,
      salt
    );

    // guardian can cancel
    await timelock.connect(guardian).cancel(opId);

    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

    // guardian cannot execute
    let executeReverted = false;
    try {
      await timelock
        .connect(guardian)
        .execute(tokenAddress, data, predecessor, salt);
    } catch (error) {
      executeReverted = true;
      expect(error.message).to.include("Ownable");
    }
    expect(executeReverted).to.equal(true);

    // owner also cannot execute now because it was cancelled
    let cancelledReverted = false;
    try {
      await timelock.execute(tokenAddress, data, predecessor, salt);
    } catch (error) {
      cancelledReverted = true;
      expect(error.message).to.include("Cancelled");
    }
    expect(cancelledReverted).to.equal(true);

    expect(await token.totalSupply()).to.equal(0n);
  });

  it("only timelock self-call can run setMinDelay, setGracePeriod, and setGuardian", async function () {
    const timelockAddress = await timelock.getAddress();

    // direct calls from owner must fail
    let minDelayReverted = false;
    try {
      await timelock.setMinDelay(MIN_DELAY + 1);
    } catch (error) {
      minDelayReverted = true;
      expect(error.message).to.include("Only Timelock self");
    }
    expect(minDelayReverted).to.equal(true);

    let graceReverted = false;
    try {
      await timelock.setGracePeriod(GRACE_PERIOD + 1);
    } catch (error) {
      graceReverted = true;
      expect(error.message).to.include("Only Timelock self");
    }
    expect(graceReverted).to.equal(true);

    let guardianReverted = false;
    try {
      await timelock.setGuardian(outsider.address);
    } catch (error) {
      guardianReverted = true;
      expect(error.message).to.include("Only Timelock self");
    }
    expect(guardianReverted).to.equal(true);

    // schedule self-call: setMinDelay
    const newMinDelay = MIN_DELAY + 3600;
    const minDelayData = timelock.interface.encodeFunctionData("setMinDelay", [
      newMinDelay,
    ]);
    const predecessor = ethers.ZeroHash;
    const salt1 = ethers.keccak256(ethers.toUtf8Bytes("self-min-delay"));

    await timelock.schedule(
      timelockAddress,
      minDelayData,
      predecessor,
      salt1,
      MIN_DELAY
    );

    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

    await timelock.execute(
      timelockAddress,
      minDelayData,
      predecessor,
      salt1
    );

    expect(await timelock.minDelay()).to.equal(newMinDelay);

    // schedule self-call: setGracePeriod
    const newGracePeriod = GRACE_PERIOD + 3600;
    const graceData = timelock.interface.encodeFunctionData("setGracePeriod", [
      newGracePeriod,
    ]);
    const salt2 = ethers.keccak256(ethers.toUtf8Bytes("self-grace"));

    await timelock.schedule(
      timelockAddress,
      graceData,
      predecessor,
      salt2,
      newMinDelay
    );

    await network.provider.send("evm_increaseTime", [newMinDelay + 1]);
    await network.provider.send("evm_mine");

    await timelock.execute(
      timelockAddress,
      graceData,
      predecessor,
      salt2
    );

    expect(await timelock.gracePeriod()).to.equal(newGracePeriod);

    // schedule self-call: setGuardian
    const guardianData = timelock.interface.encodeFunctionData("setGuardian", [
      ethers.ZeroAddress,
    ]);
    const salt3 = ethers.keccak256(ethers.toUtf8Bytes("self-guardian"));

    await timelock.schedule(
      timelockAddress,
      guardianData,
      predecessor,
      salt3,
      newMinDelay
    );

    await network.provider.send("evm_increaseTime", [newMinDelay + 1]);
    await network.provider.send("evm_mine");

    await timelock.execute(
      timelockAddress,
      guardianData,
      predecessor,
      salt3
    );

    expect(await timelock.guardian()).to.equal(ethers.ZeroAddress);
  });
});