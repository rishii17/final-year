const hre = require("hardhat");

async function main() {
    const DecentralizedStorage = await hre.ethers.getContractFactory("DecentralizedStorage");
    const storage = await DecentralizedStorage.deploy();

    await storage.waitForDeployment();

    console.log("DecentralizedStorage deployed to:", await storage.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
