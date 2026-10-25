// ============================================================
// Deployment script for TransactionIntegrity.sol
// Usage:
//   Local Hardhat node:  npx hardhat run scripts/deploy.js --network localhost
//   In-process:          npx hardhat run scripts/deploy.js
// ============================================================

const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying TransactionIntegrity with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  const Factory = await ethers.getContractFactory("TransactionIntegrity");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("\n?  TransactionIntegrity deployed to:", address);
  console.log("\nAdd the following to backend/.env:");
  console.log("  BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545");
  console.log("  BLOCKCHAIN_CONTRACT_ADDRESS=" + address);
  console.log("  BLOCKCHAIN_PRIVATE_KEY=<use one of the Hardhat test account private keys>");
  console.log("\n??  NEVER use Hardhat test keys in production.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
