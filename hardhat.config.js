require("dotenv").config();
require("@nomicfoundation/hardhat-verify");
require("@openzeppelin/hardhat-upgrades");
require("@nomicfoundation/hardhat-toolbox");
require("solidity-coverage");

const {
  MAINNET_RPC_URL,
  PRIVATE_KEY,
  ETHERSCAN_API_KEY,
} = process.env;

const networks = {};

if (MAINNET_RPC_URL && PRIVATE_KEY) {
  networks.mainnet = {
    url: MAINNET_RPC_URL,
    accounts: [PRIVATE_KEY],
    chainId: 1,
  };
}

/** @type import("hardhat/config").HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.22",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },

  mocha: {
    timeout: 120000,
  },

  networks,

  etherscan: ETHERSCAN_API_KEY
    ? {
        apiKey: ETHERSCAN_API_KEY,
      }
    : undefined,

  coverage: {
    skipFiles: [
       "test",
    ],
  },
};