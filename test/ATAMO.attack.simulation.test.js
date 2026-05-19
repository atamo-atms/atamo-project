const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("ATAMO real attack simulations", function () {
  let safe, attacker, attacker2, receiver;
  let timelock, token, gov, vault, controller, stakeToken;

  const DAY = 24 * 60 * 60;
  const MIN_DELAY = 2 * DAY;
  const GRACE = 60 * DAY;
  const parse = ethers.parseEther;

  const MIN_STAKE = parse("100000");
  const COOLDOWN = 7 * DAY;
  const SUPPORT_THRESHOLD = parse("100000");
  const PROPOSAL_COOLDOWN = 1 * DAY;

  async function increaseTime(seconds) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine");
  }

  async function deployFixture() {
    [safe, attacker, attacker2, receiver, controller] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await upgrades.deployProxy(
      Timelock,
      [safe.address, controller.address, MIN_DELAY, GRACE],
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
    gov = await Gov.deploy(await timelock.getAddress(), safe.address);
    await gov.waitForDeployment();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    stakeToken = await MockERC20.deploy("ATAMO", "ATMS");
    await stakeToken.waitForDeployment();

    const Vault = await ethers.getContractFactory("ATMSParticipationVault");
    vault = await Vault.deploy(
      await stakeToken.getAddress(),
      controller.address,
      MIN_STAKE,
      COOLDOWN,
      SUPPORT_THRESHOLD,
      PROPOSAL_COOLDOWN
    );
    await vault.waitForDeployment();

    for (const u of [attacker, attacker2, receiver, safe, controller]) {
      await stakeToken.mint(u.address, parse("1000000000"));
      await stakeToken.connect(u).approve(await vault.getAddress(), parse("1000000000"));
    }
  }

  beforeEach(async function () {
    await deployFixture();
  });

  async function createProposal(user, label, options = {}) {
    const uri = options.uri || `ipfs://${label}`;
    const metadataHash =
      options.metadataHash ||
      ethers.keccak256(ethers.toUtf8Bytes(`${label}-metadata`));

    const category = options.category ?? 1;
    const title = options.title || `Proposal ${label}`;
    const supportWindow = options.supportWindow || 7 * DAY;
    const customThreshold = options.customThreshold || 0;
    const nonce = options.nonce || Date.now();

    const tx = await vault.connect(user).createProposal(
      category,
      metadataHash,
      uri,
      title,
      supportWindow,
      customThreshold,
      nonce
    );

    const receipt = await tx.wait();

    const event = receipt.logs
      .map((log) => {
        try {
          return vault.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((parsed) => parsed && parsed.name === "GovernanceProposalCreated");

    if (!event) {
      throw new Error("GovernanceProposalCreated event not found");
    }

    return {
      proposalId: event.args.id,
      proposalHash: event.args.proposalHash,
      metadataHash,
      uri,
    };
  }

  describe("griefing via minimal stake churn", function () {
    it("attacker cannot bypass minimum active stake using partial withdrawal churn", async function () {
      await vault.connect(attacker).stake(parse("150000"));

      await expect(
        vault.connect(attacker).requestUnstakeFromLots([0], [parse("60000")])
      ).to.be.reverted;

      await vault.connect(attacker).requestUnstakeFromLots([0], [parse("50000")]);
      expect(await vault.activeStake(attacker.address)).to.equal(MIN_STAKE);

      await expect(
        vault.connect(attacker).requestUnstakeFromLots([0], [parse("1")])
      ).to.be.reverted;

      await vault.connect(attacker).requestUnstakeFromLots([0], [MIN_STAKE]);
      expect(await vault.activeStake(attacker.address)).to.equal(0);
    });

    it("attacker cannot exceed active lot cap by repeated deposits", async function () {
      for (let i = 0; i < 5; i++) {
        await vault.connect(attacker).stake(parse("100000"));
      }

      expect(await vault.activeLotCount(attacker.address)).to.equal(5);

      await expect(vault.connect(attacker).stake(parse("100000"))).to.be.reverted;
    });

    it("attacker cannot create proposals before mature stake", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);

      await expect(
        vault.connect(attacker).createProposal(
          1,
          ethers.id("early-proposal-metadata"),
          "ipfs://early-proposal",
          "Early proposal",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;

      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      await expect(
        vault.connect(attacker).createProposal(
          1,
          ethers.id("mature-proposal-metadata"),
          "ipfs://mature-proposal",
          "Mature proposal",
          7 * DAY,
          0,
          2
        )
      ).to.not.be.reverted;
    });

    it("attacker cannot support before maturity", async function () {
      await vault.connect(receiver).stake(MIN_STAKE);
      await increaseTime(30 * DAY);
      await vault.connect(receiver).checkpoint(receiver.address);

      const { proposalId } = await createProposal(receiver, "early-support-attack", {
        nonce: 1001,
        supportWindow: 90 * DAY,
      });

      await vault.connect(attacker).stake(MIN_STAKE);

      await expect(
        vault.connect(attacker).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;

      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      await expect(
        vault.connect(attacker).submitOrRefreshProposalSupport(proposalId)
      ).to.not.be.reverted;
    });
  });

  describe("metadata poisoning attempts", function () {
    it("attacker cannot create a proposal with unsupported metadata URI", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);
      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      await expect(
        vault.connect(attacker).createProposal(
          1,
          ethers.id("bad-uri-metadata"),
          "https://example.com/mutable-proposal.json",
          "Bad URI proposal",
          7 * DAY,
          0,
          11
        )
      ).to.be.reverted;
    });

    it("proposal hash binds metadata hash and URI", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);
      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      const metadataHash = ethers.id("same-metadata");

      const real = await createProposal(attacker, "real-proposal", {
        uri: "ipfs://real-proposal",
        metadataHash,
        nonce: 21,
      });

      await increaseTime(PROPOSAL_COOLDOWN + 1);

      const fake = await createProposal(attacker, "fake-proposal", {
        uri: "ipfs://fake-proposal",
        metadataHash,
        nonce: 22,
      });

      expect(real.proposalHash).to.not.equal(fake.proposalHash);
    });
  });

  describe("governance spam scenarios", function () {
    it("non-Safe cannot spam TokenActionRecorder proposals", async function () {
      const delay = await timelock.minDelay();

      for (let i = 0; i < 10; i++) {
        await expect(
          gov.connect(attacker).proposeMint(
            await token.getAddress(),
            receiver.address,
            BigInt(i + 1),
            ethers.ZeroHash,
            ethers.keccak256(ethers.toUtf8Bytes(`attacker-spam-${i}`)),
            delay
          )
        ).to.be.revertedWith("Not Safe");
      }

      expect(await gov.proposalCount()).to.equal(0);
    });

    it("duplicate TokenActionRecorder proposals do not create different timelock operations", async function () {
      const delay = await timelock.minDelay();
      const salt = ethers.keccak256(ethers.toUtf8Bytes("duplicate-spam"));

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

      expect(await gov.proposalCount()).to.equal(2);
      expect(await gov.getOperationId(1)).to.equal(await gov.getOperationId(2));
    });

    it("vault proposal creation cooldown limits spam", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);
      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      await createProposal(attacker, "spam-1", { nonce: 51 });

      await expect(
        vault.connect(attacker).createProposal(
          1,
          ethers.id("spam-2-metadata"),
          "ipfs://spam-2",
          "Spam 2",
          7 * DAY,
          0,
          52
        )
      ).to.be.reverted;

      await increaseTime(PROPOSAL_COOLDOWN + 1);

      await expect(
        vault.connect(attacker).createProposal(
          1,
          ethers.id("spam-3-metadata"),
          "ipfs://spam-3",
          "Spam 3",
          7 * DAY,
          0,
          53
        )
      ).to.not.be.reverted;
    });
  });

  describe("proposal support abuse scenarios", function () {
    it("single supporter cannot inflate supporter count by refreshing", async function () {
      await vault.connect(attacker).stake(parse("200000"));
      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      const { proposalId } = await createProposal(attacker, "refresh-inflation", {
        nonce: 61,
      });

      await vault.connect(attacker).submitOrRefreshProposalSupport(proposalId);
      await vault.connect(attacker).submitOrRefreshProposalSupport(proposalId);
      await vault.connect(attacker).submitOrRefreshProposalSupport(proposalId);

      const summary = await vault.getProposalSummary(proposalId);
      expect(summary.supporterCount).to.equal(1);
    });

    it("support cannot be added after proposal is cancelled", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);
      await vault.connect(attacker2).stake(MIN_STAKE);

      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);
      await vault.connect(attacker2).checkpoint(attacker2.address);

      const { proposalId } = await createProposal(attacker, "cancelled-support", {
        nonce: 71,
      });

      await vault.connect(controller).cancelProposal(proposalId);

      await expect(
        vault.connect(attacker2).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });

    it("controller can link execution only after enough support/finalization", async function () {
      await vault.connect(attacker).stake(MIN_STAKE);
      await increaseTime(30 * DAY);
      await vault.connect(attacker).checkpoint(attacker.address);

      const { proposalId } = await createProposal(attacker, "execution-link", {
        nonce: 81,
      });

      const fakeOpId = ethers.id("fake-timelock-op");

      await expect(
        vault.connect(controller).linkProposalExecution(proposalId, 1, fakeOpId)
      ).to.be.reverted;

      await vault.connect(attacker).submitOrRefreshProposalSupport(proposalId);
      await vault.finalizeProposal(proposalId);

      await expect(
        vault.connect(controller).linkProposalExecution(proposalId, 1, fakeOpId)
      ).to.not.be.reverted;
    });
  });

  describe("timelock queue flooding", function () {
    it("only owner can queue operations, so attacker cannot flood timelock directly", async function () {
      const DummyTarget = await ethers.getContractFactory("DummyTarget");
      const dummy = await DummyTarget.deploy();
      await dummy.waitForDeployment();

      const target = await dummy.getAddress();
      const data = dummy.interface.encodeFunctionData("ping", []);
      const delay = await timelock.minDelay();

      for (let i = 0; i < 10; i++) {
        await expect(
          timelock.connect(attacker).schedule(
            target,
            data,
            ethers.ZeroHash,
            ethers.keccak256(ethers.toUtf8Bytes(`flood-${i}`)),
            delay
          )
        ).to.be.reverted;
      }
    });

    it("large owner queue remains independently executable by operation hash", async function () {
      const DummyTarget = await ethers.getContractFactory("DummyTarget");
      const dummy = await DummyTarget.deploy();
      await dummy.waitForDeployment();

      const target = await dummy.getAddress();
      const data = dummy.interface.encodeFunctionData("ping", []);
      const delay = await timelock.minDelay();

      const salts = [];

      for (let i = 0; i < 20; i++) {
        const salt = ethers.keccak256(ethers.toUtf8Bytes(`owner-queue-${i}`));
        salts.push(salt);

        await timelock.connect(safe).schedule(
          target,
          data,
          ethers.ZeroHash,
          salt,
          delay
        );
      }

      await increaseTime(Number(delay) + 1);

      for (let i = 0; i < salts.length; i++) {
        await expect(
          timelock.connect(safe).execute(target, data, ethers.ZeroHash, salts[i])
        ).to.not.be.reverted;
      }

      expect(await dummy.pinged()).to.equal(true);
    });

    it("cancelled queue entries cannot be resurrected by execute", async function () {
      const DummyTarget = await ethers.getContractFactory("DummyTarget");
      const dummy = await DummyTarget.deploy();
      await dummy.waitForDeployment();

      const target = await dummy.getAddress();
      const data = dummy.interface.encodeFunctionData("ping", []);
      const salt = ethers.keccak256(
        ethers.toUtf8Bytes("cancelled-flood-entry")
      );
      const delay = await timelock.minDelay();

      await timelock.connect(safe).schedule(
        target,
        data,
        ethers.ZeroHash,
        salt,
        delay
      );

      const opId = await timelock.getOperationId(
        target,
        data,
        ethers.ZeroHash,
        salt
      );

      await timelock.connect(safe).cancel(opId);

      await increaseTime(Number(delay) + 1);

      await expect(
        timelock.connect(safe).execute(target, data, ethers.ZeroHash, salt)
      ).to.be.reverted;
    });
  });
});