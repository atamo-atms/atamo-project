const { expect } = require("chai");
const { ethers, upgrades, network } = require("hardhat");

describe("Timelock flow: schedule -> wait -> execute", function () {
  let timelock;
  let token;
  let safeOwner;
  let other;
  let recipient;

  const MIN_DELAY = 2 * 24 * 60 * 60; // 2 days
  const GRACE_PERIOD = 60 * 24 * 60 * 60; // 60 days

  beforeEach(async function () {
    [safeOwner, other, recipient] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await upgrades.deployProxy(
      Timelock,
      [
        safeOwner.address,                 // safeOwner
        ethers.ZeroAddress,               // guardian disabled
        MIN_DELAY,                        // minDelay
        GRACE_PERIOD,                     // gracePeriod
      ],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    token = await upgrades.deployProxy(
      SecureToken,
      [await timelock.getAddress()],      // timelock is token controller
      { kind: "uups", initializer: "initialize" }
    );
    await token.waitForDeployment();
  });

  it("schedules, waits, and executes a mint through timelock", async function () {
    const amount = ethers.parseUnits("1000", 18);

    const data = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount,
    ]);

    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("mint-1"));
    const delay = MIN_DELAY;

    const opId = await timelock.getOperationId(
      await token.getAddress(),
      data,
      predecessor,
      salt
    );

    // schedule
    await timelock.schedule(
      await token.getAddress(),
      data,
      predecessor,
      salt,
      delay
    );

    expect(await timelock.isDone(opId)).to.equal(false);

    // too early should fail
    let tooEarly = false;
    try {
      await timelock.execute(
        await token.getAddress(),
        data,
        predecessor,
        salt
      );
    } catch (error) {
      tooEarly = true;
      expect(error.message).to.include("Too early");
    }
    expect(tooEarly).to.equal(true);

    // move time forward past minDelay
    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

    // now execute
    await timelock.execute(
      await token.getAddress(),
      data,
      predecessor,
      salt
    );

    expect(await timelock.isDone(opId)).to.equal(true);
    expect(await token.balanceOf(recipient.address)).to.equal(amount);
    expect(await token.totalSupply()).to.equal(amount);
  });

  it("cannot execute after grace period expires", async function () {
    const amount = ethers.parseUnits("1", 18);

    const data = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount,
    ]);

    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("mint-expire"));
    const delay = MIN_DELAY;

    await timelock.schedule(
      await token.getAddress(),
      data,
      predecessor,
      salt,
      delay
    );

    // move past executeAfter + gracePeriod
    await network.provider.send("evm_increaseTime", [MIN_DELAY + GRACE_PERIOD + 2]);
    await network.provider.send("evm_mine");

    let expired = false;
    try {
      await timelock.execute(
        await token.getAddress(),
        data,
        predecessor,
        salt
      );
    } catch (error) {
      expired = true;
      expect(error.message).to.include("Grace expired");
    }

    expect(expired).to.equal(true);
    expect(await token.totalSupply()).to.equal(0n);
  });
});