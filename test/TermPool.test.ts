import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { TermPool, MockERC20 } from "../typechain-types";

describe("TermPool", function () {
  let termPool: TermPool;
  let mockToken: MockERC20;
  let owner: any, treasury: any, user1: any, user2: any, user3: any;

  const TENOR_DAYS = 90;
  const TARGET_APY = 800; // 8% APY in basis points
  const DEPOSIT_DURATION_DAYS = 7;
  
  beforeEach(async function () {
    [owner, treasury, user1, user2, user3] = await ethers.getSigners();

    // Deploy mock ERC20 token (USDC with 6 decimals)
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    mockToken = await MockERC20.deploy("USD Coin", "USDC", 6);
    await mockToken.waitForDeployment();

    // Mint tokens to users
    const mintAmount = ethers.parseUnits("100000", 6);
    await mockToken.mint(user1.address, mintAmount);
    await mockToken.mint(user2.address, mintAmount);
    await mockToken.mint(user3.address, mintAmount);

    // Deploy TermPool
    const maturityDate = (await time.latest()) + (TENOR_DAYS * 86400);
    
    const TermPool = await ethers.getContractFactory("TermPool");
    termPool = await TermPool.deploy(
      await mockToken.getAddress(),
      TENOR_DAYS,
      TARGET_APY,
      maturityDate,
      DEPOSIT_DURATION_DAYS,
      treasury.address,
      owner.address
    );
    await termPool.waitForDeployment();

    // Approve tokens for pool
    await mockToken.connect(user1).approve(await termPool.getAddress(), mintAmount);
    await mockToken.connect(user2).approve(await termPool.getAddress(), mintAmount);
    await mockToken.connect(user3).approve(await termPool.getAddress(), mintAmount);
  });

  describe("Deployment", function () {
    it("Should set correct pool parameters", async function () {
      const poolInfo = await termPool.pool();
      expect(poolInfo.tenorDays).to.equal(TENOR_DAYS);
      expect(poolInfo.targetApy).to.equal(TARGET_APY);
      expect(poolInfo.token).to.equal(await mockToken.getAddress());
    });

    it("Should set correct roles", async function () {
      expect(await termPool.owner()).to.equal(owner.address);
      expect(await termPool.treasury()).to.equal(treasury.address);
    });
  });

  describe("Deposits", function () {
    it("Should accept deposits during open period", async function () {
      const depositAmount = ethers.parseUnits("1000", 6);
      
      await expect(termPool.connect(user1).deposit(depositAmount))
        .to.emit(termPool, "Deposited")
        .withArgs(user1.address, depositAmount, depositAmount);

      const position = await termPool.positions(user1.address);
      expect(position.principal).to.equal(depositAmount);
      expect(position.shares).to.equal(depositAmount);
    });

    it("Should track multiple deposits from same user", async function () {
      const deposit1 = ethers.parseUnits("1000", 6);
      const deposit2 = ethers.parseUnits("2000", 6);
      
      await termPool.connect(user1).deposit(deposit1);
      await termPool.connect(user1).deposit(deposit2);

      const position = await termPool.positions(user1.address);
      expect(position.principal).to.equal(deposit1 + deposit2);
    });

    it("Should track multiple depositors", async function () {
      await termPool.connect(user1).deposit(ethers.parseUnits("1000", 6));
      await termPool.connect(user2).deposit(ethers.parseUnits("2000", 6));
      await termPool.connect(user3).deposit(ethers.parseUnits("3000", 6));

      const poolInfo = await termPool.pool();
      expect(poolInfo.depositCount).to.equal(3);
      expect(poolInfo.totalDeposited).to.equal(ethers.parseUnits("6000", 6));
    });

    it("Should reject zero amount deposits", async function () {
      await expect(termPool.connect(user1).deposit(0))
        .to.be.revertedWithCustomError(termPool, "ZeroAmount");
    });

    it("Should reject deposits after deadline", async function () {
      // Fast forward past deposit deadline
      await time.increase(DEPOSIT_DURATION_DAYS * 86400 + 1);
      
      await expect(termPool.connect(user1).deposit(ethers.parseUnits("1000", 6)))
        .to.be.revertedWithCustomError(termPool, "DepositPeriodEnded");
    });
  });

  describe("Pool Lifecycle", function () {
    beforeEach(async function () {
      await termPool.connect(user1).deposit(ethers.parseUnits("5000", 6));
      await termPool.connect(user2).deposit(ethers.parseUnits("5000", 6));
    });

    it("Should allow closing pool after deposit deadline", async function () {
      await time.increase(DEPOSIT_DURATION_DAYS * 86400 + 1);
      
      await expect(termPool.connect(owner).closePool())
        .to.emit(termPool, "PoolClosed");
    });

    it("Should not allow closing before deadline", async function () {
      await expect(termPool.connect(owner).closePool())
        .to.be.revertedWithCustomError(termPool, "DepositPeriodActive");
    });

    it("Should record repayment from treasury", async function () {
      // Fast forward to maturity
      await time.increase(TENOR_DAYS * 86400 + 1);
      
      const repayment = ethers.parseUnits("10500", 6); // Principal + 5% yield
      
      // Mint tokens to treasury for repayment
      await mockToken.mint(treasury.address, repayment);
      await mockToken.connect(treasury).approve(await termPool.getAddress(), repayment);
      
      // Transfer repayment to pool (simulating the flow)
      await mockToken.connect(treasury).transfer(await termPool.getAddress(), repayment);
      
      await expect(termPool.connect(treasury).recordRepayment(repayment))
        .to.emit(termPool, "RepaymentReceived");

      const poolInfo = await termPool.pool();
      expect(poolInfo.totalRepaid).to.equal(repayment);
      expect(poolInfo.totalYield).to.equal(ethers.parseUnits("500", 6));
    });

    it("Should settle pool and calculate yield shares", async function () {
      // Fast forward to maturity
      await time.increase(TENOR_DAYS * 86400 + 1);
      
      const repayment = ethers.parseUnits("10800", 6); // 8% yield (target APY)
      await mockToken.mint(treasury.address, repayment);
      await mockToken.connect(treasury).transfer(await termPool.getAddress(), repayment);
      await termPool.connect(treasury).recordRepayment(repayment);
      
      await expect(termPool.connect(owner).settle())
        .to.emit(termPool, "PoolSettled");

      const poolInfo = await termPool.pool();
      expect(poolInfo.settled).to.be.true;

      // Check yield shares calculated
      const pos1 = await termPool.positions(user1.address);
      const pos2 = await termPool.positions(user2.address);
      
      expect(pos1.yieldShare).to.equal(ethers.parseUnits("400", 6)); // Half of 800
      expect(pos2.yieldShare).to.equal(ethers.parseUnits("400", 6));
    });
  });

  describe("Redemptions", function () {
    const depositAmount = ethers.parseUnits("5000", 6);
    const repayment = ethers.parseUnits("5400", 6); // 8% yield

    beforeEach(async function () {
      await termPool.connect(user1).deposit(depositAmount);
      
      // Fast forward to maturity
      await time.increase(TENOR_DAYS * 86400 + 1);
      
      // Record repayment and settle
      await mockToken.mint(treasury.address, repayment);
      await mockToken.connect(treasury).transfer(await termPool.getAddress(), repayment);
      await termPool.connect(treasury).recordRepayment(repayment);
      await termPool.connect(owner).settle();
    });

    it("Should allow redemption after settlement", async function () {
      const expectedYield = ethers.parseUnits("400", 6);
      const totalPayout = depositAmount + expectedYield;
      
      await expect(termPool.connect(user1).redeem())
        .to.emit(termPool, "Redeemed")
        .withArgs(user1.address, depositAmount, expectedYield);

      // Check position marked as redeemed
      const position = await termPool.positions(user1.address);
      expect(position.redeemed).to.be.true;

      // Check user received tokens
      expect(await mockToken.balanceOf(user1.address))
        .to.equal(ethers.parseUnits("100000", 6) - depositAmount + totalPayout);
    });

    it("Should not allow double redemption", async function () {
      await termPool.connect(user1).redeem();
      
      await expect(termPool.connect(user1).redeem())
        .to.be.revertedWithCustomError(termPool, "AlreadyRedeemed");
    });

    it("Should not allow redemption before settlement", async function () {
      // Create new pool and deposit
      const maturityDate = (await time.latest()) + (TENOR_DAYS * 86400);
      const TermPool = await ethers.getContractFactory("TermPool");
      const newPool = await TermPool.deploy(
        await mockToken.getAddress(),
        TENOR_DAYS,
        TARGET_APY,
        maturityDate,
        DEPOSIT_DURATION_DAYS,
        treasury.address,
        owner.address
      );
      await newPool.waitForDeployment();
      
      await mockToken.connect(user1).approve(await newPool.getAddress(), depositAmount);
      await newPool.connect(user1).deposit(depositAmount);
      
      await expect(newPool.connect(user1).redeem())
        .to.be.revertedWithCustomError(newPool, "PoolNotSettled");
    });
  });

  describe("Expected Yield Calculations", function () {
    it("Should calculate expected payout correctly", async function () {
      const principal = ethers.parseUnits("10000", 6);
      const expected = await termPool.calculateExpectedPayout(principal);
      
      // Expected: 10000 + (10000 * 8% * 90 / 365)
      // = 10000 + 197.26 = ~10197
      expect(expected).to.be.closeTo(ethers.parseUnits("10197.26", 6), ethers.parseUnits("0.01", 6));
    });

    it("Should return position with expected yield", async function () {
      const depositAmount = ethers.parseUnits("10000", 6);
      await termPool.connect(user1).deposit(depositAmount);
      
      const position = await termPool.getPosition(user1.address);
      expect(position.principal).to.equal(depositAmount);
      expect(position.expectedYield).to.be.gt(0);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update treasury", async function () {
      await termPool.connect(owner).setTreasury(user3.address);
      expect(await termPool.treasury()).to.equal(user3.address);
    });

    it("Should allow owner to pause/unpause", async function () {
      await termPool.connect(owner).pause();
      expect(await termPool.paused()).to.be.true;
      
      await expect(termPool.connect(user1).deposit(ethers.parseUnits("1000", 6)))
        .to.be.revertedWithCustomError(termPool, "EnforcedPause");
      
      await termPool.connect(owner).unpause();
      expect(await termPool.paused()).to.be.false;
    });

    it("Should only allow treasury to record repayment", async function () {
      await time.increase(TENOR_DAYS * 86400 + 1);
      
      await expect(termPool.connect(user1).recordRepayment(ethers.parseUnits("1000", 6)))
        .to.be.revertedWithCustomError(termPool, "OnlyTreasury");
    });
  });
});
