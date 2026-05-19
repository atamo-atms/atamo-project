const { expect } = require("chai");
const { ethers, upgrades, network } = require("hardhat");

describe("SecureToken", function () {
  let timelock, attacker, recipient, implementationUser, token;

  const MAX_SUPPLY = ethers.parseEther("200000000");
  const PROPOSAL_DELAY = 2 * 24 * 60 * 60;
  const PROPOSAL_EXPIRY = 30 * 24 * 60 * 60;

  async function increaseTime(seconds) {
    await network.provider.send("evm_increaseTime", [seconds]);
    await network.provider.send("evm_mine");
  }

  function commitFor(implementation, secret, nonce) {
    return ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ["address", "string", "uint256"],
        [implementation, secret, nonce]
      )
    );
  }

  beforeEach(async function () {
    [, timelock, attacker, recipient, implementationUser] =
      await ethers.getSigners();

    const SecureToken = await ethers.getContractFactory("SecureToken");

    token = await upgrades.deployProxy(
      SecureToken,
      [timelock.address],
      {
        initializer: "initialize",
        kind: "uups",
      }
    );

    await token.waitForDeployment();
  });

  describe("initialize", function () {
    it("sets token identity, owner, timelock, and initial supply", async function () {
      expect(await token.name()).to.equal("ATAMO");
      expect(await token.symbol()).to.equal("ATMS");
      expect(await token.decimals()).to.equal(18);
      expect(await token.owner()).to.equal(timelock.address);
      expect(await token.timelock()).to.equal(timelock.address);
      expect(await token.totalSupply()).to.equal(0);
      expect(await token.paused()).to.equal(false);
      expect(await token.upgradeApproved()).to.equal(false);
      expect(await token.approvedUpgradeImplementation()).to.equal(ethers.ZeroAddress);
    });

    it("rejects zero timelock", async function () {
      const SecureToken = await ethers.getContractFactory("SecureToken");

      await expect(
        upgrades.deployProxy(
          SecureToken,
          [ethers.ZeroAddress],
          {
            initializer: "initialize",
            kind: "uups",
          }
        )
      ).to.be.revertedWith("Timelock zero");
    });

    it("cannot initialize twice", async function () {
      await expect(
        token.initialize(timelock.address)
      ).to.be.reverted;
    });
  });

  describe("timelock-only access", function () {
    it("blocks non-timelock from minting", async function () {
      await expect(
        token
          .connect(attacker)
          .mintByTimelock(recipient.address, ethers.parseEther("1"))
      ).to.be.revertedWith("Not timelock");
    });

    it("blocks non-timelock from pause/unpause", async function () {
      await expect(token.connect(attacker).pause()).to.be.revertedWith("Not timelock");
      await expect(token.connect(attacker).unpause()).to.be.revertedWith("Not timelock");
    });

    it("blocks non-timelock from upgrade request/approval", async function () {
      const commitHash = ethers.keccak256(ethers.toUtf8Bytes("commit"));

      await expect(
        token.connect(attacker).requestUpgrade(commitHash)
      ).to.be.revertedWith("Not timelock");

      await expect(
        token.connect(attacker).approveUpgrade(implementationUser.address, "secret", 0)
      ).to.be.revertedWith("Not timelock");
    });
  });

  describe("minting", function () {
    it("allows timelock to mint", async function () {
      const amount = ethers.parseEther("1000");

      await expect(
        token.connect(timelock).mintByTimelock(recipient.address, amount)
      ).to.changeTokenBalance(token, recipient, amount);

      expect(await token.totalSupply()).to.equal(amount);
    });

    it("allows minting exactly to max supply", async function () {
      await token.connect(timelock).mintByTimelock(recipient.address, MAX_SUPPLY);
      expect(await token.totalSupply()).to.equal(MAX_SUPPLY);
    });

    it("rejects minting above max supply", async function () {
      await token.connect(timelock).mintByTimelock(recipient.address, MAX_SUPPLY);

      await expect(
        token.connect(timelock).mintByTimelock(recipient.address, 1)
      ).to.be.revertedWith("Max supply exceeded");
    });

    it("rejects minting while paused", async function () {
      await token.connect(timelock).pause();

      await expect(
        token.connect(timelock).mintByTimelock(recipient.address, ethers.parseEther("1"))
      ).to.be.reverted;
    });
  });

  describe("pause", function () {
    it("allows timelock to pause and unpause", async function () {
      await expect(
        token.connect(timelock).pause()
      ).to.emit(token, "Paused").withArgs(timelock.address);

      expect(await token.paused()).to.equal(true);

      await expect(
        token.connect(timelock).unpause()
      ).to.emit(token, "Unpaused").withArgs(timelock.address);

      expect(await token.paused()).to.equal(false);
    });

    it("pause blocks minting but does not block normal transfers in current token design", async function () {
      await token.connect(timelock).mintByTimelock(
        recipient.address,
        ethers.parseEther("100")
      );

      await token.connect(timelock).pause();

      await expect(
        token.connect(timelock).mintByTimelock(
          recipient.address,
          ethers.parseEther("1")
        )
      ).to.be.reverted;

      await expect(
        token.connect(recipient).transfer(attacker.address, ethers.parseEther("1"))
      ).to.changeTokenBalances(
        token,
        [recipient, attacker],
        [-ethers.parseEther("1"), ethers.parseEther("1")]
      );

      await token.connect(timelock).unpause();
      expect(await token.paused()).to.equal(false);
    });
  });

  describe("upgrade commit lifecycle", function () {
    it("starts clean", async function () {
      expect(await token.lastUpgradeCommitHash()).to.equal(ethers.ZeroHash);
      expect(await token.lastUpgradeRequestTimestamp()).to.equal(0);
      expect(await token.upgradeNonce()).to.equal(0);
      expect(await token.upgradeApproved()).to.equal(false);
      expect(await token.approvedUpgradeImplementation()).to.equal(ethers.ZeroAddress);
    });

    it("rejects zero commit request", async function () {
      await expect(
        token.connect(timelock).requestUpgrade(ethers.ZeroHash)
      ).to.be.revertedWith("Commit zero");
    });

    it("allows requestUpgrade", async function () {
      const commitHash = ethers.keccak256(ethers.toUtf8Bytes("commit"));

      await expect(
        token.connect(timelock).requestUpgrade(commitHash)
      ).to.emit(token, "UpgradeRequested").withArgs(commitHash, 0);

      expect(await token.lastUpgradeCommitHash()).to.equal(commitHash);
      expect(await token.lastUpgradeRequestTimestamp()).to.be.gt(0);
    });

    it("rejects second request while pending", async function () {
      const commitHash = ethers.keccak256(ethers.toUtf8Bytes("commit"));

      await token.connect(timelock).requestUpgrade(commitHash);

      await expect(
        token.connect(timelock).requestUpgrade(commitHash)
      ).to.be.revertedWith("Upgrade already pending");
    });

    it("rejects approveUpgrade with no pending request", async function () {
      await expect(
        token.connect(timelock).approveUpgrade(
          implementationUser.address,
          "secret",
          0
        )
      ).to.be.revertedWith("No upgrade pending");
    });

    it("rejects approveUpgrade with zero implementation", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);

      await expect(
        token.connect(timelock).approveUpgrade(
          ethers.ZeroAddress,
          "secret",
          0
        )
      ).to.be.revertedWith("Implementation zero");
    });

    it("rejects approveUpgrade with bad nonce", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);

      await expect(
        token.connect(timelock).approveUpgrade(implementationUser.address, "secret", 1)
      ).to.be.revertedWith("Bad nonce");
    });

    it("rejects approveUpgrade with commit mismatch", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);

      await expect(
        token.connect(timelock).approveUpgrade(implementationUser.address, "wrong", 0)
      ).to.be.revertedWith("Commit mismatch");
    });

    it("rejects approveUpgrade too early", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);

      await expect(
        token.connect(timelock).approveUpgrade(implementationUser.address, "secret", 0)
      ).to.be.revertedWith("Timing invalid");
    });

    it("rejects approveUpgrade after expiry", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_EXPIRY + 1);

      await expect(
        token.connect(timelock).approveUpgrade(implementationUser.address, "secret", 0)
      ).to.be.revertedWith("Timing invalid");
    });

    it("approves inside valid window and records approved implementation", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);

      await expect(
        token.connect(timelock).approveUpgrade(implementationUser.address, "secret", 0)
      ).to.emit(token, "UpgradeApproved").withArgs(implementationUser.address);

      expect(await token.lastUpgradeCommitHash()).to.equal(ethers.ZeroHash);
      expect(await token.lastUpgradeRequestTimestamp()).to.equal(0);
      expect(await token.upgradeNonce()).to.equal(1);
      expect(await token.upgradeApproved()).to.equal(true);
      expect(await token.approvedUpgradeImplementation()).to.equal(implementationUser.address);
    });

    it("rejects new request while an approved upgrade is waiting to be consumed", async function () {
      const commitHash = commitFor(implementationUser.address, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);
      await token.connect(timelock).approveUpgrade(implementationUser.address, "secret", 0);

      await expect(
        token.connect(timelock).requestUpgrade(ethers.id("next-commit"))
      ).to.be.revertedWith("Upgrade already approved");
    });
  });

  describe("UUPS authorization", function () {
    it("blocks non-timelock upgradeToAndCall", async function () {
      const SecureToken = await ethers.getContractFactory("SecureToken");
      const newImpl = await SecureToken.deploy();
      await newImpl.waitForDeployment();

      await expect(
        token.connect(attacker).upgradeToAndCall(await newImpl.getAddress(), "0x")
      ).to.be.reverted;
    });

    it("blocks timelock upgradeToAndCall without approval", async function () {
      const SecureToken = await ethers.getContractFactory("SecureToken");
      const newImpl = await SecureToken.deploy();
      await newImpl.waitForDeployment();

      await expect(
        token.connect(timelock).upgradeToAndCall(await newImpl.getAddress(), "0x")
      ).to.be.revertedWith("Upgrade not approved");
    });

    it("blocks upgrade to implementation different from approved implementation", async function () {
      const SecureToken = await ethers.getContractFactory("SecureToken");

      const approvedImpl = await SecureToken.deploy();
      await approvedImpl.waitForDeployment();

      const wrongImpl = await SecureToken.deploy();
      await wrongImpl.waitForDeployment();

      const approvedImplAddress = await approvedImpl.getAddress();
      const wrongImplAddress = await wrongImpl.getAddress();

      const commitHash = commitFor(approvedImplAddress, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);
      await token.connect(timelock).approveUpgrade(approvedImplAddress, "secret", 0);

      await expect(
        token.connect(timelock).upgradeToAndCall(wrongImplAddress, "0x")
      ).to.be.revertedWith("Implementation not approved");
    });

    it("allows approved implementation upgrade and consumes approval", async function () {
      const SecureToken = await ethers.getContractFactory("SecureToken");
      const newImpl = await SecureToken.deploy();
      await newImpl.waitForDeployment();

      const newImplAddress = await newImpl.getAddress();
      const commitHash = commitFor(newImplAddress, "secret", 0);

      await token.connect(timelock).requestUpgrade(commitHash);
      await increaseTime(PROPOSAL_DELAY);
      await token.connect(timelock).approveUpgrade(newImplAddress, "secret", 0);

      await expect(
        token.connect(timelock).upgradeToAndCall(newImplAddress, "0x")
      ).to.emit(token, "UpgradeConsumed").withArgs(newImplAddress);

      expect(await token.upgradeApproved()).to.equal(false);
      expect(await token.approvedUpgradeImplementation()).to.equal(ethers.ZeroAddress);
    });
  });
});