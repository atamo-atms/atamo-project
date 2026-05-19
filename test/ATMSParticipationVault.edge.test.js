const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ATMSParticipationVault edge cases", function () {
  let owner, controller, alice, bob, attacker;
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

  beforeEach(async function () {
    [owner, controller, alice, bob, attacker] = await ethers.getSigners();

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

    for (const u of [alice, bob, attacker]) {
      await token.mint(u.address, parse("1000000000"));
      await token.connect(u).approve(await vault.getAddress(), parse("1000000000"));
    }
  });

  async function makeEligible(user, amount = MIN_STAKE) {
    await vault.connect(user).stake(amount);
    await increaseTime(30 * DAY);
    await vault.connect(user).checkpoint(user.address);
  }

  async function createProposal(user, label, nonce = 1, customThreshold = 0) {
    const tx = await vault.connect(user).createProposal(
      1,
      ethers.id(`${label}-metadata`),
      `ipfs://${label}`,
      label,
      7 * DAY,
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

    return parsed.args.id;
  }

  describe("constructor validation", function () {
    it("rejects zero token", async function () {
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
    });

    it("rejects zero controller", async function () {
      const Vault = await ethers.getContractFactory("ATMSParticipationVault");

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

    it("rejects zero minimumStake", async function () {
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
    });

    it("rejects zero cooldown", async function () {
      const Vault = await ethers.getContractFactory("ATMSParticipationVault");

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
    });

    it("rejects zero support threshold", async function () {
      const Vault = await ethers.getContractFactory("ATMSParticipationVault");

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

  describe("staking edge cases", function () {
    it("rejects zero stake", async function () {
      await expect(vault.connect(alice).stake(0)).to.be.reverted;
    });

    it("rejects unstake with empty arrays", async function () {
      await expect(
        vault.connect(alice).requestUnstakeFromLots([], [])
      ).to.be.reverted;
    });

    it("rejects unstake length mismatch", async function () {
      await vault.connect(alice).stake(MIN_STAKE);

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [])
      ).to.be.reverted;
    });

    it("rejects invalid lot id", async function () {
      await vault.connect(alice).stake(MIN_STAKE);

      await expect(
        vault.connect(alice).requestUnstakeFromLots([99], [parse("1")])
      ).to.be.reverted;
    });

    it("rejects unstake above lot remaining amount", async function () {
      await vault.connect(alice).stake(MIN_STAKE);

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE + 1n])
      ).to.be.reverted;
    });

    it("rejects withdrawal before cooldown", async function () {
      await vault.connect(alice).stake(MIN_STAKE);
      await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

      await expect(vault.connect(alice).withdraw([0])).to.be.reverted;
    });

    it("previewWithdrawRequest returns gross penalty net unlock time and withdrawn flag", async function () {
      await vault.connect(alice).stake(MIN_STAKE);

      await increaseTime(10 * DAY);

      await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

      let preview = await vault.previewWithdrawRequest(alice.address, 0);

      expect(preview.gross).to.equal(MIN_STAKE);
      expect(preview.penaltyAmount).to.equal(parse("5000"));
      expect(preview.net).to.equal(parse("95000"));
      expect(preview.withdrawn).to.equal(false);
      expect(preview.unlockTime_).to.be.gt(0);

      await increaseTime(COOLDOWN + 1);

      await vault.connect(alice).withdraw([0]);

      preview = await vault.previewWithdrawRequest(alice.address, 0);

      expect(preview.withdrawn).to.equal(true);
    });

    it("rejects double withdrawal", async function () {
      await vault.connect(alice).stake(MIN_STAKE);
      await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

      await increaseTime(COOLDOWN + 1);

      await vault.connect(alice).withdraw([0]);

      await expect(vault.connect(alice).withdraw([0])).to.be.reverted;
    });

    it("allows full exit to zero active stake", async function () {
      await vault.connect(alice).stake(MIN_STAKE);
      await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

      expect(await vault.activeStake(alice.address)).to.equal(0);
    });

    it("rejects leaving active stake below minimumStake", async function () {
      await vault.connect(alice).stake(parse("150000"));

      await expect(
        vault.connect(alice).requestUnstakeFromLots([0], [parse("60000")])
      ).to.be.reverted;
    });
  });

  describe("proposal creation edge cases", function () {
    it("rejects proposal before participation rights", async function () {
      await vault.connect(alice).stake(MIN_STAKE);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("meta"),
          "ipfs://proposal",
          "proposal",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("rejects zero metadata hash", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.ZeroHash,
          "ipfs://proposal",
          "proposal",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("rejects empty URI", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("meta"),
          "",
          "proposal",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("rejects unsupported URI", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("meta"),
          "https://example.com/proposal.json",
          "proposal",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("accepts arweave URI", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("arweave-meta"),
          "ar://abc123",
          "arweave proposal",
          7 * DAY,
          0,
          1
        )
      ).to.not.be.reverted;
    });

    it("rejects support window too short", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("meta"),
          "ipfs://proposal",
          "proposal",
          DAY - 1,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("rejects support window too long", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("meta"),
          "ipfs://proposal",
          "proposal",
          181 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("rejects duplicate proposal hash", async function () {
      await makeEligible(alice);

      await createProposal(alice, "duplicate", 1);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("duplicate-metadata"),
          "ipfs://duplicate",
          "duplicate again",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;
    });

    it("computeProposalHash rejects zero creator", async function () {
      await expect(
        vault.computeProposalHash(
          1,
          ethers.ZeroAddress,
          ethers.id("meta"),
          "ipfs://proposal",
          1
        )
      ).to.be.reverted;
    });

    it("enforces proposal creation cooldown", async function () {
      await makeEligible(alice);

      await createProposal(alice, "cooldown-1", 1);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("cooldown-2-metadata"),
          "ipfs://cooldown-2",
          "cooldown 2",
          7 * DAY,
          0,
          2
        )
      ).to.be.reverted;

      await increaseTime(PROPOSAL_COOLDOWN + 1);

      await expect(
        vault.connect(alice).createProposal(
          1,
          ethers.id("cooldown-3-metadata"),
          "ipfs://cooldown-3",
          "cooldown 3",
          7 * DAY,
          0,
          3
        )
      ).to.not.be.reverted;
    });
  });

  describe("proposal support edge cases", function () {
    it("rejects support for nonexistent proposal", async function () {
      await makeEligible(alice);

      await expect(
        vault.connect(alice).submitOrRefreshProposalSupport(999)
      ).to.be.reverted;
    });

    it("rejects support from non-participant", async function () {
      await makeEligible(alice);
      const proposalId = await createProposal(alice, "no-rights", 1);

      await vault.connect(bob).stake(MIN_STAKE);

      await expect(
        vault.connect(bob).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });

    it("allows support refresh without increasing supporter count", async function () {
      await makeEligible(alice, parse("200000"));

      const proposalId = await createProposal(alice, "refresh", 1);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      const summary = await vault.getProposalSummary(proposalId);

      expect(summary.supporterCount).to.equal(1);
    });

    it("rejects support after cancel", async function () {
      await makeEligible(alice);
      await makeEligible(bob);

      const proposalId = await createProposal(alice, "cancelled", 1);

      await vault.connect(controller).cancelProposal(proposalId);

      await expect(
        vault.connect(bob).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });

    it("rejects support after support window expires", async function () {
      await makeEligible(alice);
      await makeEligible(bob);

      const proposalId = await createProposal(alice, "expired-support", 1);

      await increaseTime(8 * DAY);

      await expect(
        vault.connect(bob).submitOrRefreshProposalSupport(proposalId)
      ).to.be.reverted;
    });
  });

  describe("finalization and execution-link edge cases", function () {
    it("rejects finalize before threshold and before window end", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "not-ready", 1);

      await expect(vault.finalizeProposal(proposalId)).to.be.reverted;
    });

    it("finalizes as rejected after window ends below threshold", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(
        alice,
        "rejected-after-window",
        1,
        parse("999999999")
      );

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      await increaseTime(8 * DAY);

      await vault.finalizeProposal(proposalId);

      const proposal = await vault.proposal(proposalId);

      expect(proposal.status).to.equal(8);
    });

    it("finalizes as closed when threshold reached", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "closed", 1);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

      await vault.finalizeProposal(proposalId);

      const proposal = await vault.proposal(proposalId);

      expect(proposal.status).to.equal(3);
      expect(proposal.finalSupportWeight).to.be.gt(0);
      expect(proposal.finalSupporterCount).to.equal(1);
    });

    it("only controller can cancel", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "cancel-auth", 1);

      await expect(
        vault.connect(attacker).cancelProposal(proposalId)
      ).to.be.reverted;

      await expect(
        vault.connect(controller).cancelProposal(proposalId)
      ).to.not.be.reverted;
    });

    it("rejects execution link before proposal is finalized", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "link-too-early", 1);

      await expect(
        vault.connect(controller).linkProposalExecution(
          proposalId,
          1,
          ethers.id("op")
        )
      ).to.be.reverted;
    });

    it("rejects execution link from non-controller", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "link-auth", 1);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
      await vault.finalizeProposal(proposalId);

      await expect(
        vault.connect(attacker).linkProposalExecution(
          proposalId,
          1,
          ethers.id("op")
        )
      ).to.be.reverted;
    });

    it("rejects duplicate execution link", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "duplicate-link", 1);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
      await vault.finalizeProposal(proposalId);

      await vault.connect(controller).linkProposalExecution(
        proposalId,
        1,
        ethers.id("op")
      );

      await expect(
        vault.connect(controller).linkProposalExecution(
          proposalId,
          2,
          ethers.id("op2")
        )
      ).to.be.reverted;
    });

    it("only controller can mark executed", async function () {
      await makeEligible(alice);

      const proposalId = await createProposal(alice, "mark-executed", 1);

      await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
      await vault.finalizeProposal(proposalId);

      await expect(
        vault.connect(attacker).markProposalExecuted(proposalId)
      ).to.be.reverted;

      await expect(
        vault.connect(controller).markProposalExecuted(proposalId)
      ).to.not.be.reverted;
    });

    it("rejects execution link with empty governance proposal id and timelock operation id", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "empty-link", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
  await vault.finalizeProposal(proposalId);

  await expect(
    vault.connect(controller).linkProposalExecution(
      proposalId,
      0,
      ethers.ZeroHash
    )
  ).to.be.reverted;
});

it("markProposalExecuted rejects invalid status", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "bad-status", 1);

  await expect(
    vault.connect(controller).markProposalExecuted(proposalId)
  ).to.be.reverted;
});

it("expireProposal emits finalized events for expired proposal", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(
    alice,
    "expire-events",
    1,
    parse("999999999")
  );

  await increaseTime(8 * DAY);

  await expect(
    vault.connect(controller).expireProposal(proposalId)
  ).to.emit(vault, "ProposalFinalized");

  const proposal = await vault.proposal(proposalId);

  expect(proposal.status).to.equal(7); // EXPIRED
});

it("linkProposalExecution rejects already linked proposal after nonzero governance link", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "already-linked", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

  await vault.finalizeProposal(proposalId);

  await vault.connect(controller).linkProposalExecution(
    proposalId,
    123,
    ethers.ZeroHash
  );

  await expect(
    vault.connect(controller).linkProposalExecution(
      proposalId,
      456,
      ethers.id("another-op")
    )
  ).to.be.reverted;
});

it("finalizeProposal rejects invalid status after cancellation", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "finalize-cancelled", 1);

  await vault.connect(controller).cancelProposal(proposalId);

  await expect(
    vault.finalizeProposal(proposalId)
  ).to.be.reverted;
});

it("expireProposal rejects invalid status after cancellation", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "expire-cancelled", 1);

  await vault.connect(controller).cancelProposal(proposalId);

  await expect(
    vault.connect(controller).expireProposal(proposalId)
  ).to.be.reverted;
});

it("linkProposalExecution rejects already linked proposal after timelock operation link", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "already-linked-op", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
  await vault.finalizeProposal(proposalId);

  await vault.connect(controller).linkProposalExecution(
    proposalId,
    0,
    ethers.id("first-op")
  );

  await expect(
    vault.connect(controller).linkProposalExecution(
      proposalId,
      123,
      ethers.id("second-op")
    )
  ).to.be.reverted;
});

it("linkProposalExecution rejects relinking after both governance id and operation id are already set", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "double-linked", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

  await vault.finalizeProposal(proposalId);

  await vault.connect(controller).linkProposalExecution(
    proposalId,
    777,
    ethers.id("first-operation")
  );

  await expect(
    vault.connect(controller).linkProposalExecution(
      proposalId,
      888,
      ethers.id("second-operation")
    )
  ).to.be.reverted;
});

it("force-covers AlreadyLinked branch by restoring status after first link", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "force-already-linked", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);
  await vault.finalizeProposal(proposalId);

  await vault.connect(controller).linkProposalExecution(
    proposalId,
    777,
    ethers.id("first-op")
  );

  // _proposals mapping storage slot in ATMSParticipationVault.
  // Slot order gives _proposals = slot 18.
  const proposalsSlot = 18;

  const baseSlot = ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(
      ["uint256", "uint256"],
      [proposalId, proposalsSlot]
    )
  );

  // GovernanceProposal packing:
  // slot 0: id
  // slot 1: category + status + creator
  const packedStatusSlot = ethers.toBeHex(BigInt(baseSlot) + 1n, 32);

  const currentPacked = await ethers.provider.getStorage(
    await vault.getAddress(),
    packedStatusSlot
  );

  let packed = BigInt(currentPacked);

  // status enum is packed at byte offset 1 from the right.
  // CLOSED = 3
  packed = (packed & ~(0xffn << 8n)) | (3n << 8n);

  await ethers.provider.send("hardhat_setStorageAt", [
    await vault.getAddress(),
    packedStatusSlot,
    ethers.toBeHex(packed, 32),
  ]);

  await expect(
    vault.connect(controller).linkProposalExecution(
      proposalId,
      888,
      ethers.id("second-op")
    )
  ).to.be.reverted;
});

  });

  describe("view helper coverage", function () {
  it("covers computeProposalHash and isSupportOpen", async function () {
    await vault.connect(alice).stake(MIN_STAKE);
    await increaseTime(30 * DAY);
    await vault.connect(alice).checkpoint(alice.address);

    const metadataHash = ethers.id("view-helper-meta");
    const metadataURI = "ipfs://view-helper";
    const nonce = 12345;

    const expectedHash = await vault.computeProposalHash(
      1,
      alice.address,
      metadataHash,
      metadataURI,
      nonce
    );

    const tx = await vault.connect(alice).createProposal(
      1,
      metadataHash,
      metadataURI,
      "view helper",
      7 * DAY,
      0,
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
      .find((e) => e && e.name === "GovernanceProposalCreated");

    const proposalId = event.args.id;

    expect(event.args.proposalHash).to.equal(expectedHash);
    expect(await vault.isSupportOpen(proposalId)).to.equal(true);
  });

  it("proposalIdsSupportedByUser returns supported proposal ids", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "supported-ids", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

  const ids = await vault.proposalIdsSupportedByUser(alice.address);

  expect(ids.length).to.equal(1);
  expect(ids[0]).to.equal(proposalId);
});

it("lotAge returns closed lot age after full unstake", async function () {
  await vault.connect(alice).stake(MIN_STAKE);

  await increaseTime(12 * DAY);

  await vault.connect(alice).requestUnstakeFromLots([0], [MIN_STAKE]);

  const age = await vault.lotAge(alice.address, 0);

  expect(age).to.be.closeTo(12 * DAY, 5);
});

it("previewClaimableRewards includes pending rewards above reward debt", async function () {
  await vault.connect(alice).stake(MIN_STAKE);
  await increaseTime(30 * DAY);
  await vault.connect(alice).checkpoint(alice.address);

  await vault.connect(bob).stake(MIN_STAKE);
  await increaseTime(10 * DAY);
  await vault.connect(bob).requestUnstakeFromLots([0], [MIN_STAKE]);
  await increaseTime(COOLDOWN + 1);
  await vault.connect(bob).withdraw([0]);

  const claimable = await vault.previewClaimableRewards(alice.address);

  expect(claimable).to.be.gt(0);
});

it("proposalByHash reverts for nonexistent proposal hash", async function () {
  await expect(
    vault.proposalByHash(ethers.id("does-not-exist"))
  ).to.be.reverted;
});

it("proposalIdsByCreator returns created proposal ids", async function () {
  await makeEligible(alice);

  const proposalId1 = await createProposal(alice, "creator-1", 1);

  await increaseTime(PROPOSAL_COOLDOWN + 1);

  const proposalId2 = await createProposal(alice, "creator-2", 2);

  const ids = await vault.proposalIdsByCreator(alice.address);

  expect(ids.length).to.equal(2);
  expect(ids[0]).to.equal(proposalId1);
  expect(ids[1]).to.equal(proposalId2);
});

it("proposalByHash returns created proposal", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "by-hash", 1);

  const proposal = await vault.proposal(proposalId);
  const byHash = await vault.proposalByHash(proposal.proposalHash);

  expect(byHash.id).to.equal(proposalId);
  expect(byHash.proposalHash).to.equal(proposal.proposalHash);
});

it("markProposalExecuted sets finalizedAt when proposal was support reached but not finalized", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "execute-unfinalized", 1);

  await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

  await vault.connect(controller).markProposalExecuted(proposalId);

  const proposal = await vault.proposal(proposalId);

  expect(proposal.status).to.equal(5);
  expect(proposal.finalizedAt).to.be.gt(0);
});

it("cancelProposal reverts when proposal is already cancelled", async function () {
  await makeEligible(alice);

  const proposalId = await createProposal(alice, "cancel-twice", 1);

  await vault.connect(controller).cancelProposal(proposalId);

  await expect(
    vault.connect(controller).cancelProposal(proposalId)
  ).to.be.reverted;
});

it("submitSignal stores signal and emits event", async function () {
  await makeEligible(alice);

  const signalHash = ethers.id("signal-hash");
  const metadataHash = ethers.id("signal-meta");
  const metadataURI = "ipfs://signal";

  await expect(
    vault.connect(alice).submitSignal(
      signalHash,
      metadataHash,
      metadataURI
    )
  ).to.emit(vault, "SignalSubmitted");

  const signal = await vault.signals(1);

  expect(signal.account).to.equal(alice.address);
  expect(signal.signalHash).to.equal(signalHash);
  expect(signal.metadataHash).to.equal(metadataHash);
  expect(signal.metadataURI).to.equal(metadataURI);
});

});

  describe("foreign token recovery edge cases", function () {
    it("blocks recovery of staking token", async function () {
      await expect(
        vault.connect(controller).recoverForeignToken(
          await token.getAddress(),
          controller.address,
          1
        )
      ).to.be.reverted;
    });

    it("only controller can recover foreign token", async function () {
      const MockERC20 = await ethers.getContractFactory("MockERC20");
      const foreign = await MockERC20.deploy("Foreign", "FRN");
      await foreign.waitForDeployment();

      await foreign.mint(await vault.getAddress(), parse("100"));

      await expect(
        vault.connect(attacker).recoverForeignToken(
          await foreign.getAddress(),
          attacker.address,
          parse("1")
        )
      ).to.be.reverted;

      await expect(
        vault.connect(controller).recoverForeignToken(
          await foreign.getAddress(),
          controller.address,
          parse("1")
        )
      ).to.not.be.reverted;
    });
  });
});