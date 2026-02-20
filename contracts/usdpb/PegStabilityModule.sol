// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "../core/USDpb.sol";

/**
 * @title PegStabilityModule
 * @notice 1:1 mint/redeem between USDT and USDpb
 * @dev Maintains peg through arbitrage
 */
contract PegStabilityModule is ReentrancyGuard, AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    USDpb public usdpb;
    IERC20 public usdt;

    uint256 public constant FEE_BPS = 10; // 0.1% fee
    uint256 public constant BPS_DENOMINATOR = 10000;

    // Daily mint/redeem limits
    uint256 public dailyMintLimit;
    uint256 public dailyRedeemLimit;
    
    mapping(uint256 => uint256) public dailyMinted;
    mapping(uint256 => uint256) public dailyRedeemed;

    event Mint(address indexed user, uint256 usdtAmount, uint256 usdpbAmount);
    event Redeem(address indexed user, uint256 usdpbAmount, uint256 usdtAmount);
    event LimitsUpdated(uint256 mintLimit, uint256 redeemLimit);

    constructor(address _usdpb, address _usdt) {
        usdpb = USDpb(_usdpb);
        usdt = IERC20(_usdt);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        
        dailyMintLimit = 1_000_000 * 1e6; // 1M USDpb
        dailyRedeemLimit = 1_000_000 * 1e6;
    }

    function setLimits(uint256 _mintLimit, uint256 _redeemLimit) external onlyRole(ADMIN_ROLE) {
        dailyMintLimit = _mintLimit;
        dailyRedeemLimit = _redeemLimit;
        emit LimitsUpdated(_mintLimit, _redeemLimit);
    }

    /**
     * @notice Mint USDpb by depositing USDT
     */
    function mint(uint256 usdtAmount) external nonReentrant {
        require(usdtAmount > 0, "Amount must be > 0");
        
        uint256 day = block.timestamp / 1 days;
        require(dailyMinted[day] + usdtAmount <= dailyMintLimit, "Daily mint limit");

        // Apply fee
        uint256 fee = (usdtAmount * FEE_BPS) / BPS_DENOMINATOR;
        uint256 netAmount = usdtAmount - fee;

        // Transfer USDT from user
        usdt.transferFrom(msg.sender, address(this), usdtAmount);

        // Mint USDpb
        usdpb.mint(msg.sender, netAmount);
        dailyMinted[day] += usdtAmount;

        emit Mint(msg.sender, usdtAmount, netAmount);
    }

    /**
     * @notice Redeem USDpb for USDT
     */
    function redeem(uint256 usdpbAmount) external nonReentrant {
        require(usdpbAmount > 0, "Amount must be > 0");
        
        uint256 day = block.timestamp / 1 days;
        require(dailyRedeemed[day] + usdpbAmount <= dailyRedeemLimit, "Daily redeem limit");

        // Apply fee
        uint256 fee = (usdpbAmount * FEE_BPS) / BPS_DENOMINATOR;
        uint256 netAmount = usdpbAmount - fee;

        // Burn USDpb
        usdpb.transferFrom(msg.sender, address(this), usdpbAmount);
        usdpb.burn(address(this), usdpbAmount);

        // Transfer USDT to user
        usdt.transfer(msg.sender, netAmount);
        dailyRedeemed[day] += usdpbAmount;

        emit Redeem(msg.sender, usdpbAmount, netAmount);
    }

    /**
     * @notice Emergency withdrawal by admin
     */
    function emergencyWithdraw(address token, uint256 amount) external onlyRole(ADMIN_ROLE) {
        IERC20(token).transfer(msg.sender, amount);
    }
}
