const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("SecureToken max supply cap", function () {
  let token;
  let timelockSigner;
  let recipient;

  beforeEach(async function () {
    const [deployer, other] = await ethers.getSigners();
    recipient = other;

    // Use deployer address as timelock for testing
    timelockSigner = deployer;

    const SecureToken = await ethers.getContractFactory("SecureToken");
    token = await upgrades.deployProxy(
      SecureToken,
      [timelockSigner.address],
      { kind: "uups", initializer: "initialize" }
    );

    await token.waitForDeployment();
  });

  it("allows minting up to the exact cap", async function () {
    const decimals = await token.decimals();
    const cap = 200000000n * (10n ** BigInt(decimals));

    await expect(
      token.mintByTimelock(recipient.address, cap)
    ).to.not.be.reverted;

    expect(await token.totalSupply()).to.equal(cap);
  });

  it("reverts if mint exceeds the cap", async function () {
    const decimals = await token.decimals();
    const cap = 200000000n * (10n ** BigInt(decimals));

    await token.mintByTimelock(recipient.address, cap);

    await expect(
      token.mintByTimelock(recipient.address, 1n)
    ).to.be.revertedWith("Max supply exceeded");
  });
});