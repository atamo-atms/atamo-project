const { ethers } = require("hardhat");

const deployments = [
  {
    name: "Timelock Proxy",
    tx: "0x8beb23bccae3d518ce73bb092514f896b542ba4e359e96ba171903562e3ab718",
    expectedAddress: "0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8",
    expectedBlock: 25103023
  },

  {
    name: "Timelock Implementation",
    tx: "0x703bba61584ac4bf5e9f233fde762884edf77a43c3bada748896bb6eafaeb720",
    expectedAddress: "0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0",
    expectedBlock: 25103022
  },

  {
    name: "SecureToken Proxy",
    tx: "0x1f55b650dcdee175936891a8272ac68e48eb89385f9e7f0382f4895822568270",
    expectedAddress: "0x38604c42c16e29BbFbc5479668453f18cB6cf335",
    expectedBlock: 25103025
  },

  {
    name: "SecureToken Implementation",
    tx: "0xed96b1756a79bdf20391c33d268c9fd1716b818b26daa8711a359e33140784ff",
    expectedAddress: "0xD0E06380aF1927c5d929625406d7E9896a80C09c",
    expectedBlock: 25103024
  },

  {
    name: "ATMSParticipationVault",
    tx: "0x39d4c50ea8df787486af5881bb61592d609f60b5c4ecedc6c2d02af3566487d7",
    expectedAddress: "0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4",
    expectedBlock: 25103164
  },

  {
    name: "TokenActionRecorder",
    tx: "0xffdf9145502c52f6afba53265efc378b2354fadadaf791b1f829c6a0ce670707",
    expectedAddress: "0xAA7152784479Ed53147A12514602968327c9965E",
    expectedBlock: 25103027
  }
];

async function main() {
  let failed = false;

  for (const d of deployments) {
    const receipt = await ethers.provider.getTransactionReceipt(d.tx);

    const addressOk =
      receipt.contractAddress.toLowerCase() ===
      d.expectedAddress.toLowerCase();

    const blockOk =
      receipt.blockNumber === d.expectedBlock;

    console.log("\n================================================");
    console.log(d.name);
    console.log("================================================");

    console.log("TX:");
    console.log(d.tx);

    console.log("\nExpected address:");
    console.log(d.expectedAddress);

    console.log("Actual address:");
    console.log(receipt.contractAddress);

    console.log("Address match:");
    console.log(addressOk);

    console.log("\nExpected block:");
    console.log(d.expectedBlock);

    console.log("Actual block:");
    console.log(receipt.blockNumber);

    console.log("Block match:");
    console.log(blockOk);

    console.log("\nDeployer:");
    console.log(receipt.from);

    if (!addressOk || !blockOk) {
      failed = true;
    }
  }

  if (failed) {
    throw new Error("Deployment manifest verification FAILED");
  }

  console.log("\n================================================");
  console.log("ALL DEPLOYMENTS VERIFIED SUCCESSFULLY");
  console.log("================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});