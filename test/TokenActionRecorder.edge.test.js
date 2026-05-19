const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenActionRecorder edge coverage", function () {
  let safe, other, receiver;
  let timelock, token, gov;

  const DAY = 24 * 60 * 60;
  const MIN_DELAY = 2 * DAY;
  const GRACE = 60 * DAY;

  beforeEach(async function () {
    [safe, other, receiver] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");

    timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, ethers.ZeroAddress, MIN_DELAY, GRACE],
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

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    gov = await Gov.deploy(
      await timelock.getAddress(),
      safe.address
    );

    await gov.waitForDeployment();
  });

  it("allows zero receiver at governance layer", async function () {
    const salt = ethers.keccak256(
      ethers.toUtf8Bytes("zero-receiver")
    );

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposeMint(
        await token.getAddress(),
        ethers.ZeroAddress,
        1n,
        ethers.ZeroHash,
        salt,
        delay
      )
    ).to.not.be.reverted;
  });

  it("allows zero amount at governance layer", async function () {
    const salt = ethers.keccak256(
      ethers.toUtf8Bytes("zero-amount")
    );

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposeMint(
        await token.getAddress(),
        receiver.address,
        0n,
        ethers.ZeroHash,
        salt,
        delay
      )
    ).to.not.be.reverted;
  });

  it("duplicate proposals produce identical operationId", async function () {
    const salt = ethers.keccak256(
      ethers.toUtf8Bytes("dup-test")
    );

    const delay = await timelock.minDelay();

    await gov.connect(safe).proposeMint(
      await token.getAddress(),
      receiver.address,
      1n,
      ethers.ZeroHash,
      salt,
      delay
    );

    await gov.connect(safe).proposeMint(
      await token.getAddress(),
      receiver.address,
      1n,
      ethers.ZeroHash,
      salt,
      delay
    );

    const id1 = await gov.getOperationId(1);
    const id2 = await gov.getOperationId(2);

    expect(id1).to.equal(id2);
  });
});