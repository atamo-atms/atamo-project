const { ethers } = require("hardhat");

async function main() {
  const VAULT_ADDRESS = process.env.VAULT_ADDRESS;

  if (!ethers.isAddress(VAULT_ADDRESS)) {
    throw new Error("Invalid VAULT_ADDRESS");
  }

  const code = await ethers.provider.getCode(VAULT_ADDRESS);
  if (code === "0x") {
    throw new Error("VAULT_ADDRESS has no contract code");
  }

  const vault = await ethers.getContractAt("ATMSParticipationVault", VAULT_ADDRESS);

  console.log("Vault:", VAULT_ADDRESS);
  console.log("Token:", await vault.token());
  console.log("Controller:", await vault.controller());

  console.log("Minimum stake:", (await vault.minimumStake()).toString());
  console.log("Cooldown:", (await vault.cooldownPeriod()).toString());
  console.log("Support threshold:", (await vault.supportThreshold()).toString());
  console.log("Proposal creation cooldown:", (await vault.proposalCreationCooldown()).toString());

  console.log("Reward eligibility age:", (await vault.REWARD_ELIGIBILITY_AGE()).toString());
  console.log("Max active lots:", (await vault.MAX_ACTIVE_LOTS()).toString());
  console.log("Tier 1 cap:", (await vault.TIER1_CAP()).toString());
  console.log("Tier 2 cap:", (await vault.TIER2_CAP()).toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});