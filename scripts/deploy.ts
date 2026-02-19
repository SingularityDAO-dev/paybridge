import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // Deploy mock USDC for testing (skip if using real token)
  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("USD Coin", "USDC", 6);
  await usdc.waitForDeployment();
  console.log("MockUSDC deployed to:", await usdc.getAddress());

  // Deploy TermPool
  const TENOR_DAYS = 90;
  const TARGET_APY = 800; // 8% APY (in basis points)
  const DEPOSIT_DURATION_DAYS = 7;
  
  const maturityDate = Math.floor(Date.now() / 1000) + (TENOR_DAYS * 86400);
  const treasuryAddress = deployer.address; // Use deployer as treasury for testing

  const TermPool = await ethers.getContractFactory("TermPool");
  const termPool = await TermPool.deploy(
    await usdc.getAddress(),
    TENOR_DAYS,
    TARGET_APY,
    maturityDate,
    DEPOSIT_DURATION_DAYS,
    treasuryAddress,
    deployer.address
  );
  await termPool.waitForDeployment();
  
  console.log("TermPool deployed to:", await termPool.getAddress());
  console.log("  - Token:", await usdc.getAddress());
  console.log("  - Tenor:", TENOR_DAYS, "days");
  console.log("  - Target APY:", TARGET_APY / 100, "%");
  console.log("  - Maturity:", new Date(maturityDate * 1000).toISOString());

  // Save deployment info
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      mockUSDC: await usdc.getAddress(),
      termPool: await termPool.getAddress(),
    },
    poolParams: {
      tenorDays: TENOR_DAYS,
      targetApy: TARGET_APY,
      maturityDate,
      depositDurationDays: DEPOSIT_DURATION_DAYS,
      treasury: treasuryAddress,
    },
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `deployment-${deploymentInfo.network}-${Date.now()}.json`;
  fs.writeFileSync(
    path.join(deploymentsDir, filename),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\nDeployment info saved to:", filename);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
