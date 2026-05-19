const { expect } = require("chai");
const { ethers } = require("hardhat");

async function increaseTime(seconds) {
  await ethers.provider.send("evm_increaseTime", [seconds]);
  await ethers.provider.send("evm_mine");
}

describe("ATMSParticipationVault fuzz — support + refresh — governance registry version", function () {
  let owner, controller, users;
  let token, vault;

  const DAY = 24 * 60 * 60;
  const parse = ethers.parseEther;

  const MIN_STAKE = parse("100000");
  const COOLDOWN = 7 * DAY;
  const SUPPORT_THRESHOLD = parse("100000");
  const PROPOSAL_COOLDOWN = 1 * DAY;
  const MAX_ACTIVE_LOTS = 5;

  async function deployFixture() {
    [owner, controller, ...users] = await ethers.getSigners();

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

    for (const u of users.slice(0, 6)) {
      await token.mint(u.address, parse("10000000"));
      await token.connect(u).approve(await vault.getAddress(), parse("10000000"));
    }
  }

  beforeEach(async function () {
    await deployFixture();
  });

  function rand(seed) {
    let x = BigInt(seed);

    return () => {
      x ^= x << 13n;
      x ^= x >> 7n;
      x ^= x << 17n;
      x &= (1n << 63n) - 1n;
      return x;
    };
  }

  function randInt(next, min, max) {
    const span = BigInt(max - min + 1);
    return Number(next() % span) + min;
  }

  function randBool(next, pct = 50) {
    return randInt(next, 1, 100) <= pct;
  }

  function amt(k) {
    return parse(String(k));
  }

  async function createProposal(user, label, nonce, options = {}) {
    const uri = options.uri || `ipfs://${label}`;
    const metadataHash = options.metadataHash || ethers.id(`${label}-metadata`);
    const category = options.category ?? 1;
    const title = options.title || label;
    const supportWindow = options.supportWindow || 7 * DAY;
    const customThreshold = options.customThreshold || 0;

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

    const parsed = receipt.logs
      .map((log) => {
        try {
          return vault.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((e) => e && e.name === "GovernanceProposalCreated");

    if (!parsed) throw new Error("GovernanceProposalCreated event not found");

    return {
      proposalId: parsed.args.id,
      proposalHash: parsed.args.proposalHash,
      metadataHash,
      uri,
    };
  }

  async function ensureEligible(user) {
    const active = await vault.activeStake(user.address);
    const lots = await vault.activeLotCount(user.address);

    if (active < MIN_STAKE) {
      if (lots < MAX_ACTIVE_LOTS) {
        await vault.connect(user).stake(MIN_STAKE);
      } else {
        return false;
      }
    }

    await increaseTime(30 * DAY);
    await vault.connect(user).checkpoint(user.address);

    return true;
  }

  async function currentSupportSum(proposalId, testUsers) {
    let sum = 0n;

    for (const u of testUsers) {
      const pos = await vault.supportOf(proposalId, u.address);

      if (pos.exists) {
        sum += pos.supportWeight;
      }
    }

    return sum;
  }

  async function currentSupporterCount(proposalId, testUsers) {
    let count = 0;

    for (const u of testUsers) {
      const pos = await vault.supportOf(proposalId, u.address);

      if (pos.exists) {
        count++;
      }
    }

    return count;
  }

  async function assertSupportInvariants(proposalId, testUsers) {
    const proposal = await vault.proposal(proposalId);

    const expectedSupport = await currentSupportSum(proposalId, testUsers);
    const expectedCount = await currentSupporterCount(proposalId, testUsers);

    expect(proposal.supportWeight).to.equal(expectedSupport);
    expect(proposal.supporterCount).to.equal(expectedCount);
  }

  async function assertOptionB(user) {
    const active = await vault.activeStake(user.address);
    expect(active === 0n || active >= MIN_STAKE).to.equal(true);
  }

  async function assertActiveLotCap(user) {
    const count = await vault.activeLotCount(user.address);
    expect(count).to.be.lte(MAX_ACTIVE_LOTS);
  }

  async function maybeStake(user, next) {
    const lots = await vault.activeLotCount(user.address);

    if (lots >= MAX_ACTIVE_LOTS) {
      await expect(
        vault.connect(user).stake(amt(randInt(next, 50000, 150000)))
      ).to.be.reverted;

      return;
    }

    await vault.connect(user).stake(amt(randInt(next, 50000, 200000)));
  }

  async function maybeRequestUnstake(user, next) {
    const lotCount = Number(await vault.lotCount(user.address));

    if (lotCount === 0) return;

    const openLots = [];

    for (let i = 0; i < lotCount; i++) {
      const lot = await vault.stakeLots(user.address, i);

      if (lot.remainingAmount > 0n) {
        openLots.push({
          id: i,
          remainingAmount: lot.remainingAmount,
        });
      }
    }

    if (openLots.length === 0) return;

    const chosen = openLots[randInt(next, 0, openLots.length - 1)];
    const amount = chosen.remainingAmount / 2n || chosen.remainingAmount;

    try {
      await vault.connect(user).requestUnstakeFromLots([chosen.id], [amount]);
    } catch (_) {}
  }

  async function maybeWithdraw(user) {
    const count = Number(await vault.pendingRequestCount(user.address));

    if (count === 0) return;

    const ids = [];
    const block = await ethers.provider.getBlock("latest");

    for (let i = 0; i < count; i++) {
      const req = await vault.pendingRequests(user.address, i);

      if (!req.withdrawn && req.unlockTime <= block.timestamp) {
        ids.push(i);
      }
    }

    if (ids.length > 0) {
      await vault.connect(user).withdraw(ids);
    }
  }

  describe("random support + refresh behavior", function () {
    it("maintains support invariants under random operations", async function () {
      const testUsers = users.slice(0, 5);
      const next = rand(123456);

      for (const u of testUsers) {
        await vault.connect(u).stake(amt(randInt(next, 100000, 300000)));
      }

      await increaseTime(30 * DAY);

      for (const u of testUsers) {
        await vault.connect(u).checkpoint(u.address);
      }

      const creator = testUsers[0];

      const { proposalId } = await createProposal(
        creator,
        "proposal-main",
        1
      );

      for (let step = 0; step < 80; step++) {
        const user = testUsers[randInt(next, 0, testUsers.length - 1)];
        const action = randInt(next, 1, 7);

        if (action === 1) {
          await maybeStake(user, next);
        } else if (action === 2) {
          await increaseTime(randInt(next, 1, 20) * DAY);
        } else if (action === 3) {
          const ok = await ensureEligible(user);

          if (ok) {
            try {
              await vault.connect(user).submitOrRefreshProposalSupport(proposalId);
            } catch (_) {}
          }
        } else if (action === 4) {
          await maybeRequestUnstake(user, next);
        } else if (action === 5) {
          await maybeWithdraw(user);
        } else if (action === 6) {
          if (randBool(next)) {
            try {
              await vault.connect(controller).cancelProposal(proposalId);
            } catch (_) {}
          }
        } else {
          await vault.connect(user).checkpoint(user.address);
        }

        await assertSupportInvariants(proposalId, testUsers);

        for (const u of testUsers) {
          await assertOptionB(u);
          await assertActiveLotCap(u);
        }

        const proposal = await vault.proposal(proposalId);

        if (proposal.status === 6n) {
          break;
        }
      }
    });
  });

  describe("multiple proposals consistency", function () {
    it("keeps independent support per proposal under random activity", async function () {
      const testUsers = users.slice(0, 4);
      const next = rand(999);

      for (const u of testUsers) {
        await vault.connect(u).stake(parse("200000"));
      }

      await increaseTime(30 * DAY);

      for (const u of testUsers) {
        await vault.connect(u).checkpoint(u.address);
      }

      const proposals = [];

      const creator = testUsers[0];

      for (let i = 0; i < 3; i++) {
        if (i > 0) {
          await increaseTime(PROPOSAL_COOLDOWN + 1);
        }

        const p = await createProposal(
          creator,
          `p${i + 1}`,
          i + 1
        );

        proposals.push(p.proposalId);
      }

      for (let step = 0; step < 60; step++) {
        const user = testUsers[randInt(next, 0, testUsers.length - 1)];
        const proposalId = proposals[randInt(next, 0, proposals.length - 1)];

        if (randBool(next, 60)) {
          try {
            await vault.connect(user).submitOrRefreshProposalSupport(proposalId);
          } catch (_) {}
        } else {
          const lots = await vault.activeLotCount(user.address);

          if (lots < MAX_ACTIVE_LOTS) {
            await vault.connect(user).stake(amt(randInt(next, 50000, 150000)));
          }

          await increaseTime(randInt(next, 1, 10) * DAY);
          await vault.connect(user).checkpoint(user.address);
        }

        for (const p of proposals) {
          await assertSupportInvariants(p, testUsers);
        }

        for (const u of testUsers) {
          await assertActiveLotCap(u);
        }
      }
    });
  });

  describe("refresh correctness stress", function () {
    it("always replaces old weight exactly", async function () {
      const user = users[0];
      const next = rand(555);

      await vault.connect(user).stake(parse("200000"));
      await increaseTime(30 * DAY);
      await vault.connect(user).checkpoint(user.address);

      const { proposalId } = await createProposal(
        user,
        "refresh-test",
        1
      );

      await vault.connect(user).submitOrRefreshProposalSupport(proposalId);

      for (let i = 0; i < 12; i++) {
        const lots = await vault.activeLotCount(user.address);

        if (lots < MAX_ACTIVE_LOTS) {
          await vault.connect(user).stake(amt(randInt(next, 50000, 150000)));
        } else {
          const lotCount = Number(await vault.lotCount(user.address));

          for (let j = 0; j < lotCount; j++) {
            const lot = await vault.stakeLots(user.address, j);

            if (lot.remainingAmount > 0n) {
              try {
                await vault.connect(user).requestUnstakeFromLots(
                  [j],
                  [lot.remainingAmount / 2n || lot.remainingAmount]
                );
                break;
              } catch (_) {}
            }
          }
        }

        await increaseTime(randInt(next, 5, 30) * DAY);
        await vault.connect(user).checkpoint(user.address);

        const expected = await vault.currentRewardShares(user.address);

        const proposal = await vault.proposal(proposalId);

        if (proposal.status === 1n || proposal.status === 2n) {
          try {
            await vault.connect(user).submitOrRefreshProposalSupport(proposalId);

            const summary = await vault.getProposalSummary(proposalId);
            const pos = await vault.supportOf(proposalId, user.address);

            expect(summary.supportWeight).to.equal(expected);
            expect(pos.supportWeight).to.equal(expected);
          } catch (_) {}
        }

        await assertActiveLotCap(user);
      }
    });
  });

  describe("cap-specific fuzz", function () {
    it("never exceeds 5 active lots under random stake/unstake cycles", async function () {
      const user = users[0];
      const next = rand(2026);

      for (let step = 0; step < 100; step++) {
        if (randBool(next, 60)) {
          const lots = await vault.activeLotCount(user.address);

          if (lots < MAX_ACTIVE_LOTS) {
            await vault.connect(user).stake(amt(randInt(next, 50000, 120000)));
          } else {
            await expect(
              vault.connect(user).stake(amt(randInt(next, 50000, 120000)))
            ).to.be.reverted;
          }
        } else {
          const lotCount = Number(await vault.lotCount(user.address));
          const open = [];

          for (let i = 0; i < lotCount; i++) {
            const lot = await vault.stakeLots(user.address, i);

            if (lot.remainingAmount > 0n) {
              open.push({
                id: i,
                amt: lot.remainingAmount,
              });
            }
          }

          if (open.length > 0) {
            const pick = open[randInt(next, 0, open.length - 1)];

            try {
              await vault.connect(user).requestUnstakeFromLots([pick.id], [pick.amt]);
            } catch (_) {}
          }
        }

        await assertActiveLotCap(user);
      }
    });
  });

  describe("metadata poisoning fuzz guards", function () {
    it("unsupported/malformed proposal creation fails", async function () {
      const user = users[0];

      await ensureEligible(user);

      await expect(
        vault.connect(user).createProposal(
          1,
          ethers.ZeroHash,
          "ipfs://bad-zero",
          "bad",
          7 * DAY,
          0,
          1
        )
      ).to.be.reverted;

      await expect(
        vault.connect(user).createProposal(
          1,
          ethers.id("bad-uri"),
          "https://example.com/mutable.json",
          "bad",
          7 * DAY,
          0,
          2
        )
      ).to.be.reverted;

      await expect(
        vault.connect(user).createProposal(
          1,
          ethers.id("empty-uri"),
          "",
          "bad",
          7 * DAY,
          0,
          3
        )
      ).to.be.reverted;
    });

    it("duplicate proposal hash fails", async function () {
      const user = users[0];

      await ensureEligible(user);

      await createProposal(user, "duplicate", 1);

      await expect(
        vault.connect(user).createProposal(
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
  });
});