const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("SecureTokenGovernance — proposal recorder", function () {
  async function deployFixture() {
    const [safe, other, receiver] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    const MIN_DELAY = 2 * 24 * 60 * 60;
    const GRACE = 14 * 24 * 60 * 60;

    const timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, ethers.ZeroAddress, MIN_DELAY, GRACE],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    const SecureToken = await ethers.getContractFactory("SecureToken");
    const token = await upgrades.deployProxy(
      SecureToken,
      [await timelock.getAddress()],
      { kind: "uups", initializer: "initialize" }
    );
    await token.waitForDeployment();

    const Gov = await ethers.getContractFactory("SecureTokenGovernance");
    const gov = await Gov.deploy(await timelock.getAddress(), safe.address);
    await gov.waitForDeployment();

    return { safe, other, receiver, timelock, token, gov };
  }

  it("only Safe can create proposals", async function () {
    const { other, gov, token, receiver, timelock } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-001"));
    const delay = await timelock.minDelay();

    await expect(
      gov.connect(other).proposeMint(await token.getAddress(), receiver.address, 1n, ethers.ZeroHash, salt, delay)
    ).to.be.revertedWith("Not Safe");
  });

  it("stores proposal and provides timelock args + operationId", async function () {
    const { safe, gov, token, receiver, timelock } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-002"));
    const delay = await timelock.minDelay();

    await (await gov.connect(safe).proposeMint(
      await token.getAddress(),
      receiver.address,
      ethers.parseUnits("1", 18),
      ethers.ZeroHash,
      salt,
      delay
    )).wait();

    const id = await gov.proposalCount();
    const opId = await gov.getOperationId(id);

    const [target, data, predecessor, saltOut, delayOut] = await gov.getTimelockArgs(id);

    expect(target).to.equal(await token.getAddress());
    expect(predecessor).to.equal(ethers.ZeroHash);
    expect(saltOut).to.equal(salt);
    expect(delayOut).to.equal(delay);

    const recomputed = await timelock.getOperationId(target, data, predecessor, saltOut);
    expect(recomputed).to.equal(opId);
  });

  it("rejects delay below timelock.minDelay()", async function () {
    const { safe, gov, token, receiver } = await deployFixture();
    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-003"));

    await expect(
      gov.connect(safe).proposeMint(await token.getAddress(), receiver.address, 1n, ethers.ZeroHash, salt, 1)
    ).to.be.revertedWith("Delay below timelock minDelay");
  });
});
