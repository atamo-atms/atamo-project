const { expect } = require("chai");
const { ethers, upgrades, network } = require("hardhat");

describe("Timelock advanced controls", function () {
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

  it("cancel() prevents execution", async function () {
    const amount = ethers.parseUnits("10", 18);
    const data = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount,
    ]);

    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("cancel-test"));

    await timelock.schedule(
      await token.getAddress(),
      data,
      predecessor,
      salt,
      MIN_DELAY
    );

    const opId = await timelock.getOperationId(
      await token.getAddress(),
      data,
      predecessor,
      salt
    );

    await timelock.cancel(opId);

    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

    let reverted = false;
    try {
      await timelock.execute(
        await token.getAddress(),
        data,
        predecessor,
        salt
      );
    } catch (error) {
      reverted = true;
      expect(error.message).to.include("Cancelled");
    }

    expect(reverted).to.equal(true);
    expect(await timelock.isDone(opId)).to.equal(false);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("reschedule() only pushes later, never shorter", async function () {
    const amount = ethers.parseUnits("5", 18);
    const data = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount,
    ]);

    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes("reschedule-test"));

    await timelock.schedule(
      await token.getAddress(),
      data,
      predecessor,
      salt,
      MIN_DELAY
    );

    const opId = await timelock.getOperationId(
      await token.getAddress(),
      data,
      predecessor,
      salt
    );

    const before = await timelock.operations(opId);
    const originalExecuteAfter = before.executeAfter;

    let shortDelayReverted = false;
    try {
      await timelock.reschedule(opId, MIN_DELAY - 1);
    } catch (error) {
      shortDelayReverted = true;
      expect(error.message).to.include("Delay too short");
    }
    expect(shortDelayReverted).to.equal(true);

    const longerDelay = MIN_DELAY + 3600;
    await timelock.reschedule(opId, longerDelay);

    const after = await timelock.operations(opId);
    expect(after.executeAfter).to.be.greaterThan(originalExecuteAfter);
    expect(after.executeBefore).to.be.greaterThan(after.executeAfter);

    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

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

    await network.provider.send("evm_increaseTime", [3600 + 1]);
    await network.provider.send("evm_mine");

    await timelock.execute(
      await token.getAddress(),
      data,
      predecessor,
      salt
    );

    expect(await token.balanceOf(recipient.address)).to.equal(amount);
  });

  it("predecessor dependency must be executed first", async function () {
    const amount1 = ethers.parseUnits("7", 18);
    const amount2 = ethers.parseUnits("11", 18);

    const data1 = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount1,
    ]);
    const salt1 = ethers.keccak256(ethers.toUtf8Bytes("pred-1"));

    const predecessorForFirst = ethers.ZeroHash;

    const opId1 = await timelock.getOperationId(
      await token.getAddress(),
      data1,
      predecessorForFirst,
      salt1
    );

    const data2 = token.interface.encodeFunctionData("mintByTimelock", [
      recipient.address,
      amount2,
    ]);
    const salt2 = ethers.keccak256(ethers.toUtf8Bytes("pred-2"));

    await timelock.schedule(
      await token.getAddress(),
      data1,
      predecessorForFirst,
      salt1,
      MIN_DELAY
    );

    await timelock.schedule(
      await token.getAddress(),
      data2,
      opId1,
      salt2,
      MIN_DELAY
    );

    await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
    await network.provider.send("evm_mine");

    let reverted = false;
    try {
      await timelock.execute(
        await token.getAddress(),
        data2,
        opId1,
        salt2
      );
    } catch (error) {
      reverted = true;
      expect(error.message).to.include("Missing predecessor");
    }
    expect(reverted).to.equal(true);

    await timelock.execute(
      await token.getAddress(),
      data1,
      predecessorForFirst,
      salt1
    );

    await timelock.execute(
      await token.getAddress(),
      data2,
      opId1,
      salt2
    );

    expect(await token.balanceOf(recipient.address)).to.equal(amount1 + amount2);
    expect(await token.totalSupply()).to.equal(amount1 + amount2);
  });

  it("executeBatch executes multiple scheduled operations", async function () {
  const amount1 = ethers.parseUnits("3", 18);
  const amount2 = ethers.parseUnits("4", 18);

  const data1 = token.interface.encodeFunctionData("mintByTimelock", [
    recipient.address,
    amount1,
  ]);

  const data2 = token.interface.encodeFunctionData("mintByTimelock", [
    recipient.address,
    amount2,
  ]);

  const target = await token.getAddress();

  const salt1 = ethers.keccak256(ethers.toUtf8Bytes("batch-1"));
  const salt2 = ethers.keccak256(ethers.toUtf8Bytes("batch-2"));

  await timelock.schedule(target, data1, ethers.ZeroHash, salt1, MIN_DELAY);
  await timelock.schedule(target, data2, ethers.ZeroHash, salt2, MIN_DELAY);

  await network.provider.send("evm_increaseTime", [MIN_DELAY + 1]);
  await network.provider.send("evm_mine");

  await timelock.executeBatch(
    [target, target],
    [data1, data2],
    [ethers.ZeroHash, ethers.ZeroHash],
    [salt1, salt2]
  );

  expect(await token.balanceOf(recipient.address)).to.equal(amount1 + amount2);
});

it("emitSync emits TimelockSynced event", async function () {
  const id = ethers.keccak256(ethers.toUtf8Bytes("sync-id"));

  await expect(
    timelock.emitSync(id)
  ).to.emit(timelock, "TimelockSynced");
});
});