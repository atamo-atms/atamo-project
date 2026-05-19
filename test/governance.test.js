const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenActionRecorder — proposal recorder", function () {
  const MIN_DELAY = 2 * 24 * 60 * 60;
  const GRACE = 60 * 24 * 60 * 60;

  async function deployFixture() {
    const [safe, other, receiver, newImplementation] =
      await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");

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
      newImplementation,
      timelock,
      token,
      gov,
    };
  }

  it("deploys with correct timelock and safe", async function () {
    const { safe, timelock, gov } = await deployFixture();

    expect(await gov.timelock()).to.equal(await timelock.getAddress());
    expect(await gov.safe()).to.equal(safe.address);
  });

  it("rejects zero timelock", async function () {
    const { safe } = await deployFixture();

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Gov.deploy(ethers.ZeroAddress, safe.address)
    ).to.be.revertedWith("Timelock zero");
  });

  it("rejects zero safe", async function () {
    const { timelock } = await deployFixture();

    const Gov = await ethers.getContractFactory("TokenActionRecorder");

    await expect(
      Gov.deploy(await timelock.getAddress(), ethers.ZeroAddress)
    ).to.be.revertedWith("Safe zero");
  });

  it("only Safe can create proposals", async function () {
    const { other, gov, token, receiver, timelock } =
      await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-001"));
    const delay = await timelock.minDelay();

    await expect(
      gov.connect(other).proposeMint(
        await token.getAddress(),
        receiver.address,
        1n,
        ethers.ZeroHash,
        salt,
        delay
      )
    ).to.be.revertedWith("Not Safe");
  });

  it("stores mint proposal and provides timelock args + operationId", async function () {
    const { safe, gov, token, receiver, timelock } =
      await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-002"));
    const delay = await timelock.minDelay();
    const amount = ethers.parseUnits("1", 18);

    await expect(
      gov.connect(safe).proposeMint(
        await token.getAddress(),
        receiver.address,
        amount,
        ethers.ZeroHash,
        salt,
        delay
      )
    ).to.emit(gov, "ProposalCreated");

    const id = await gov.proposalCount();
    const opId = await gov.getOperationId(id);

    const [target, data, predecessor, saltOut, delayOut] =
      await gov.getTimelockArgs(id);

    expect(target).to.equal(await token.getAddress());
    expect(predecessor).to.equal(ethers.ZeroHash);
    expect(saltOut).to.equal(salt);
    expect(delayOut).to.equal(delay);

    const expectedData = new ethers.Interface([
      "function mintByTimelock(address to,uint256 amountBaseUnits)",
    ]).encodeFunctionData("mintByTimelock", [
      receiver.address,
      amount,
    ]);

    expect(data).to.equal(expectedData);

    const recomputed = await timelock.getOperationId(
      target,
      data,
      predecessor,
      saltOut
    );

    expect(recomputed).to.equal(opId);
  });

  it("stores pause proposal", async function () {
    const { safe, gov, token, timelock } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("pause"));
    const delay = await timelock.minDelay();

    await gov.connect(safe).proposePause(
      await token.getAddress(),
      ethers.ZeroHash,
      salt,
      delay
    );

    const proposal = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function pause()",
    ]).encodeFunctionData("pause");

    expect(proposal.proposalType).to.equal(1);
    expect(proposal.target).to.equal(await token.getAddress());
    expect(proposal.data).to.equal(expectedData);
    expect(proposal.created).to.equal(true);
  });

  it("stores unpause proposal", async function () {
    const { safe, gov, token, timelock } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("unpause"));
    const delay = await timelock.minDelay();

    await gov.connect(safe).proposeUnpause(
      await token.getAddress(),
      ethers.ZeroHash,
      salt,
      delay
    );

    const proposal = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function unpause()",
    ]).encodeFunctionData("unpause");

    expect(proposal.proposalType).to.equal(2);
    expect(proposal.data).to.equal(expectedData);
    expect(proposal.created).to.equal(true);
  });

  it("stores requestUpgrade proposal", async function () {
    const { safe, gov, token, timelock } = await deployFixture();

    const salt = ethers.keccak256(
      ethers.toUtf8Bytes("request-upgrade")
    );

    const delay = await timelock.minDelay();
    const commitHash = ethers.keccak256(ethers.toUtf8Bytes("commit"));

    await gov.connect(safe).proposeRequestUpgrade(
      await token.getAddress(),
      commitHash,
      ethers.ZeroHash,
      salt,
      delay
    );

    const proposal = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function requestUpgrade(bytes32 commitHash)",
    ]).encodeFunctionData("requestUpgrade", [commitHash]);

    expect(proposal.proposalType).to.equal(3);
    expect(proposal.data).to.equal(expectedData);
    expect(proposal.created).to.equal(true);
  });

  it("stores approveUpgrade proposal", async function () {
    const {
      safe,
      gov,
      token,
      timelock,
      newImplementation,
    } = await deployFixture();

    const salt = ethers.keccak256(
      ethers.toUtf8Bytes("approve-upgrade")
    );

    const delay = await timelock.minDelay();
    const secret = "secret";
    const nonce = 0;

    await gov.connect(safe).proposeApproveUpgrade(
      await token.getAddress(),
      newImplementation.address,
      secret,
      nonce,
      ethers.ZeroHash,
      salt,
      delay
    );

    const proposal = await gov.proposals(1);

    const expectedData = new ethers.Interface([
      "function approveUpgrade(address newImplementation,string secret,uint256 nonce)",
    ]).encodeFunctionData("approveUpgrade", [
      newImplementation.address,
      secret,
      nonce,
    ]);

    expect(proposal.proposalType).to.equal(4);
    expect(proposal.data).to.equal(expectedData);
    expect(proposal.created).to.equal(true);
  });

  it("rejects delay below timelock.minDelay()", async function () {
    const { safe, gov, token, receiver } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("p-003"));

    await expect(
      gov.connect(safe).proposeMint(
        await token.getAddress(),
        receiver.address,
        1n,
        ethers.ZeroHash,
        salt,
        1
      )
    ).to.be.revertedWith("Delay below timelock minDelay");
  });

  it("rejects zero target", async function () {
    const { safe, gov, timelock } = await deployFixture();

    const salt = ethers.keccak256(ethers.toUtf8Bytes("zero-target"));
    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposePause(
        ethers.ZeroAddress,
        ethers.ZeroHash,
        salt,
        delay
      )
    ).to.be.revertedWith("Target zero");
  });

  it("rejects zero salt", async function () {
    const { safe, gov, token, timelock } = await deployFixture();

    const delay = await timelock.minDelay();

    await expect(
      gov.connect(safe).proposePause(
        await token.getAddress(),
        ethers.ZeroHash,
        ethers.ZeroHash,
        delay
      )
    ).to.be.revertedWith("Salt zero");
  });

  it("reverts helpers for nonexistent proposal", async function () {
    const { gov } = await deployFixture();

    await expect(gov.getOperationId(999)).to.be.revertedWith(
      "No proposal"
    );

    await expect(gov.getTimelockArgs(999)).to.be.revertedWith(
      "No proposal"
    );
  });
});