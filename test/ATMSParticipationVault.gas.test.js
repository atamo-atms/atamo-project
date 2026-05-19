const { ethers } = require("hardhat");

async function increaseTime(seconds) {
  await ethers.provider.send("evm_increaseTime", [seconds]);
  await ethers.provider.send("evm_mine");
}

describe("ATMSParticipationVault gas profiling — governance registry version", function () {
  let owner, controller, alice, bob;
  let token, vault;

  const DAY = 24 * 60 * 60;
  const parse = ethers.parseEther;

  const MIN_STAKE = parse("100000");
  const COOLDOWN = 7 * DAY;
  const SUPPORT_THRESHOLD = parse("100000");
  const PROPOSAL_COOLDOWN = 1 * DAY;

  async function deployFixture() {
    [owner, controller, alice, bob] = await ethers.getSigners();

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

    for (const u of [alice, bob]) {
      await token.mint(u.address, parse("10000000"));

      await token
        .connect(u)
        .approve(await vault.getAddress(), parse("10000000"));
    }
  }

  beforeEach(async function () {
    await deployFixture();
  });

  async function gasOf(txPromise) {
    const tx = await txPromise;
    const rc = await tx.wait();
    return rc.gasUsed;
  }

  async function logGas(label, gasUsed) {
    console.log(`${label}: ${gasUsed.toString()} gas`);
  }

  async function createLots(
    user,
    lotCount,
    amountPerLot = parse("100000"),
    daysBetween = 1
  ) {
    for (let i = 0; i < lotCount; i++) {
      await vault.connect(user).stake(amountPerLot);

      if (i !== lotCount - 1 && daysBetween > 0) {
        await increaseTime(daysBetween * DAY);
      }
    }
  }

  async function makeEligible(
    user,
    lotCount,
    amountPerLot = parse("100000")
  ) {
    await createLots(user, lotCount, amountPerLot, 1);

    await increaseTime(30 * DAY);

    await vault.connect(user).checkpoint(user.address);
  }

  async function createProposal(user, label, nonce) {
    const metadataURI = `ipfs://${label}`;
    const metadataHash = ethers.id(`${label}-metadata`);

    const tx = await vault.connect(user).createProposal(
      1,
      metadataHash,
      metadataURI,
      label,
      7 * DAY,
      0,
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

    return {
      proposalId: parsed.args.id,
      proposalHash: parsed.args.proposalHash,
      metadataHash,
      metadataURI,
    };
  }

  describe("stake gas", function () {
    it("profiles stake from 1 to 5 active lots", async function () {
      for (let existingLots = 0; existingLots < 5; existingLots++) {
        await deployFixture();

        if (existingLots > 0) {
          await createLots(alice, existingLots, parse("100000"), 0);
        }

        const gasUsed = await gasOf(
          vault.connect(alice).stake(parse("100000"))
        );

        await logGas(
          `stake with ${existingLots} existing active lots -> ${
            existingLots + 1
          } total`,
          gasUsed
        );
      }
    });
  });

  describe("checkpoint gas", function () {
    it("profiles checkpoint from 1 to 5 active matured lots", async function () {
      for (let lots = 1; lots <= 5; lots++) {
        await deployFixture();

        await makeEligible(alice, lots);

        const gasUsed = await gasOf(
          vault.connect(alice).checkpoint(alice.address)
        );

        await logGas(`checkpoint with ${lots} active matured lots`, gasUsed);
      }
    });
  });

  describe("createProposal gas", function () {
    it("profiles createProposal after maturity", async function () {
      await makeEligible(alice, 1);

      const metadataURI = "ipfs://gas-create-proposal";
      const metadataHash = ethers.id("gas-create-proposal-metadata");

      const gasUsed = await gasOf(
        vault.connect(alice).createProposal(
          1,
          metadataHash,
          metadataURI,
          "Gas create proposal",
          7 * DAY,
          0,
          1001
        )
      );

      await logGas("createProposal", gasUsed);
    });
  });

  describe("submitOrRefreshProposalSupport gas", function () {
    it("profiles first support submission from 1 to 5 active matured lots", async function () {
      for (let lots = 1; lots <= 5; lots++) {
        await deployFixture();

        await makeEligible(alice, lots);

        const { proposalId } = await createProposal(
          alice,
          `proposal-submit-${lots}`,
          2000 + lots
        );

        const gasUsed = await gasOf(
          vault.connect(alice).submitOrRefreshProposalSupport(proposalId)
        );

        await logGas(
          `submit support with ${lots} active matured lots`,
          gasUsed
        );
      }
    });

    it("profiles refresh support from 1 to 5 active matured lots", async function () {
      for (let lots = 1; lots <= 5; lots++) {
        await deployFixture();

        await makeEligible(alice, lots);

        const { proposalId } = await createProposal(
          alice,
          `proposal-refresh-${lots}`,
          3000 + lots
        );

        await vault.connect(alice).submitOrRefreshProposalSupport(proposalId);

        const gasUsed = await gasOf(
          vault.connect(alice).submitOrRefreshProposalSupport(proposalId)
        );

        await logGas(`refresh support with ${lots} active matured lots`, gasUsed);
      }
    });
  });

  describe("requestUnstakeFromLots gas", function () {
    it("profiles single-lot unstake at 1 to 5 active lots", async function () {
      for (let lots = 1; lots <= 5; lots++) {
        await deployFixture();

        await createLots(alice, lots, parse("100000"), 0);

        const amount = lots === 1 ? parse("100000") : parse("50000");

        const gasUsed = await gasOf(
          vault.connect(alice).requestUnstakeFromLots([0], [amount])
        );

        await logGas(
          `unstake from 1 lot with ${lots} active lots present`,
          gasUsed
        );
      }
    });

    it("profiles multi-lot unstake request counts from 2 to 5", async function () {
      for (let lots = 2; lots <= 5; lots++) {
        await deployFixture();

        await createLots(alice, lots, parse("100000"), 0);

        const lotIds = [];
        const amounts = [];

        for (let i = 0; i < lots - 1; i++) {
          lotIds.push(i);
          amounts.push(parse("50000"));
        }

        const gasUsed = await gasOf(
          vault.connect(alice).requestUnstakeFromLots(lotIds, amounts)
        );

        await logGas(
          `unstake request across ${lots - 1} lots with ${lots} active lots present`,
          gasUsed
        );
      }
    });
  });

  describe("withdraw gas", function () {
    it("profiles withdrawing 1 to 5 pending requests in one tx", async function () {
      for (let requestCount = 1; requestCount <= 5; requestCount++) {
        await deployFixture();

        await createLots(alice, requestCount, parse("100000"), 0);

        if (requestCount === 1) {
          await vault
            .connect(alice)
            .requestUnstakeFromLots([0], [parse("100000")]);
        } else {
          const lotIds = [];
          const amounts = [];

          for (let i = 0; i < requestCount; i++) {
            lotIds.push(i);
            amounts.push(parse("50000"));
          }

          await vault.connect(alice).requestUnstakeFromLots(lotIds, amounts);
        }

        await increaseTime(COOLDOWN + 1);

        const requestIds = [];

        for (let i = 0; i < requestCount; i++) {
          requestIds.push(i);
        }

        const gasUsed = await gasOf(
          vault.connect(alice).withdraw(requestIds)
        );

        await logGas(
          `withdraw ${requestCount} pending requests in one tx`,
          gasUsed
        );
      }
    });
  });

  describe("claimRewards gas", function () {
    it("profiles claimRewards with 1 to 5 active matured lots", async function () {
      for (let lots = 1; lots <= 5; lots++) {
        await deployFixture();

        await makeEligible(alice, lots);

        await vault.connect(bob).stake(parse("100000"));

        await increaseTime(10 * DAY);

        await vault
          .connect(bob)
          .requestUnstakeFromLots([0], [parse("100000")]);

        await increaseTime(COOLDOWN + 1);

        await vault.connect(bob).withdraw([0]);

        await vault.connect(alice).checkpoint(alice.address);

        const gasUsed = await gasOf(vault.connect(alice).claimRewards());

        await logGas(
          `claimRewards with ${lots} active matured lots`,
          gasUsed
        );
      }
    });
  });

  describe("combined practical flows", function () {
    it("profiles a realistic user flow at 1, 3, and 5 lots", async function () {
      for (const lots of [1, 3, 5]) {
        await deployFixture();

        await createLots(alice, lots, parse("100000"), 1);

        await increaseTime(30 * DAY);

        let gasUsed = await gasOf(
          vault.connect(alice).checkpoint(alice.address)
        );

        await logGas(`practical flow: checkpoint at ${lots} lots`, gasUsed);

        const { proposalId } = await createProposal(
          alice,
          `practical-${lots}`,
          4000 + lots
        );

        gasUsed = await gasOf(
          vault.connect(alice).submitOrRefreshProposalSupport(proposalId)
        );

        await logGas(
          `practical flow: first support at ${lots} lots`,
          gasUsed
        );

        gasUsed = await gasOf(
          vault.connect(alice).submitOrRefreshProposalSupport(proposalId)
        );

        await logGas(
          `practical flow: refresh support at ${lots} lots`,
          gasUsed
        );
      }
    });
  });
});