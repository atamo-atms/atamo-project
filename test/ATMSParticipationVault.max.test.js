const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ATMSParticipationVault max tests — governance registry version", function () {
  let owner, controller, alice, bob, carol, dave, eve, other;
  let token, vault;

  const DAY = 24 * 60 * 60;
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
    [owner, controller, alice, bob, carol, dave, eve, other] =
      await ethers.getSigners();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    token = await MockERC20.deploy("ATAMO", "ATMS");
    await token.waitForDeployment();

    const Vault = await ethers.getContractFactory("ATMSParticipationVault");

    vault = await Vault.deploy(
      await token.getAddress(),
      controller.address,
      MIN_STAKE,
      COOLDOWN,
      SUPPORT_THRESHOLD,
      PROPOSAL_COOLDOWN
    );

    await vault.waitForDeployment();

    for (const u of [alice, bob, carol, dave, eve, other]) {
      await token.mint(u.address, parse("1000000000"));
      await token.connect(u).approve(await vault.getAddress(), parse("1000000000"));
    }
  }

  beforeEach(async function () {
    await deployFixture();
  });

  async function getLot(user, id) {
    return vault.stakeLots(user.address, id);
  }

  async function getReq(user, id) {
    return vault.pendingRequests(user.address, id);
  }

  async function sumOpenLots(user) {
    const count = Number(await vault.lotCount(user.address));
    let total = 0n;

    for (let i = 0; i < count; i++) {
      const lot = await getLot(user, i);
      total += lot.remainingAmount;
    }

    return total;
  }

  async function sumOpenRequests(user) {
    const count = Number(await vault.pendingRequestCount(user.address));
    let total = 0n;

    for (let i = 0; i < count; i++) {
      const req = await getReq(user, i);
      if (!req.withdrawn) total += req.grossAmount;
    }

    return total;
  }

  async function makeEligible(user, amount = MIN_STAKE) {
    await vault.connect(user).stake(amount);
    await increaseTime(30 * DAY);
    await vault.connect(user).checkpoint(user.address);
  }

  async function createProposal(user, label, nonce, options = {}) {
    const metadataURI = options.uri || `ipfs://${label}`;
    const metadataHash = options.metadataHash || ethers.id(`${label}-metadata`);
    const category = options.category ?? 1;
    const title = options.title || label;
    const supportWindow = options.supportWindow || 7 * DAY;
    const customThreshold = options.customThreshold || 0;

    const tx = await vault.connect(user).createProposal(
      category,
      metadataHash,
      metadataURI,
      title,
      supportWindow,
      customThreshold,
      nonce
    );

    const receipt = await tx.wait();

    const parsed = receipt.logs
      .map((log) => {
        try {
          return vault.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((e) => e && e.name === "GovernanceProposalCreated");

    if (!parsed) throw new Error("GovernanceProposalCreated not found");

    return {
      proposalId: parsed.args.id,
      proposalHash: parsed.args.proposalHash,
      metadataHash,
      metadataURI,
    };
  }

  describe("deployment", function () {
    it("stores constructor params", async function () {
      expect(await vault.token()).to.equal(await token.getAddress());
      expect(await vault.controller()).to.equal(controller.address);
      expect(await vault.minimumStake()).to.equal(MIN_STAKE);
      expect(await vault.cooldownPeriod()).to.equal(COOLDOWN);
      expect(await vault.supportThreshold()).to.equal(SUPPORT_THRESHOLD);
      expect(await vault.proposalCreationCooldown()).to.equal(PROPOSAL_COOLDOWN);
      expect(await vault.MAX_ACTIVE_LOTS()).to.equal(5);
    });

    it("reverts on zero token/controller", async function () {
      const Vault = await ethers.getContractFactory("ATMSParticipationVault");

      await expect(
        Vault.deploy(
          ethers.ZeroAddress,
          controller.address,
          MIN_STAKE,
          COOLDOWN,
          SUPPORT_THRESHOLD,
          PROPOSAL_COOLDOWN
        )
      ).to.be.reverted;

      await expect(
        Vault.deploy(
          await token.getAddress(),
          ethers.ZeroAddress,
          MIN_STAKE,
          COOLDOWN,
          SUPPORT_THRESHOLD,
          PROPOSAL_COOLDOWN
        )
      ).to.be.reverted;
    });

    it("reverts on zero minimum stake / cooldown / support threshold", async function () {
      const Vault = await ethers.getContractFactory("ATMSParticipationVault");

      await expect(
        Vault.deploy(
          await token.getAddress(),
          controller.address,
          0,
          COOLDOWN,
          SUPPORT_THRESHOLD,
          PROPOSAL_COOLDOWN
        )
      ).to.be.reverted;

      await expect(
        Vault.deploy(
          await token.getAddress(),
          controller.address,
          MIN_STAKE,
          0,
          SUPPORT_THRESHOLD,
          PROPOSAL_COOLDOWN
        )
      ).to.be.reverted;

      await expect(
        Vault.deploy(
          await token.getAddress(),
          controller.address,
          MIN_STAKE,
          COOLDOWN,
          0,
          PROPOSAL_COOLDOWN
        )
      ).to.be.reverted;
    });
  });

  describe("staking and lots", function () {
    it("creates a new lot per deposit", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("200000"));

      expect(await vault.lotCount(alice.address)).to.equal(2);
      expect(await vault.activeLotCount(alice.address)).to.equal(2);

      const lot0 = await getLot(alice, 0);
      const lot1 = await getLot(alice, 1);

      expect(lot0.originalAmount).to.equal(parse("100000"));
      expect(lot1.originalAmount).to.equal(parse("200000"));
      expect(lot0.remainingAmount).to.equal(parse("100000"));
      expect(lot1.remainingAmount).to.equal(parse("200000"));
      expect(lot0.closedTime).to.equal(0);
      expect(lot1.closedTime).to.equal(0);
    });

    it("tracks lot ages separately", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(23 * DAY);

      const age0 = await vault.lotAge(alice.address, 0);
      const age1 = await vault.lotAge(alice.address, 1);

      expect(age0).to.be.closeTo(33 * DAY, 5);
      expect(age1).to.be.closeTo(23 * DAY, 5);
    });

    it("updates active stake totals", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await vault.connect(alice).stake(parse("200000"));

      expect(await vault.activeStake(alice.address)).to.equal(parse("300000"));
      expect(await vault.totalActiveStaked()).to.equal(parse("300000"));
      expect(await sumOpenLots(alice)).to.equal(parse("300000"));
    });

    it("updates stake history", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await vault.connect(alice).stake(parse("200000"));

      const h = await vault.histories(alice.address);
      expect(h.totalStakedEver).to.equal(parse("300000"));
      expect(h.lastStakeTime).to.not.equal(0);
    });

    it("reverts on zero stake", async function () {
      await expect(vault.connect(alice).stake(0)).to.be.reverted;
    });

    it("reverts on 6th active lot", async function () {
      for (let i = 0; i < 5; i++) {
        await vault.connect(alice).stake(parse("100000"));
      }

      expect(await vault.activeLotCount(alice.address)).to.equal(5);

      await expect(vault.connect(alice).stake(parse("100000"))).to.be.reverted;
    });

    it("allows a new lot after one active lot is fully closed", async function () {
      for (let i = 0; i < 5; i++) {
        await vault.connect(alice).stake(parse("100000"));
      }

      await increaseTime(31 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      expect(await vault.activeLotCount(alice.address)).to.equal(4);

      await vault.connect(alice).stake(parse("100000"));

      expect(await vault.activeLotCount(alice.address)).to.equal(5);
      expect(await vault.lotCount(alice.address)).to.equal(6);
    });

    it("handles maximum-sized deposits without corrupting totals", async function () {
      const huge = parse("500000000");

      await vault.connect(alice).stake(huge);
      await vault.connect(bob).stake(huge);

      expect(await vault.activeStake(alice.address)).to.equal(huge);
      expect(await vault.activeStake(bob.address)).to.equal(huge);
      expect(await vault.totalActiveStaked()).to.equal(huge * 2n);
    });
  });

  describe("participation rights and maturity", function () {
    it("does not count unmatured stake", async function () {
      await vault.connect(alice).stake(parse("100000"));

      expect(await vault.matureActiveStake(alice.address)).to.equal(0);
      expect(await vault.canParticipate(alice.address)).to.equal(false);

      await increaseTime(29 * DAY);

      expect(await vault.matureActiveStake(alice.address)).to.equal(0);
      expect(await vault.canParticipate(alice.address)).to.equal(false);
    });

    it("counts matured lots", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);

      expect(await vault.matureActiveStake(alice.address)).to.equal(parse("100000"));
      expect(await vault.canParticipate(alice.address)).to.equal(true);
      expect(await vault.hasParticipationRights(alice.address)).to.equal(true);
    });

    it("requires matureActiveStake >= minimumStake", async function () {
      await vault.connect(alice).stake(parse("50000"));
      await increaseTime(40 * DAY);

      expect(await vault.matureActiveStake(alice.address)).to.equal(parse("50000"));
      expect(await vault.canParticipate(alice.address)).to.equal(false);
    });

    it("can participate with multiple matured lots summing to minimumStake", async function () {
      await vault.connect(alice).stake(parse("50000"));
      await increaseTime(5 * DAY);
      await vault.connect(alice).stake(parse("50000"));
      await increaseTime(30 * DAY);

      expect(await vault.matureActiveStake(alice.address)).to.equal(parse("100000"));
      expect(await vault.canParticipate(alice.address)).to.equal(true);
    });

    it("ignores closed matured lots for participation", async function () {
      await vault.connect(alice).stake(MIN_STAKE);
      await increaseTime(31 * DAY);

      expect(await vault.canParticipate(alice.address)).to.equal(true);

      await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

      expect(await vault.canParticipate(alice.address)).to.equal(false);
      expect(await vault.matureActiveStake(alice.address)).to.equal(0);
    });
  });

  describe("time multipliers", function () {
    it("returns 0x for under 30 days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      expect(await vault.lotTimeMultiplierBps(alice.address, 0)).to.equal(0);
    });

    it("returns 1.0x from 30 to <365 days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);

      expect(await vault.lotTimeMultiplierBps(alice.address, 0)).to.equal(10000);

      await increaseTime(100 * DAY);

      expect(await vault.lotTimeMultiplierBps(alice.address, 0)).to.equal(10000);
    });

    it("returns 1.2x at 365+ days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(365 * DAY);

      expect(await vault.lotTimeMultiplierBps(alice.address, 0)).to.equal(12000);
    });

    it("bucketNameForLot matches lot age", async function () {
      await vault.connect(alice).stake(parse("100000"));

      expect(await vault.bucketNameForLot(alice.address, 0)).to.equal("under 30 days / 0x");

      await increaseTime(30 * DAY);

      expect(await vault.bucketNameForLot(alice.address, 0)).to.equal("30 days to <365 days / 1.0x");

      await increaseTime(335 * DAY);

      expect(await vault.bucketNameForLot(alice.address, 0)).to.equal("365+ days / 1.2x");
    });
  });

  describe("unstake requests and penalties", function () {
    it("reverts on length mismatch", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("1"), parse("2")])
      ).to.be.reverted;
    });

    it("reverts on empty arrays", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([], [])
      ).to.be.reverted;
    });

    it("reverts on invalid lot", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([1], [parse("1")])
      ).to.be.reverted;
    });

    it("reverts if lot amount too large", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("100001")])
      ).to.be.reverted;
    });

    it("reverts on zero unstake amount", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [0])
      ).to.be.reverted;
    });

    it("enforces minimum-stake remainder rule", async function () {
      await vault.connect(alice).stake(parse("150000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("60000")])
      ).to.be.reverted;

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("50000")])
      ).to.not.be.reverted;
    });

    it("allows full exit even if remaining would be below minimum", async function () {
      await vault.connect(alice).stake(parse("100000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")])
      ).to.not.be.reverted;
    });

    it("updates lot remainingAmount and pending request data", async function () {
      await vault.connect(alice).stake(parse("150000"));
      await increaseTime(15 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("50000")]);

      const lot = await getLot(alice, 0);

      expect(lot.remainingAmount).to.equal(parse("100000"));
      expect(await vault.pendingRequestCount(alice.address)).to.equal(1);
      expect(await vault.activeStake(alice.address)).to.equal(parse("100000"));
      expect(await vault.pendingWithdrawalBalance(alice.address)).to.equal(parse("50000"));
      expect(await sumOpenRequests(alice)).to.equal(parse("50000"));
      expect(await vault.activeLotCount(alice.address)).to.equal(1);
    });

    it("closes a lot when fully depleted and decrements activeLotCount", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(31 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const lot = await getLot(alice, 0);

      expect(lot.remainingAmount).to.equal(0);
      expect(lot.closedTime).to.not.equal(0);
      expect(await vault.activeLotCount(alice.address)).to.equal(0);
    });

    it("updates lastFullExitTime on full exit", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const h = await vault.histories(alice.address);
      expect(h.lastFullExitTime).to.not.equal(0);
    });

    it("applies 8% penalty below 10 days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(5 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const req = await getReq(alice, 0);
      expect(req.penaltyAmount).to.equal(parse("8000"));
    });

    it("applies 5% penalty from 10 to <20 days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const req = await getReq(alice, 0);
      expect(req.penaltyAmount).to.equal(parse("5000"));
    });

    it("applies 2% penalty from 20 to <30 days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(25 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const req = await getReq(alice, 0);
      expect(req.penaltyAmount).to.equal(parse("2000"));
    });

    it("applies 0% penalty at 30+ days", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const req = await getReq(alice, 0);
      expect(req.penaltyAmount).to.equal(0);
    });

    it("calculates penalties independently for different lot ages", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(23 * DAY);

      await vault.connect(alice).requestUnstakeFromLots(
        [0, 1],
        [parse("100000"), parse("100000")]
      );

      const req0 = await getReq(alice, 0);
      const req1 = await getReq(alice, 1);

      expect(req0.penaltyAmount).to.equal(0);
      expect(req1.penaltyAmount).to.equal(parse("2000"));
    });
  });

  describe("withdraw flow", function () {
    it("cannot withdraw before cooldown", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      await expect(vault.connect(alice).withdraw([0])).to.be.reverted;
    });

    it("withdraws net amount after cooldown", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      const before = await token.balanceOf(alice.address);

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      const after = await token.balanceOf(alice.address);

      expect(after - before).to.equal(parse("95000"));
    });

    it("marks request withdrawn and blocks double withdraw", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      const req = await getReq(alice, 0);

      expect(req.withdrawn).to.equal(true);

      await expect(vault.connect(alice).withdraw([0])).to.be.reverted;
    });
  });

  describe("reward shares", function () {
    it("gives zero shares for unmatured lots", async function () {
      await vault.connect(alice).stake(parse("300000"));

      expect(await vault.currentRewardShares(alice.address)).to.equal(0);

      await increaseTime(29 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(0);
    });

    it("applies stake-size tier cap at 30+ days", async function () {
      await vault.connect(alice).stake(parse("300000"));
      await increaseTime(30 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("260000"));
    });

    it("applies 1.2x at 365+ days", async function () {
      await vault.connect(alice).stake(parse("300000"));
      await increaseTime(365 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("312000"));
    });

    it("applies tiers oldest-first across eligible lots", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(25 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("100000"));

      await increaseTime(5 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("180000"));
    });

    it("does not count closed lots toward shares", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(31 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("100000"));

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      expect(await vault.currentRewardShares(alice.address)).to.equal(0);
    });

    it("matches 3x100k + 1x200k + 1x1m example", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await vault.connect(bob).stake(parse("100000"));
      await vault.connect(carol).stake(parse("100000"));
      await vault.connect(dave).stake(parse("200000"));
      await vault.connect(eve).stake(parse("1000000"));

      await increaseTime(30 * DAY);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("100000"));
      expect(await vault.currentRewardShares(bob.address)).to.equal(parse("100000"));
      expect(await vault.currentRewardShares(carol.address)).to.equal(parse("100000"));
      expect(await vault.currentRewardShares(dave.address)).to.equal(parse("180000"));
      expect(await vault.currentRewardShares(eve.address)).to.equal(parse("670000"));
    });

    it("global reward share sum matches totalRewardShares after checkpoints", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await vault.connect(bob).stake(parse("200000"));

      await increaseTime(30 * DAY);

      await vault.connect(alice).checkpoint(alice.address);
      await vault.connect(bob).checkpoint(bob.address);

      const total =
        (await vault.currentRewardShares(alice.address)) +
        (await vault.currentRewardShares(bob.address));

      expect(await vault.totalRewardShares()).to.equal(total);
    });
  });

  describe("reward pool and claiming", function () {
    it("stores penalties as undistributed when nobody has shares", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      expect(await vault.rewardPoolBalance()).to.equal(parse("5000"));
      expect(await vault.undistributedPenaltyRewards()).to.equal(parse("5000"));
    });

    it("flushes undistributed penalties when eligible shares appear", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      await vault.connect(bob).stake(parse("100000"));
      await increaseTime(30 * DAY);
      await vault.connect(bob).checkpoint(bob.address);

      expect(await vault.undistributedPenaltyRewards()).to.equal(0);
      expect(await vault.currentRewardShares(bob.address)).to.equal(parse("100000"));
    });

    it("accrues and claims rewards for a single eligible staker", async function () {
      await vault.connect(bob).stake(parse("100000"));
      await increaseTime(30 * DAY);
      await vault.connect(bob).checkpoint(bob.address);

      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      await vault.connect(bob).checkpoint(bob.address);

      expect(await vault.previewClaimableRewards(bob.address)).to.equal(parse("5000"));

      const before = await token.balanceOf(bob.address);

      await vault.connect(bob).claimRewards();

      const after = await token.balanceOf(bob.address);

      expect(after - before).to.equal(parse("5000"));
      expect(await vault.rewardPoolBalance()).to.equal(0);
    });

    it("reverts claim with no rewards", async function () {
      await expect(vault.connect(alice).claimRewards()).to.be.reverted;
    });
  });

  describe("proposal creation and URI validation", function () {
    it("creates canonical proposal and exposes metadata through proposal()", async function () {
      await makeEligible(alice);

      const p = await createProposal(alice, "proposal-ipfs", 1, {
        uri: "ipfs://proposal-ipfs",
      });

      const stored = await vault.proposal(p.proposalId);

      expect(stored.metadataHash).to.equal(p.metadataHash);
      expect(stored.metadataURI).to.equal(p.metadataURI);
      expect(stored.exists).to.equal(true);
      expect(stored.proposalHash).to.equal(p.proposalHash);
    });

    it("accepts Arweave and recognized gateway URIs", async function () {
      await makeEligible(alice);

      const uris = [
        "ar://arweave-id",
        "https://arweave.net/arweave-id",
        "https://ipfs.io/ipfs/ipfs-id",
        "https://gateway.pinata.cloud/ipfs/ipfs-id",
      ];

      for (let i = 0; i < uris.length; i++) {
        if (i > 0) await increaseTime(PROPOSAL_COOLDOWN + 1);

        const p = await createProposal(alice, `uri-${i}`, i + 1, {
          uri: uris[i],
        });

        const stored = await vault.proposal(p.proposalId);

        expect(stored.metadataURI).to.equal(uris[i]);
      }
    });

    it("rejects zero hash, empty URI, oversized URI, unsupported URI, and duplicate proposal", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.ZeroHash,
          "ipfs://x",
          "bad",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("empty-uri"),
          "",
          "bad",
          7 * DAY,
          0,
          2
        )
      ).to.be.reverted;

      const longUri = "ipfs://" + "a".repeat(5000);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("long-uri"),
          longUri,
          "bad",
          7 * DAY,
          0,
          3
        )
      ).to.be.reverted;

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("bad-uri"),
          "https://example.com/proposal.json",
          "bad",
          7 * DAY,
          0,
          4
        )
      ).to.be.reverted;

      await createProposal(alice, "good", 5);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("good-metadata"),
          "ipfs://good",
          "duplicate",
          7 * DAY,
          0,
          5
        )
      ).to.be.reverted;
    });
  });

  describe("proposal support lifecycle", function () {
    let proposalId;
    let proposalId2;

    beforeEach(async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);
      await vault.connect(alice).checkpoint(alice.address);

      const p1 = await createProposal(alice, "proposal-1", 1, {
        supportWindow: 90 * DAY,
      });
      proposalId = p1.proposalId;

      await increaseTime(PROPOSAL_COOLDOWN + 1);

      const p2 = await createProposal(alice, "proposal-2", 2, {
        supportWindow: 90 * DAY,
      });
      proposalId2 = p2.proposalId;
    });

    it("rejects support if participation rights missing", async function () {
      await vault.connect(bob).stake(parse("100000"));

      await expect(
        vault.connect(bob).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });

    it("creates first support position", async function () {
      const shares = await vault.currentRewardShares(alice.address);

      expect(shares).to.equal(parse("100000"));

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      const summary = await vault.getProposalSummary(proposalId);
      const pos = await vault.supportOf(proposalId, alice.address);

      expect(summary.supportWeight).to.equal(parse("100000"));
      expect(summary.supporterCount).to.equal(1);
      expect(pos.exists).to.equal(true);
      expect(pos.supportWeight).to.equal(parse("100000"));
    });

    it("refreshes support after stake change", async function () {
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);
      await vault.connect(alice).checkpoint(alice.address);

      expect(await vault.currentRewardShares(alice.address)).to.equal(parse("180000"));

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      const summary = await vault.getProposalSummary(proposalId);
      const pos = await vault.supportOf(proposalId, alice.address);

      expect(summary.supportWeight).to.equal(parse("180000"));
      expect(summary.supporterCount).to.equal(1);
      expect(pos.supportWeight).to.equal(parse("180000"));
    });

    it("refresh subtracts old and adds new weight correctly", async function () {
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      await vault.connect(bob).stake(parse("200000"));
      await increaseTime(30 * DAY);
      await vault.connect(bob).checkpoint(bob.address);
      await vault.connect(bob).submitOrRefreshProposalSupport(proposalId);

      let summary = await vault.getProposalSummary(proposalId);

      expect(summary.supportWeight).to.equal(parse("280000"));
      expect(summary.supporterCount).to.equal(2);

      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(30 * DAY);
      await vault.connect(alice).checkpoint(alice.address);
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      summary = await vault.getProposalSummary(proposalId);

      expect(summary.supportWeight).to.equal(parse("360000"));
      expect(summary.supporterCount).to.equal(2);
    });

    it("same-weight refresh is idempotent", async function () {
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      const before = await vault.getProposalSummary(proposalId);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      const after = await vault.getProposalSummary(proposalId);

      expect(after.supportWeight).to.equal(before.supportWeight);
      expect(after.supporterCount).to.equal(before.supporterCount);
    });

    it("different proposals keep separate support totals", async function () {
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId2);

      const s1 = await vault.getProposalSummary(proposalId);
      const s2 = await vault.getProposalSummary(proposalId2);

      expect(s1.supportWeight).to.equal(parse("100000"));
      expect(s2.supportWeight).to.equal(parse("100000"));
      expect(s1.supporterCount).to.equal(1);
      expect(s2.supporterCount).to.equal(1);
    });

    it("cancel blocks support updates", async function () {
      await vault.connect(controller).cancelProposal(proposalId);

      await expect(
        vault.connect(alice).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });

    it("hasEnoughSupport reflects proposal support threshold", async function () {
      expect(await vault.hasEnoughSupport(proposalId)).to.equal(false);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      expect(await vault.hasEnoughSupport(proposalId)).to.equal(true);
    });

    it("finalizes and links execution", async function () {
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      await expect(vault.finalizeProposal(proposalId)).to.not.be.reverted;

      await expect(
        vault.connect(controller).linkProposalExecution(
          proposalId,
          1,
          ethers.id("operation")
        )
      ).to.not.be.reverted;

      const p = await vault.proposal(proposalId);

      expect(p.linkedGovernanceProposalId).to.equal(1);
      expect(p.linkedTimelockOperationId).to.equal(ethers.id("operation"));
    });
  });

  describe("controller-only recovery", function () {
    it("allows controller to recover foreign token", async function () {
      const MockERC20 = await ethers.getContractFactory("MockERC20");
      const foreign = await MockERC20.deploy("Foreign", "FRN");
      await foreign.waitForDeployment();

      await foreign.mint(await vault.getAddress(), parse("1000"));

      await expect(
        vault.connect(controller).recoverForeignToken(
          await foreign.getAddress(),
          other.address,
          parse("1000")
        )
      ).to.not.be.reverted;

      expect(await foreign.balanceOf(other.address)).to.equal(parse("1000"));
    });

    it("rejects non-controller foreign token recovery", async function () {
      const MockERC20 = await ethers.getContractFactory("MockERC20");
      const foreign = await MockERC20.deploy("Foreign", "FRN");
      await foreign.waitForDeployment();

      await foreign.mint(await vault.getAddress(), parse("1000"));

      await expect(
        vault.connect(alice).recoverForeignToken(
          await foreign.getAddress(),
          other.address,
          parse("1000")
        )
      ).to.be.reverted;
    });

    it("rejects recovery of ATMS itself", async function () {
      await expect(
        vault.connect(controller).recoverForeignToken(
          await token.getAddress(),
          other.address,
          parse("1000")
        )
      ).to.be.reverted;
    });
  });

  describe("exact fairness example", function () {
    it("keeps 3 lots separate exactly", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(23 * DAY);
      await vault.connect(alice).stake(parse("100000"));

      const age0 = await vault.lotAge(alice.address, 0);
      const age1 = await vault.lotAge(alice.address, 1);
      const age2 = await vault.lotAge(alice.address, 2);

      expect(age0).to.be.closeTo(33 * DAY, 5);
      expect(age1).to.be.closeTo(23 * DAY, 5);
      expect(age2).to.be.closeTo(0, 5);

      expect(await vault.lotTimeMultiplierBps(alice.address, 0)).to.equal(10000);
      expect(await vault.lotTimeMultiplierBps(alice.address, 1)).to.equal(0);
      expect(await vault.lotTimeMultiplierBps(alice.address, 2)).to.equal(0);
    });

    it("applies different penalties to those lots", async function () {
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(10 * DAY);
      await vault.connect(alice).stake(parse("100000"));
      await increaseTime(23 * DAY);
      await vault.connect(alice).stake(parse("100000"));

      await vault.connect(alice).requestUnstakeFromLots(
        [0, 1, 2],
        [parse("100000"), parse("100000"), parse("100000")]
      );

      const req0 = await getReq(alice, 0);
      const req1 = await getReq(alice, 1);
      const req2 = await getReq(alice, 2);

      expect(req0.penaltyAmount).to.equal(0);
      expect(req1.penaltyAmount).to.equal(parse("2000"));
      expect(req2.penaltyAmount).to.equal(parse("8000"));
    });
  });

  describe("extreme lot combinations", function () {
    it("handles five active lots with mixed amounts and support refresh", async function () {
      const amounts = [
        parse("100000"),
        parse("250000"),
        parse("500000"),
        parse("1000000"),
        parse("10000000"),
      ];

      for (const amount of amounts) {
        await vault.connect(alice).stake(amount);
        await increaseTime(8 * DAY);
      }

      expect(await vault.activeLotCount(alice.address)).to.equal(5);

      await increaseTime(30 * DAY);
      await vault.connect(alice).checkpoint(alice.address);

      const p = await createProposal(alice, "extreme-lots", 100, {
        uri: "ar://extreme-lots",
      });

      await vault.connect(alice).submitOrRefreshProposalSupport(p.proposalId);

      let summary = await vault.getProposalSummary(p.proposalId);
      const expectedBefore = await vault.currentRewardShares(alice.address);

      expect(summary.supportWeight).to.equal(expectedBefore);

      await vault.connect(alice).requestUnstakeFromLots(
        [0, 2, 4],
        [parse("100000"), parse("250000"), parse("1000000")]
      );

      await vault.connect(alice).checkpoint(alice.address);
      await vault.connect(alice).submitOrRefreshProposalSupport(p.proposalId);

      summary = await vault.getProposalSummary(p.proposalId);
      const expectedAfter = await vault.currentRewardShares(alice.address);

      expect(summary.supportWeight).to.equal(expectedAfter);
      expect(await vault.activeStake(alice.address)).to.be.gte(MIN_STAKE);
    });

    it("keeps minimum-stake invariant under many partial withdrawals across five lots", async function () {
      for (let i = 0; i < 5; i++) {
        await vault.connect(alice).stake(parse("100000"));
      }

      await vault.connect(alice).requestUnstakeFromLots(
        [0, 1, 2, 3],
        [parse("50000"), parse("50000"), parse("50000"), parse("50000")]
      );

      expect(await vault.activeStake(alice.address)).to.equal(parse("300000"));
      expect(await vault.activeStake(alice.address)).to.be.gte(MIN_STAKE);

      await expect(
        vault.connect(alice).requestUnstakeFromLots([4], [parse("250000")])
      ).to.be.reverted;
    });
  });

  describe("basic accounting invariants", function () {
    it("sum of open lots matches activeStake", async function () {
      await vault.connect(alice).stake(parse("200000"));
      await vault.connect(alice).stake(parse("100000"));

      expect(await sumOpenLots(alice)).to.equal(await vault.activeStake(alice.address));

      await increaseTime(15 * DAY);
      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      expect(await sumOpenLots(alice)).to.equal(await vault.activeStake(alice.address));
    });

    it("sum of pending requests matches pendingWithdrawalBalance", async function () {
      await vault.connect(alice).stake(parse("200000"));
      await increaseTime(15 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      expect(await sumOpenRequests(alice)).to.equal(
        await vault.pendingWithdrawalBalance(alice.address)
      );

      await increaseTime(COOLDOWN + 1);
      await vault.connect(alice).withdraw([0]);

      expect(await sumOpenRequests(alice)).to.equal(
        await vault.pendingWithdrawalBalance(alice.address)
      );
    });

    it("global active stake tracks multiple users through stake, request, and withdraw", async function () {
      await vault.connect(alice).stake(parse("200000"));
      await vault.connect(bob).stake(parse("300000"));
      await vault.connect(carol).stake(parse("400000"));

      expect(await vault.totalActiveStaked()).to.equal(parse("900000"));

      await vault.connect(alice).requestUnstakeFromLots([0], [parse("100000")]);

      expect(await vault.totalActiveStaked()).to.equal(parse("800000"));

      await vault.connect(bob).requestUnstakeFromLots([0], [parse("300000")]);

      expect(await vault.totalActiveStaked()).to.equal(parse("500000"));

      await increaseTime(COOLDOWN + 1);

      await vault.connect(alice).withdraw([0]);
      await vault.connect(bob).withdraw([0]);

      expect(await vault.totalActiveStaked()).to.equal(parse("500000"));
    });
  });
});