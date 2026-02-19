// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "../core/USDpb.sol";

/**
 * @title LendingMarket
 * @notice LEND - Collateralized borrowing of USDpb
 * @dev Variable and fixed rate lending against digital assets and RWA loans
 */
contract LendingMarket is ReentrancyGuard, AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");

    USDpb public usdpb;

    struct CollateralAsset {
        bool supported;
        uint256 collateralFactorBPS;  // Max borrow / collateral value (e.g., 7500 = 75%)
        uint256 liquidationThresholdBPS; // When position becomes liquidatable
        address priceOracle;
    }

    struct Position {
        uint256 collateralAmount;
        uint256 borrowedAmount;
        uint256 interestIndex;
        uint256 lastUpdate;
    }

    mapping(address => CollateralAsset) public collateralAssets;
    mapping(address => mapping(address => Position)) public positions; // user => asset => position
    
    // Interest rate model
    uint256 public borrowRateBPS;     // Base borrow rate
    uint256 public variableRateBPS;   // Variable rate spread
    uint256 public fixedRateBPS;      // Fixed rate for term loans
    
    uint256 public totalBorrowed;
    uint256 public totalCollateral;
    uint256 public globalInterestIndex;
    uint256 public lastInterestUpdate;

    uint256 public constant BPS_DENOMINATOR = 10000;

    event CollateralAdded(address indexed asset, uint256 factorBPS);
    event Deposit(address indexed user, address indexed asset, uint256 amount);
    event Borrow(address indexed user, uint256 amount, bool fixedRate);
    event Repay(address indexed user, uint256 amount);
    event Liquidation(address indexed user, address indexed liquidator, uint256 amount);

    constructor(address _usdpb) {
        usdpb = USDpb(_usdpb);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        globalInterestIndex = 1e18;
        lastInterestUpdate = block.timestamp;
    }

    function addCollateralAsset(
        address asset,
        uint256 factorBPS,
        uint256 liquidationThresholdBPS,
        address oracle
    ) external onlyRole(ADMIN_ROLE) {
        collateralAssets[asset] = CollateralAsset({
            supported: true,
            collateralFactorBPS: factorBPS,
            liquidationThresholdBPS: liquidationThresholdBPS,
            priceOracle: oracle
        });
        emit CollateralAdded(asset, factorBPS);
    }

    /**
     * @notice Deposit collateral
     */
    function deposit(address asset, uint256 amount) external nonReentrant {
        require(collateralAssets[asset].supported, "Asset not supported");
        require(amount > 0, "Amount must be > 0");

        Position storage pos = positions[msg.sender][asset];
        
        // Accrue interest before modifying position
        _accrueInterest();
        _accruePositionInterest(msg.sender, asset);

        // Transfer collateral
        IERC20(asset).transferFrom(msg.sender, address(this), amount);
        
        pos.collateralAmount += amount;
        totalCollateral += amount;

        emit Deposit(msg.sender, asset, amount);
    }

    /**
     * @notice Borrow USDpb against collateral
     */
    function borrow(uint256 amount, bool fixedRate) external nonReentrant {
        require(amount > 0, "Amount must be > 0");

        // Accrue interest
        _accrueInterest();
        _accruePositionInterest(msg.sender, address(0));

        // Calculate max borrow
        uint256 maxBorrow = getMaxBorrow(msg.sender);
        Position storage pos = positions[msg.sender][address(0)];
        require(pos.borrowedAmount + amount <= maxBorrow, "Insufficient collateral");

        // Update position
        pos.borrowedAmount += amount;
        pos.lastUpdate = block.timestamp;
        totalBorrowed += amount;

        // Mint USDpb
        usdpb.mint(msg.sender, amount);

        emit Borrow(msg.sender, amount, fixedRate);
    }

    /**
     * @notice Repay borrowed USDpb
     */
    function repay(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be > 0");

        _accrueInterest();
        Position storage pos = positions[msg.sender][address(0)];

        uint256 owed = getBorrowedAmount(msg.sender);
        require(amount <= owed, "Repay exceeds debt");

        // Transfer USDpb from user
        usdpb.transferFrom(msg.sender, address(this), amount);
        usdpb.burn(address(this), amount);

        // Update position
        pos.borrowedAmount = pos.borrowedAmount > amount ? pos.borrowedAmount - amount : 0;
        totalBorrowed -= amount;

        emit Repay(msg.sender, amount);
    }

    /**
     * @notice Calculate max borrow amount for a user
     */
    function getMaxBorrow(address user) public view returns (uint256) {
        uint256 totalCollateralValue = 0;
        
        // Iterate supported collateral assets
        // In production, track user's collateral assets in a list
        
        return (totalCollateralValue * 7500) / BPS_DENOMINATOR; // 75% LTV
    }

    /**
     * @notice Get borrowed amount with accrued interest
     */
    function getBorrowedAmount(address user) public view returns (uint256) {
        Position storage pos = positions[user][address(0)];
        if (pos.borrowedAmount == 0) return 0;
        
        return (pos.borrowedAmount * globalInterestIndex) / pos.interestIndex;
    }

    function _accrueInterest() internal {
        uint256 timeElapsed = block.timestamp - lastInterestUpdate;
        if (timeElapsed == 0) return;

        uint256 ratePerSecond = (borrowRateBPS * 1e18) / (BPS_DENOMINATOR * 365 days);
        uint256 growthFactor = 1e18 + (ratePerSecond * timeElapsed);
        globalInterestIndex = (globalInterestIndex * growthFactor) / 1e18;
        lastInterestUpdate = block.timestamp;
    }

    function _accruePositionInterest(address user, address asset) internal {
        Position storage pos = positions[user][asset];
        if (pos.borrowedAmount > 0) {
            pos.borrowedAmount = (pos.borrowedAmount * globalInterestIndex) / pos.interestIndex;
        }
        pos.interestIndex = globalInterestIndex;
    }
}
