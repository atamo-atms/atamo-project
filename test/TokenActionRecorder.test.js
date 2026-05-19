const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TokenActionRecorder", function () {
  let owner;
  let safe;
  let attacker;
  let tokenProxy;
  let timelock;
  let governance;

  const MIN_DELAY = 2 * 24 * 60 * 60;
  const GRACE = 60 * 24 * 60 * 60;

  beforeEach(async function () {
    [owner, safe, attacker, tokenProxy] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await Timelock.deploy();
    await timelock.waitForDeployment();

    await timelock.initialize(
      safe.address,
      safe.address,
      MIN_DELAY,
      GRACE
    );

    const Governance = await ethers.getContractFactory("TokenActionRecorder");
    governance = await Governance.deploy(
      await timelock.getAddress(),
      safe.address
    );
    await governance.waitForDeployment();
  });

  it("deploys with correct timelock and safe", async function () {
    expect(await governance.timelock()).to.equal(await timelock.getAddress());
    expect(await governance.safe()).to.equal(safe.address);
  });

  it("rejects zero timelock", async function () {
    const Governance = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Governance.deploy(ethers.ZeroAddress, safe.address)
    ).to.be.revertedWith("Timelock zero");
  });

  it("rejects zero safe", async function () {
    const Governance = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Governance.deploy(await timelock.getAddress(), ethers.ZeroAddress)
    ).to.be.revertedWith("Safe zero");
  });

  it("only Safe can propose mint", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("mint-1"));

    await expect(
      governance.connect(attacker).proposeMint(
        tokenProxy.address,
        owner.address,
        ethers.parseEther("1000"),
        ethers.ZeroHash,
        salt,
        MIN_DELAY
      )
    ).to.be.revertedWith("Not Safe");
  });

  it("Safe can propose mint and stores correct proposal", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("mint-1"));
    const amount = ethers.parseEther("1000");

    await expect(
      governance.connect(safe).proposeMint(
        tokenProxy.address,
        owner.address,
        amount,
        ethers.ZeroHash,
        salt,
        MIN_DELAY
      )
    ).to.emit(governance, "ProposalCreated");

    expect(await governance.proposalCount()).to.equal(1);

    const proposal = await governance.proposals(1);

    expect(proposal.proposalType).to.equal(0);
    expect(proposal.target).to.equal(tokenProxy.address);
    expect(proposal.predecessor).to.equal(ethers.ZeroHash);
    expect(proposal.salt).to.equal(salt);
    expect(proposal.delay).to.equal(MIN_DELAY);
    expect(proposal.created).to.equal(true);

    const expectedData = new ethers.Interface([
      "function mintByTimelock(address to,uint256 amountBaseUnits)"
    ]).encodeFunctionData("mintByTimelock", [owner.address, amount]);

    expect(proposal.data).to.equal(expectedData);
  });

  it("Safe can propose pause", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("pause-1"));

    await governance.connect(safe).proposePause(
      tokenProxy.address,
      ethers.ZeroHash,
      salt,
      MIN_DELAY
    );

    const proposal = await governance.proposals(1);

    const expectedData = new ethers.Interface([
      "function pause()"
    ]).encodeFunctionData("pause");

    expect(proposal.proposalType).to.equal(1);
    expect(proposal.data).to.equal(expectedData);
  });

  it("Safe can propose unpause", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("unpause-1"));

    await governance.connect(safe).proposeUnpause(
      tokenProxy.address,
      ethers.ZeroHash,
      salt,
      MIN_DELAY
    );

    const proposal = await governance.proposals(1);

    const expectedData = new ethers.Interface([
      "function unpause()"
    ]).encodeFunctionData("unpause");

    expect(proposal.proposalType).to.equal(2);
    expect(proposal.data).to.equal(expectedData);
  });

  it("Safe can propose request upgrade", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("request-upgrade-1"));
    const commitHash = ethers.keccak256(ethers.toUtf8Bytes("commit"));

    await governance.connect(safe).proposeRequestUpgrade(
      tokenProxy.address,
      commitHash,
      ethers.ZeroHash,
      salt,
      MIN_DELAY
    );

    const proposal = await governance.proposals(1);

    const expectedData = new ethers.Interface([
      "function requestUpgrade(bytes32 commitHash)"
    ]).encodeFunctionData("requestUpgrade", [commitHash]);

    expect(proposal.proposalType).to.equal(3);
    expect(proposal.data).to.equal(expectedData);
  });

  it("Safe can propose approve upgrade", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("approve-upgrade-1"));
    const newImplementation = owner.address;
    const secret = "secret";
    const nonce = 0;

    await governance.connect(safe).proposeApproveUpgrade(
      tokenProxy.address,
      newImplementation,
      secret,
      nonce,
      ethers.ZeroHash,
      salt,
      MIN_DELAY
    );

    const proposal = await governance.proposals(1);

    const expectedData = new ethers.Interface([
      "function approveUpgrade(address newImplementation,string secret,uint256 nonce)"
    ]).encodeFunctionData("approveUpgrade", [
      newImplementation,
      secret,
      nonce
    ]);

    expect(proposal.proposalType).to.equal(4);
    expect(proposal.data).to.equal(expectedData);
  });

  it("rejects target zero", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("bad-target"));

    await expect(
      governance.connect(safe).proposePause(
        ethers.ZeroAddress,
        ethers.ZeroHash,
        salt,
        MIN_DELAY
      )
    ).to.be.revertedWith("Target zero");
  });

  it("rejects zero salt", async function () {
    await expect(
      governance.connect(safe).proposePause(
        tokenProxy.address,
        ethers.ZeroHash,
        ethers.ZeroHash,
        MIN_DELAY
      )
    ).to.be.revertedWith("Salt zero");
  });

  it("rejects delay below timelock minDelay", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("short-delay"));

    await expect(
      governance.connect(safe).proposePause(
        tokenProxy.address,
        ethers.ZeroHash,
        salt,
        MIN_DELAY - 1
      )
    ).to.be.revertedWith("Delay below timelock minDelay");
  });

  it("returns correct timelock args", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("args"));
    const predecessor = ethers.keccak256(ethers.toUtf8Bytes("predecessor"));

    await governance.connect(safe).proposePause(
      tokenProxy.address,
      predecessor,
      salt,
      MIN_DELAY
    );

    const args = await governance.getTimelockArgs(1);

    expect(args.target).to.equal(tokenProxy.address);
    expect(args.predecessor).to.equal(predecessor);
    expect(args.salt).to.equal(salt);
    expect(args.delay).to.equal(MIN_DELAY);
  });

  it("returns correct operation id", async function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes("operation-id"));

    await governance.connect(safe).proposePause(
      tokenProxy.address,
      ethers.ZeroHash,
      salt,
      MIN_DELAY
    );

    const args = await governance.getTimelockArgs(1);

    const expectedOperationId = await timelock.getOperationId(
      args.target,
      args.data,
      args.predecessor,
      args.salt
    );

    expect(await governance.getOperationId(1)).to.equal(expectedOperationId);
  });

  it("reverts getOperationId for missing proposal", async function () {
    await expect(
      governance.getOperationId(999)
    ).to.be.revertedWith("No proposal");
  });

  it("reverts getTimelockArgs for missing proposal", async function () {
    await expect(
      governance.getTimelockArgs(999)
    ).to.be.revertedWith("No proposal");
  });
});