/** @type import('hardhat/config').HardhatUserConfig */
require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: "0.8.20",
  networks: {
    hardhat: {
      chainId: 1337,
      blockGasLimit: 1000000000,
      gas: 1000000000,
      allowUnlimitedContractSize: true
    },
    // Add testnet configs (e.g., Sepolia) when needed
  },
  paths: {
    artifacts: "./src/artifacts", // Store artifacts in src so React can access them easily
  }
};
