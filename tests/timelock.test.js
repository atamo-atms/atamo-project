const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Timelock — schedule/execute/cancel/reschedule", function () {
  async function deployFixture() {
    const [safe, other] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    const MIN_DELAY = 2 * 24 * 60 * 60;
    const GRACE = 14 * 24 * 60 * 60;

    const timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, ethers.ZeroAddress, MIN_DELAY, GRACE],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    return { safe, other, timelock, MIN_DELAY, GRACE };
  }

  it("only owner can schedule/execute", async function () {
    const { safe, other, timelock } = await deployFixture();

    const Dummy = await ethers.getContractFactory("DummyTarget");
    const dummy = await Dummy.deploy();
    await dummy.waitForDeployment();

    const target = await dummy.getAddress();
    const data = dummy.interface.encodeFunctionData("ping", []);
    const salt = ethers.keccak256(ethers.toUtf8Bytes("op-001"));

    await expect(
      timelock.connect(other).schedule(target, data, ethers.ZeroHash, salt, await timelock.minDelay())
    ).to.be.revertedWith("Not owner");

    await timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt, await timelock.minDelay());
    await expect(
      timelock.connect(other).execute(target, data, ethers.ZeroHash, salt)
    ).to.be.revertedWith("Not owner");
  });

  it("enforces minDelay and grace window", async function () {
    const { safe, timelock, MIN_DELAY, GRACE } = await deployFixture();

    const Dummy = await ethers.getContractFactory("DummyTarget");
    const dummy = await Dummy.deploy();
    await dummy.waitForDeployment();

    const target = await dummy.getAddress();
    const data = dummy.interface.encodeFunctionData("ping", []);
    const salt = ethers.keccak256(ethers.toUtf8Bytes("op-002"));

    await expect(
      timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt, MIN_DELAY - 1)
    ).to.be.revertedWith("Delay too short");

    await timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt, MIN_DELAY);

    await expect(
      timelock.connect(safe).execute(target, data, ethers.ZeroHash, salt)
    ).to.be.revertedWith("Too early");

    await ethers.provider.send("evm_increaseTime", [MIN_DELAY]);
    await ethers.provider.send("evm_mine");

    const id = await timelock.getOperationId(target, data, ethers.ZeroHash, salt);
    expect(await timelock.isReady(id)).to.equal(true);

    await timelock.connect(safe).execute(target, data, ethers.ZeroHash, salt);
    expect(await dummy.count()).to.equal(1);

    const salt2 = ethers.keccak256(ethers.toUtf8Bytes("op-003"));
    await timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt2, MIN_DELAY);

    await ethers.provider.send("evm_increaseTime", [MIN_DELAY + GRACE + 1]);
    await ethers.provider.send("evm_mine");

    await expect(
      timelock.connect(safe).execute(target, data, ethers.ZeroHash, salt2)
    ).to.be.revertedWith("Grace expired");
  });

  it("can cancel an operation (owner, guardian disabled)", async function () {
    const { safe, timelock } = await deployFixture();

    const Dummy = await ethers.getContractFactory("DummyTarget");
    const dummy = await Dummy.deploy();
    await dummy.waitForDeployment();

    const target = await dummy.getAddress();
    const data = dummy.interface.encodeFunctionData("ping", []);
    const salt = ethers.keccak256(ethers.toUtf8Bytes("op-cancel-001"));
    const delay = await timelock.minDelay();

    await timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt, delay);

    const id = await timelock.getOperationId(target, data, ethers.ZeroHash, salt);
    await timelock.connect(safe).cancel(id);

    await ethers.provider.send("evm_increaseTime", [Number(delay)]);
    await ethers.provider.send("evm_mine");

    await expect(
      timelock.connect(safe).execute(target, data, ethers.ZeroHash, salt)
    ).to.be.revertedWith("Cancelled");
  });

  it("reschedule can only push ETA later", async function () {
    const { safe, timelock } = await deployFixture();

    const Dummy = await ethers.getContractFactory("DummyTarget");
    const dummy = await Dummy.deploy();
    await dummy.waitForDeployment();

    const target = await dummy.getAddress();
    const data = dummy.interface.encodeFunctionData("ping", []);
    const salt = ethers.keccak256(ethers.toUtf8Bytes("op-resched-001"));
    const delay = await timelock.minDelay();

    await timelock.connect(safe).schedule(target, data, ethers.ZeroHash, salt, delay);
    const id = await timelock.getOperationId(target, data, ethers.ZeroHash, salt);

    await expect(timelock.connect(safe).reschedule(id, delay)).to.be.revertedWith("Can only delay");
    await timelock.connect(safe).reschedule(id, delay + 3600n); // +1 hour
  });
});
