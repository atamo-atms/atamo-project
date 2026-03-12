const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("SecureToken permissions", function () {
  let token;
  let timelockSigner;
  let nonTimelockSigner;
  let recipient;

  beforeEach(async function () {
    const [deployer, other, third] = await ethers.getSigners();

    timelockSigner = deployer;
    nonTimelockSigner = other;
    recipient = third;

    const SecureToken = await ethers.getContractFactory("SecureToken");
    token = await upgrades.deployProxy(
      SecureToken,
      [timelockSigner.address],
      { kind: "uups", initializer: "initialize" }
    );

    await token.waitForDeployment();
  });

  it("only the timelock can mint", async function () {
    const amount = ethers.parseUnits("100", 18);

    await token.mintByTimelock(recipient.address, amount);
    expect(await token.balanceOf(recipient.address)).to.equal(amount);

    let reverted = false;
    try {
      await token
        .connect(nonTimelockSigner)
        .mintByTimelock(recipient.address, amount);
    } catch (error) {
      reverted = true;
      expect(error.message).to.include("Not timelock");
    }

    expect(reverted).to.equal(true);
  });

  it("non-timelock cannot pause or unpause", async function () {
    let pauseReverted = false;
    try {
      await token.connect(nonTimelockSigner).pause();
    } catch (error) {
      pauseReverted = true;
      expect(error.message).to.include("Not timelock");
    }
    expect(pauseReverted).to.equal(true);

    await token.pause();
    expect(await token.paused()).to.equal(true);

    let unpauseReverted = false;
    try {
      await token.connect(nonTimelockSigner).unpause();
    } catch (error) {
      unpauseReverted = true;
      expect(error.message).to.include("Not timelock");
    }
    expect(unpauseReverted).to.equal(true);

    await token.unpause();
    expect(await token.paused()).to.equal(false);
  });

  it("token owner is timelock after initialization", async function () {
    expect(await token.owner()).to.equal(timelockSigner.address);
    expect(await token.timelock()).to.equal(timelockSigner.address);
  });
});