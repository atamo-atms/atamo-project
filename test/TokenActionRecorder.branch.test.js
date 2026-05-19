const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenActionRecorder branch coverage", function () {
  const DAY = 24 * 60 * 60;
  const MIN_DELAY = 2 * DAY;
  const GRACE = 60 * DAY;

  async function deployFixture() {
    const [safe, other, receiver, tokenProxy, newImplementation] =
      await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");

    const timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, ethers.ZeroAddress, MIN_DELAY, GRACE],
      { kind: "uups", initializer: "initialize" }
    );

    await timelock.waitForDeployment();

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    const gov = await Gov.deploy(
      await timelock.getAddress(),
      safe.address
    );

    await gov.waitForDeployment();

    return {
      safe,
      other,
      receiver,
      tokenProxy,
      newImplementation,
      timelock,
      gov,
    };
  }

  it("covers proposeMint branch", async function () {
    const { safe, receiver, tokenProxy, timelock, gov } =
      await deployFixture();

    const salt = ethers.id("mint-branch");
    const delay = await timelock.minDelay();
    const amount = ethers.parseEther("123");

    await gov.connect(safe).proposeMint(
      tokenProxy.address,
      receiver.address,
      amount,
      ethers.ZeroHash,
      salt,
      delay
    );

    const p = await gov.proposals(1);

    expect(p.proposalType).to.equal(0);
    expect(p.target).to.equal(tokenProxy.address);
    expect(p.salt).to.equal(salt);
    expect(p.delay).to.equal(delay);
    expect(p.created).to.equal(true);

    const expectedData = new ethers.Interface([
      "function mintByTimelock(address,uint256)",
    ]).encodeFunctionData("mintByTimelock", [
      receiver.address,
      amount,
    ]);

    expect(p.data).to.equal(expectedData);
  });

  it("covers proposePause branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const salt = ethers.id("pause-branch");
    const delay = await timelock.minDelay();

    await gov.connect(safe).proposePause(
      tokenProxy.address,
      ethers.ZeroHash,
      salt,
      delay
    );

    const p = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function pause()",
    ]).encodeFunctionData("pause");

    expect(p.proposalType).to.equal(1);
    expect(p.data).to.equal(expectedData);
  });

  it("covers proposeUnpause branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const salt = ethers.id("unpause-branch");
    const delay = await timelock.minDelay();

    await gov.connect(safe).proposeUnpause(
      tokenProxy.address,
      ethers.ZeroHash,
      salt,
      delay
    );

    const p = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function unpause()",
    ]).encodeFunctionData("unpause");

    expect(p.proposalType).to.equal(2);
    expect(p.data).to.equal(expectedData);
  });

  it("covers proposeRequestUpgrade branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const salt = ethers.id("request-upgrade-branch");
    const delay = await timelock.minDelay();
    const commitHash = ethers.id("commit-hash");

    await gov.connect(safe).proposeRequestUpgrade(
      tokenProxy.address,
      commitHash,
      ethers.ZeroHash,
      salt,
      delay
    );

    const p = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function requestUpgrade(bytes32)",
    ]).encodeFunctionData("requestUpgrade", [commitHash]);

    expect(p.proposalType).to.equal(3);
    expect(p.data).to.equal(expectedData);
  });

  it("covers proposeApproveUpgrade branch", async function () {
    const {
      safe,
      tokenProxy,
      newImplementation,
      timelock,
      gov,
    } = await deployFixture();

    const salt = ethers.id("approve-upgrade-branch");
    const delay = await timelock.minDelay();
    const secret = "upgrade-secret";
    const nonce = 7;

    await gov.connect(safe).proposeApproveUpgrade(
      tokenProxy.address,
      newImplementation.address,
      secret,
      nonce,
      ethers.ZeroHash,
      salt,
      delay
    );

    const p = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function approveUpgrade(address,string,uint256)",
    ]).encodeFunctionData("approveUpgrade", [
      newImplementation.address,
      secret,
      nonce,
    ]);

    expect(p.proposalType).to.equal(4);
    expect(p.data).to.equal(expectedData);
  });

  it("covers predecessor branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const salt = ethers.id("with-predecessor");
    const predecessor = ethers.id("previous-operation");
    const delay = await timelock.minDelay();

    await gov.connect(safe).proposePause(
      tokenProxy.address,
      predecessor,
      salt,
      delay
    );

    const args = await gov.getTimelockArgs(1);

    expect(args.predecessor).to.equal(predecessor);

    const opId = await gov.getOperationId(1);

    const recomputed = await timelock.getOperationId(
      args.target,
      args.data,
      args.predecessor,
      args.salt
    );

    expect(opId).to.equal(recomputed);
  });

  it("increments proposalCount across different proposal branches", async function () {
    const { safe, receiver, tokenProxy, timelock, gov } =
      await deployFixture();

    const delay = await timelock.minDelay();

    await gov.connect(safe).proposeMint(
      tokenProxy.address,
      receiver.address,
      1n,
      ethers.ZeroHash,
      ethers.id("salt-1"),
      delay
    );

    await gov.connect(safe).proposePause(
      tokenProxy.address,
      ethers.ZeroHash,
      ethers.id("salt-2"),
      delay
    );

    await gov.connect(safe).proposeUnpause(
      tokenProxy.address,
      ethers.ZeroHash,
      ethers.id("salt-3"),
      delay
    );

    expect(await gov.proposalCount()).to.equal(3);

    expect((await gov.proposals(1)).proposalType).to.equal(0);
    expect((await gov.proposals(2)).proposalType).to.equal(1);
    expect((await gov.proposals(3)).proposalType).to.equal(2);
  });

  it("covers onlySafe revert branch for every proposal function", async function () {
    const {
      other,
      receiver,
      tokenProxy,
      newImplementation,
      timelock,
      gov,
    } = await deployFixture();

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(other).proposeMint(
        tokenProxy.address,
        receiver.address,
        1n,
        ethers.ZeroHash,
        ethers.id("bad-mint"),
        delay
      )
    ).to.be.revertedWith("Not Safe");

    await expect(
      gov.connect(other).proposePause(
        tokenProxy.address,
        ethers.ZeroHash,
        ethers.id("bad-pause"),
        delay
      )
    ).to.be.revertedWith("Not Safe");

    await expect(
      gov.connect(other).proposeUnpause(
        tokenProxy.address,
        ethers.ZeroHash,
        ethers.id("bad-unpause"),
        delay
      )
    ).to.be.revertedWith("Not Safe");

    await expect(
      gov.connect(other).proposeRequestUpgrade(
        tokenProxy.address,
        ethers.id("commit"),
        ethers.ZeroHash,
        ethers.id("bad-request-upgrade"),
        delay
      )
    ).to.be.revertedWith("Not Safe");

    await expect(
      gov.connect(other).proposeApproveUpgrade(
        tokenProxy.address,
        newImplementation.address,
        "secret",
        0,
        ethers.ZeroHash,
        ethers.id("bad-approve-upgrade"),
        delay
      )
    ).to.be.revertedWith("Not Safe");
  });

  it("covers target zero revert branch", async function () {
    const { safe, timelock, gov } = await deployFixture();

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposePause(
        ethers.ZeroAddress,
        ethers.ZeroHash,
        ethers.id("zero-target"),
        delay
      )
    ).to.be.revertedWith("Target zero");
  });

  it("covers salt zero revert branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposePause(
        tokenProxy.address,
        ethers.ZeroHash,
        ethers.ZeroHash,
        delay
      )
    ).to.be.revertedWith("Salt zero");
  });

  it("covers delay below timelock minDelay revert branch", async function () {
    const { safe, tokenProxy, timelock, gov } = await deployFixture();

    const minDelay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposePause(
        tokenProxy.address,
        ethers.ZeroHash,
        ethers.id("too-short-delay"),
        minDelay - 1n
      )
    ).to.be.revertedWith("Delay below timelock minDelay");
  });

  it("covers helper revert branches for nonexistent proposal", async function () {
    const { gov } = await deployFixture();

    await expect(gov.getOperationId(999)).to.be.revertedWith(
      "No proposal"
    );

    await expect(gov.getTimelockArgs(999)).to.be.revertedWith(
      "No proposal"
    );
  });

  it("constructor rejects zero timelock", async function () {
    const { safe } = await deployFixture();

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Gov.deploy(ethers.ZeroAddress, safe.address)
    ).to.be.revertedWith("Timelock zero");
  });

  it("constructor rejects zero safe", async function () {
    const { timelock } = await deployFixture();

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Gov.deploy(await timelock.getAddress(), ethers.ZeroAddress)
    ).to.be.revertedWith("Safe zero");
  });
});