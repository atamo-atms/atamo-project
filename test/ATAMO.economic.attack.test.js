const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ATAMO economic attack modeling", function () {
  let owner, controller, whale, honest, late, farmer, small1, small2;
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
    [owner, controller, whale, honest, late, farmer, small1, small2] =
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

    for (const u of [whale, honest, late, farmer, small1, small2]) {
      await token.mint(u.address, parse("1000000000"));

      await token
        .connect(u)
        .approve(await vault.getAddress(), parse("1000000000"));
    }
  });

  async function causePenalty(user, amount = MIN_STAKE, ageDays = 10) {
    await vault.connect(user).stake(amount);

    await increaseTime(ageDays * DAY);

    await vault
      .connect(user)
      .requestUnstakeFromLots([0], [amount]);

    await increaseTime(COOLDOWN + 1);

    await vault.connect(user).withdraw([0]);
  }

  async function createProposal(
    user,
    label,
    nonce,
    customThreshold = 0,
    supportWindow = 7 * DAY
  ) {
    const metadataURI = `ipfs://${label}`;
    const metadataHash = ethers.id(`${label}-meta`);

    const tx = await vault.connect(user).createProposal(
      1,
      metadataHash,
      metadataURI,
      label,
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

    if (!parsed) {
      throw new Error("GovernanceProposalCreated event not found");
    }

    return parsed.args.id;
  }

  it("late entrant should not capture rewards generated before becoming eligible", async function () {
    await vault.connect(honest).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(honest).checkpoint(honest.address);

    await causePenalty(farmer, MIN_STAKE, 10);

    await vault.connect(honest).checkpoint(honest.address);

    expect(
      await vault.previewClaimableRewards(honest.address)
    ).to.be.gt(0);

    await vault.connect(late).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(late).checkpoint(late.address);

    expect(
      await vault.previewClaimableRewards(late.address)
    ).to.equal(0);
  });

  it("whale receives more rewards but remains bounded by configured share curve", async function () {
    await vault.connect(whale).stake(parse("1000000"));

    await vault.connect(honest).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(whale).checkpoint(whale.address);

    await vault.connect(honest).checkpoint(honest.address);

    const whaleShares =
      await vault.currentRewardShares(whale.address);

    const honestShares =
      await vault.currentRewardShares(honest.address);

    expect(whaleShares).to.be.gt(honestShares);

    expect(whaleShares).to.be.lte(
      (parse("1000000") * 12000n) / 10000n
    );
  });

  it("reward farming loop cannot claim without penalty-funded rewards", async function () {
    await vault.connect(farmer).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(farmer).checkpoint(farmer.address);

    await expect(
      vault.connect(farmer).claimRewards()
    ).to.be.reverted;
  });

  it("small users sharing rewards remain pro-rata and cannot overclaim reward pool", async function () {
    await vault.connect(small1).stake(MIN_STAKE);

    await vault.connect(small2).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(small1).checkpoint(small1.address);

    await vault.connect(small2).checkpoint(small2.address);

    await causePenalty(farmer, MIN_STAKE, 10);

    await vault.connect(small1).checkpoint(small1.address);

    await vault.connect(small2).checkpoint(small2.address);

    const pool = await vault.rewardPoolBalance();

    const c1 =
      await vault.previewClaimableRewards(small1.address);

    const c2 =
      await vault.previewClaimableRewards(small2.address);

    expect(c1 + c2).to.be.lte(pool);

    await vault.connect(small1).claimRewards();

    await vault.connect(small2).claimRewards();

    await expect(
      vault.connect(small1).claimRewards()
    ).to.be.reverted;

    await expect(
      vault.connect(small2).claimRewards()
    ).to.be.reverted;
  });

  it("support timing strategy cannot inflate supporter count by repeated refresh", async function () {
    await vault.connect(honest).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(honest).checkpoint(honest.address);

    const proposalId = await createProposal(
      honest,
      "economic-support",
      1
    );

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    const summary =
      await vault.getProposalSummary(proposalId);

    expect(summary.supporterCount).to.equal(1);
  });

  it("support weight updates dynamically with stake changes", async function () {
    await vault.connect(honest).stake(parse("200000"));

    await increaseTime(30 * DAY);

    await vault.connect(honest).checkpoint(honest.address);

    const proposalId = await createProposal(
      honest,
      "dynamic-support",
      2
    );

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    let summary =
      await vault.getProposalSummary(proposalId);

    const initialWeight = summary.supportWeight;

    await vault
      .connect(honest)
      .requestUnstakeFromLots([0], [parse("50000")]);

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    summary =
      await vault.getProposalSummary(proposalId);

    expect(summary.supportWeight).to.be.lt(initialWeight);
  });

  it("proposal finalizes as rejected below threshold after support window ends", async function () {
    await vault.connect(honest).stake(MIN_STAKE);

    await increaseTime(30 * DAY);

    await vault.connect(honest).checkpoint(honest.address);

    const proposalId = await createProposal(
      honest,
      "below-threshold",
      3,
      parse("999999999")
    );

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    await increaseTime(8 * DAY);

    await expect(
      vault.finalizeProposal(proposalId)
    ).to.not.be.reverted;

    const proposal = await vault.proposal(proposalId);

    expect(proposal.status).to.equal(8);
    expect(proposal.finalizedAt).to.be.gt(0);
  });

  it("proposal finalizes once threshold is reached", async function () {
    await vault.connect(honest).stake(parse("100000"));
    await vault.connect(whale).stake(parse("200000"));

    await increaseTime(30 * DAY);

    await vault.connect(honest).checkpoint(honest.address);
    await vault.connect(whale).checkpoint(whale.address);

    const proposalId = await createProposal(
      honest,
      "finalizable",
      4
    );

    await vault
      .connect(honest)
      .submitOrRefreshProposalSupport(proposalId);

    await vault
      .connect(whale)
      .submitOrRefreshProposalSupport(proposalId);

    await expect(
      vault.finalizeProposal(proposalId)
    ).to.not.be.reverted;

    const proposal = await vault.proposal(proposalId);

    expect(proposal.finalizedAt).to.be.gt(0);
    expect(proposal.status).to.equal(3);
  });
});