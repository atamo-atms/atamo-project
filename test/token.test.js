const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("SecureToken (ATAMO) — core invariants", function () {
  async function deployFixture() {
    const [safe, other, treasury] = await ethers.getSigners();

    // Deploy Timelock as UUPS proxy owned by "safe" (simulated Safe)
    const Timelock = await ethers.getContractFactory("Timelock");
    const MIN_DELAY = 2 * 24 * 60 * 60;
    const GRACE = 60 * 24 * 60 * 60;

    const timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, ethers.ZeroAddress, MIN_DELAY, GRACE],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    // Deploy Token as UUPS proxy owned by timelock
    const SecureToken = await ethers.getContractFactory("SecureToken");
    const token = await upgrades.deployProxy(
      SecureToken,
      [await timelock.getAddress()],
      { kind: "uups", initializer: "initialize" }
    );
    await token.waitForDeployment();

    return { safe, other, treasury, timelock, token, MIN_DELAY, GRACE };
  }

  it("sets name/symbol/decimals and ownership chain", async function () {
    const { timelock, token, safe } = await deployFixture();

    expect(await token.name()).to.equal("ATAMO");
    expect(await token.symbol()).to.equal("ATMS");
    expect(await token.decimals()).to.equal(18);

    // Token owner is timelock proxy
    expect(await token.owner()).to.equal(await timelock.getAddress());
    expect(await token.timelock()).to.equal(await timelock.getAddress());

    // Timelock owner is Safe (simulated)
    expect(await timelock.owner()).to.equal(safe.address);
  });

  it("only timelock can pause/unpause", async function () {
    const { token, other, timelock, safe } = await deployFixture();

    await expect(token.connect(other).pause()).to.be.revertedWith("Not timelock");
    await expect(token.connect(other).unpause()).to.be.revertedWith("Not timelock");

    // Pause via timelock.execute (owner-only). We simulate Safe calling timelock.
    const target = await token.getAddress();
    const dataPause = token.interface.encodeFunctionData("pause", []);
    const salt = ethers.keccak256(ethers.toUtf8Bytes("pause-001"));

    await timelock.connect(safe).schedule(
      target, dataPause, ethers.ZeroHash, salt, await timelock.minDelay()
    );

    await ethers.provider.send("evm_increaseTime", [Number(await timelock.minDelay())]);
    await ethers.provider.send("evm_mine");

    await timelock.connect(safe).execute(target, dataPause, ethers.ZeroHash, salt);
    expect(await token.paused()).to.equal(true);

    // Unpause
    const dataUnpause = token.interface.encodeFunctionData("unpause", []);
    const salt2 = ethers.keccak256(ethers.toUtf8Bytes("unpause-001"));

    await timelock.connect(safe).schedule(
      target, dataUnpause, ethers.ZeroHash, salt2, await timelock.minDelay()
    );

    await ethers.provider.send("evm_increaseTime", [Number(await timelock.minDelay())]);
    await ethers.provider.send("evm_mine");

    await timelock.connect(safe).execute(target, dataUnpause, ethers.ZeroHash, salt2);
    expect(await token.paused()).to.equal(false);
  });

  it("mintByTimelock is timelock-only and enforces MAX_SUPPLY cap", async function () {
    const { token, other, timelock, safe, treasury } = await deployFixture();

    const one = ethers.parseUnits("1", 18);
    await expect(token.connect(other).mintByTimelock(treasury.address, one))
      .to.be.revertedWith("Not timelock");

    const target = await token.getAddress();
    const salt = ethers.keccak256(ethers.toUtf8Bytes("mint-001"));
    const dataMint = token.interface.encodeFunctionData("mintByTimelock", [treasury.address, one]);

    await timelock.connect(safe).schedule(target, dataMint, ethers.ZeroHash, salt, await timelock.minDelay());
    await ethers.provider.send("evm_increaseTime", [Number(await timelock.minDelay())]);
    await ethers.provider.send("evm_mine");
    await timelock.connect(safe).execute(target, dataMint, ethers.ZeroHash, salt);

    expect(await token.balanceOf(treasury.address)).to.equal(one);

    // Attempt to mint more than cap (MAX_SUPPLY = 200_000_000 human units)
    const capBaseUnits = (await token.MAX_SUPPLY()) * (10n ** 18n);
    const tooMuch = capBaseUnits; // since 1 already minted, minting capBaseUnits again exceeds
    const salt2 = ethers.keccak256(ethers.toUtf8Bytes("mint-overcap-001"));
    const dataOver = token.interface.encodeFunctionData("mintByTimelock", [treasury.address, tooMuch]);

    await timelock.connect(safe).schedule(target, dataOver, ethers.ZeroHash, salt2, await timelock.minDelay());
    await ethers.provider.send("evm_increaseTime", [Number(await timelock.minDelay())]);
    await ethers.provider.send("evm_mine");

    await expect(
      timelock.connect(safe).execute(target, dataOver, ethers.ZeroHash, salt2)
    ).to.be.revertedWith("Call failed"); // token reverts internally -> timelock bubbles as Call failed
  });
});
