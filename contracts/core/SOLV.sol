// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "./USDpb.sol";

/**
 * @title SOLV
 * @notice Liquid yield-bearing token
 * @dev Interest accrues daily, micro burn fee on redemption
 */
contract SOLV is ERC20, AccessControl {
    bytes32 public constant YIELD_MANAGER_ROLE = keccak256("YIELD_MANAGER_ROLE");
    bytes32 public constant CONFIG_ROLE = keccak256("CONFIG_ROLE");

    USDpb public usdpb;
    
    // Yield rate in basis points (e.g., 500 = 5% APY)
    uint256 public yieldRateBPS;
    uint256 public constant BPS_DENOMINATOR = 10000;
    
    // Micro burn fee = 1 day of interest
    uint256 public burnFeeBPS;
    
    // Last interest accrual timestamp per user
    mapping(address => uint256) public lastAccrual;
    mapping(address => uint256) public principal;

    event YieldRateUpdated(uint256 oldRate, uint256 newRate);
    event YieldAccrued(address indexed user, uint256 amount);
    event BurnFeeApplied(address indexed user, uint256 fee);

    constructor(address _usdpb) ERC20("Paybridge Savings", "SOLV") {
        usdpb = USDpb(_usdpb);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        yieldRateBPS = 500; // Default 5%
        burnFeeBPS = yieldRateBPS / 365; // 1 day of interest
    }

    function setYieldRate(uint256 _rateBPS) external onlyRole(CONFIG_ROLE) {
        emit YieldRateUpdated(yieldRateBPS, _rateBPS);
        yieldRateBPS = _rateBPS;
        burnFeeBPS = _rateBPS / 365;
    }

    /**
     * @notice Mint SOLV by depositing USDpb
     */
    function mint(uint256 usdpbAmount) external {
        // Transfer USDpb from user
        usdpb.transferFrom(msg.sender, address(this), usdpbAmount);
        
        // Accrue any pending yield first
        _accrueYield(msg.sender);
        
        // Update principal
        principal[msg.sender] += usdpbAmount;
        lastAccrual[msg.sender] = block.timestamp;
        
        // Mint SOLV 1:1
        _mint(msg.sender, usdpbAmount);
    }

    /**
     * @notice Redeem SOLV for USDpb (minus burn fee)
     */
    function redeem(uint256 solvAmount) external {
        require(balanceOf(msg.sender) >= solvAmount, "Insufficient SOLV");
        
        // Accrue final yield
        _accrueYield(msg.sender);
        
        // Calculate burn fee (1 day interest)
        uint256 fee = (solvAmount * burnFeeBPS) / BPS_DENOMINATOR;
        uint256 netAmount = solvAmount - fee;
        
        // Update principal
        principal[msg.sender] -= solvAmount;
        
        // Burn SOLV
        _burn(msg.sender, solvAmount);
        
        // Transfer USDpb back (minus fee - fee stays in contract as reserve)
        usdpb.transfer(msg.sender, netAmount);
        
        emit BurnFeeApplied(msg.sender, fee);
    }

    /**
     * @notice View accrued yield for a user
     */
    function accruedYield(address user) public view returns (uint256) {
        uint256 timeElapsed = block.timestamp - lastAccrual[user];
        uint256 dailyRate = yieldRateBPS / 365;
        uint256 yield = (principal[user] * dailyRate * timeElapsed) / (BPS_DENOMINATOR * 1 days);
        return yield;
    }

    function _accrueYield(address user) internal {
        uint256 yield = accruedYield(user);
        if (yield > 0) {
            principal[user] += yield;
            _mint(user, yield);
            lastAccrual[user] = block.timestamp;
            emit YieldAccrued(user, yield);
        }
    }

    function decimals() public view override returns (uint8) {
        return usdpb.decimals();
    }
}
