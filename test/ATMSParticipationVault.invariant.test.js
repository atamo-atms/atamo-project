const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ATMSParticipationVault invariant-style verification", function () {
  let owner, controller, users;
  let token, vault;

  const DAY = 24 * 60 * 60;
  const parse = ethers.parseEther;

  const MIN_STAKE = parse("100000");
  const COOLDOWN = 7 * DAY;
  const SUPPORT_THRESHOLD = parse("100000");
  const PROPOSAL_COOLDOWN = 1 * DAY;
  const MAX_ACTIVE_LOTS = 5;

  async function increaseTime(seconds) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine");
  }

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

    for (const u of users.slice(0, 8)) {
      await token.mint(u.address, parse("1000000000"));
      await token.connect(u).approve(await vault.getAddress(), parse("1000000000"));
    }
  }

  beforeEach(async function () {
    await deployFixture();
  });

  async function createProposal(user, label, nonce, customThreshold = 0) {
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

  async function sumOpenLots(account) {
    const count = Number(await vault.lotCount(account.address));
    let total = 0n;

    for (let i = 0; i < count; i++) {
      const lot = await vault.stakeLots(account.address, i);
      total += BigInt(lot.remainingAmount);
    }

    return total;
  }

  async function sumPendingGross(account) {
    const count = Number(await vault.pendingRequestCount(account.address));
    let total = 0n;

    for (let i = 0; i < count; i++) {
      const req = await vault.pendingRequests(account.address, i);

      if (!req.withdrawn) {
        total += BigInt(req.grossAmount);
      }
    }

    return total;
  }

  async function sumPendingNet(account) {
    const count = Number(await vault.pendingRequestCount(account.address));
    let total = 0n;

    for (let i = 0; i < count; i++) {
      const req = await vault.pendingRequests(account.address, i);

      if (!req.withdrawn) {
        total += BigInt(req.grossAmount) - BigInt(req.penaltyAmount);
      }
    }

    return total;
  }

  async function assertAccountInvariants(account) {
    const activeStake = await vault.activeStake(account.address);
    const openLots = await sumOpenLots(account);
    const pendingGross = await sumPendingGross(account);
    const pendingBalance = await vault.pendingWithdrawalBalance(account.address);
    const activeLots = await vault.activeLotCount(account.address);

    expect(activeStake).to.equal(openLots);
    expect(pendingBalance).to.equal(pendingGross);
    expect(activeLots).to.be.lte(MAX_ACTIVE_LOTS);
    expect(await vault.matureActiveStake(account.address)).to.be.lte(activeStake);

    const shares = await vault.currentRewardShares(account.address);
    expect(shares).to.be.lte((activeStake * 12000n) / 10000n);

    expect(await sumPendingNet(account)).to.be.lte(pendingGross);
  }

  async function assertGlobalInvariants(testUsers) {
    let sumActive = 0n;
    let sumPending = 0n;

    for (const u of testUsers) {
      await assertAccountInvariants(u);
      sumActive += await vault.activeStake(u.address);
      sumPending += await vault.pendingWithdrawalBalance(u.address);
    }

    expect(await vault.totalActiveStaked()).to.equal(sumActive);

    const vaultBal = await token.balanceOf(await vault.getAddress());
    const rewardPool = await vault.rewardPoolBalance();

    expect(vaultBal).to.be.gte(sumActive + sumPending + rewardPool);
  }

  function rand(seed) {
    let x = BigInt(seed);

    return () => {
      x ^= x << 13n;
      x ^= x >> 7n;
      x ^= x << 17n;
      return x & ((1n << 63n) - 1n);
    };
  }

  function randInt(next, min, max) {
    return Number(next() % BigInt(max - min + 1)) + min;
  }

  function amountTokens(n) {
    return parse(String(n));
  }

  async function randomStake(user, next) {
    const activeLots = await vault.activeLotCount(user.address);

    if (activeLots >= MAX_ACTIVE_LOTS) {
      await expect(
        vault.connect(user).stake(amountTokens(randInt(next, 50000, 200000)))
      ).to.be.reverted;

      return;
    }

    await vault.connect(user).stake(amountTokens(randInt(next, 50000, 300000)));
  }

  async function randomUnstake(user, next) {
    const count = Number(await vault.lotCount(user.address));
    const open = [];

    for (let i = 0; i < count; i++) {
      const lot = await vault.stakeLots(user.address, i);

      if (lot.remainingAmount > 0n) {
        open.push({
          id: i,
          amount: lot.remainingAmount,
        });
      }
    }

    if (open.length === 0) return;

    const pick = open[randInt(next, 0, open.length - 1)];
    const full = randInt(next, 1, 100) <= 30;
    const amount = full ? pick.amount : pick.amount / 2n || pick.amount;

    try {
      await vault.connect(user).requestUnstakeFromLots([pick.id], [amount]);
    } catch (_) {}
  }

  async function randomWithdraw(user) {
    const count = Number(await vault.pendingRequestCount(user.address));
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

  it("preserves staking and reward accounting invariants through random state transitions", async function () {
    const testUsers = users.slice(0, 6);
    const next = rand(777777);

    for (let step = 0; step < 120; step++) {
      const user = testUsers[randInt(next, 0, testUsers.length - 1)];
      const action = randInt(next, 1, 7);

      if (action === 1 || action === 2) {
        await randomStake(user, next);
      } else if (action === 3) {
        await randomUnstake(user, next);
      } else if (action === 4) {
        await increaseTime(randInt(next, 1, 15) * DAY);
      } else if (action === 5) {
        await randomWithdraw(user);
      } else if (action === 6) {
        await vault.connect(user).checkpoint(user.address);
      } else {
        try {
          await vault.connect(user).claimRewards();
        } catch (_) {}
      }

      await assertGlobalInvariants(testUsers);
    }
  });

  it("preserves proposal support invariants across random stake changes and refreshes", async function () {
    const testUsers = users.slice(0, 5);

    for (const u of testUsers) {
      await vault.connect(u).stake(MIN_STAKE);
    }

    await increaseTime(30 * DAY);

    for (const u of testUsers) {
      await vault.connect(u).checkpoint(u.address);
    }

    const proposalId = await createProposal(testUsers[0], "invariant-support", 1);

    const next = rand(888888);

    for (let step = 0; step < 60; step++) {
      const user = testUsers[randInt(next, 0, testUsers.length - 1)];
      const action = randInt(next, 1, 5);

      if (action === 1) {
        try {
          await vault.connect(user).submitOrRefreshProposalSupport(proposalId);
        } catch (_) {}
      } else if (action === 2) {
        await randomStake(user, next);
        await increaseTime(30 * DAY);
        await vault.connect(user).checkpoint(user.address);
      } else if (action === 3) {
        await randomUnstake(user, next);
        await vault.connect(user).checkpoint(user.address);
      } else if (action === 4) {
        await vault.connect(controller).cancelProposal(proposalId);

        await expect(
          vault.connect(user).submitOrRefreshProposalSupport(proposalId)
        ).to.be.reverted;

        break;
      } else {
        await increaseTime(randInt(next, 1, 3) * DAY);
      }

      const proposal = await vault.proposal(proposalId);

      let expectedSupport = 0n;
      let expectedSupporters = 0;

      for (const u of testUsers) {
        const pos = await vault.supportOf(proposalId, u.address);

        if (pos.exists) {
          expectedSupport += pos.supportWeight;
          expectedSupporters++;
        }
      }

      expect(proposal.supportWeight).to.equal(expectedSupport);
      expect(proposal.supporterCount).to.equal(expectedSupporters);
    }
  });

  it("proves reward pool cannot be claimed beyond available balance", async function () {
    const stakerA = users[0];
    const stakerB = users[1];
    const earlyExit = users[2];

    await vault.connect(stakerA).stake(MIN_STAKE);
    await vault.connect(stakerB).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(stakerA).checkpoint(stakerA.address);
    await vault.connect(stakerB).checkpoint(stakerB.address);

    await vault.connect(earlyExit).stake(MIN_STAKE);

    await increaseTime(10 * DAY);

    await vault.connect(earlyExit).requestUnstakeFromLots([0], [MIN_STAKE]);

    await increaseTime(COOLDOWN + 1);

    await vault.connect(earlyExit).withdraw([0]);

    await vault.connect(stakerA).checkpoint(stakerA.address);
    await vault.connect(stakerB).checkpoint(stakerB.address);

    const poolBefore = await vault.rewardPoolBalance();

    const claimA = await vault.previewClaimableRewards(stakerA.address);
    const claimB = await vault.previewClaimableRewards(stakerB.address);

    expect(claimA + claimB).to.be.lte(poolBefore);

    await vault.connect(stakerA).claimRewards();
    await vault.connect(stakerB).claimRewards();

    expect(await vault.rewardPoolBalance()).to.be.lte(poolBefore);

    await expect(vault.connect(stakerA).claimRewards()).to.be.reverted;
    await expect(vault.connect(stakerB).claimRewards()).to.be.reverted;
  });
});