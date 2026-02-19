// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TermPool
 * @notice Fixed-term yield vault for RWA-backed lending
 * @dev Depositors lock funds for a fixed period. Yield comes from borrower repayments.
 */
contract TermPool is ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // ============ Errors ============
    error DepositPeriodEnded();
    error DepositPeriodActive();
    error PoolNotMatured();
    error PoolAlreadyMatured();
    error PoolAlreadySettled();
    error PoolNotSettled();
    error NoPosition();
    error AlreadyRedeemed();
    error ZeroAmount();
    error TransferFailed();
    error OnlyTreasury();
    error InvalidMaturityDate();
    error InvalidTargetApy();

    // ============ Events ============
    event Deposited(address indexed user, uint256 amount, uint256 shares);
    event PoolClosed(uint256 totalDeposited, uint256 depositCount);
    event RepaymentReceived(uint256 totalRepaid, uint256 yieldAmount);
    event PoolSettled(uint256 totalYield);
    event Redeemed(address indexed user, uint256 principal, uint256 yield);
    event EmergencyWithdraw(address indexed user, uint256 amount);

    // ============ Structs ============
    struct Position {
        uint256 principal;
        uint256 shares;
        uint256 yieldShare;
        bool redeemed;
    }

    struct PoolInfo {
        IERC20 token;
        uint256 tenorDays;
        uint256 targetApy;
        uint256 maturityDate;
        uint256 depositDeadline;
        uint256 totalDeposited;
        uint256 totalRepaid;
        uint256 totalYield;
        uint256 depositCount;
        bool settled;
    }

    // ============ State ============
    PoolInfo public pool;
    address public treasury;
    
    mapping(address => Position) public positions;
    address[] public depositors;
    
    uint256 public constant BASIS_POINTS = 10000;
    uint256 public constant SECONDS_PER_DAY = 86400;

    // ============ Modifiers ============
    modifier onlyTreasury() {
        if (msg.sender != treasury) revert OnlyTreasury();
        _;
    }

    // ============ Constructor ============
    constructor(
        address _token,
        uint256 _tenorDays,
        uint256 _targetApy,
        uint256 _maturityDate,
        uint256 _depositDurationDays,
        address _treasury,
        address _owner
    ) Ownable(_owner) {
        if (_maturityDate <= block.timestamp) revert InvalidMaturityDate();
        if (_targetApy == 0 || _targetApy > 5000) revert InvalidTargetApy(); // Max 50% APY
        
        pool = PoolInfo({
            token: IERC20(_token),
            tenorDays: _tenorDays,
            targetApy: _targetApy,
            maturityDate: _maturityDate,
            depositDeadline: block.timestamp + (_depositDurationDays * SECONDS_PER_DAY),
            totalDeposited: 0,
            totalRepaid: 0,
            totalYield: 0,
            depositCount: 0,
            settled: false
        });
        
        treasury = _treasury;
    }

    // ============ Deposit ============
    /**
     * @notice Deposit tokens into the pool during the open period
     * @param amount Amount of tokens to deposit
     */
    function deposit(uint256 amount) external nonReentrant whenNotPaused {
        if (amount == 0) revert ZeroAmount();
        if (block.timestamp > pool.depositDeadline) revert DepositPeriodEnded();

        // Calculate shares (1:1 on initial deposit, proportional afterwards)
        uint256 shares = pool.totalDeposited == 0 
            ? amount 
            : (amount * pool.totalDeposited) / (pool.totalDeposited);
        
        // Create position if new depositor
        if (positions[msg.sender].principal == 0) {
            depositors.push(msg.sender);
            pool.depositCount++;
        }

        Position storage pos = positions[msg.sender];
        pos.principal += amount;
        pos.shares += shares;

        pool.totalDeposited += amount;

        // Transfer tokens from user
        pool.token.safeTransferFrom(msg.sender, address(this), amount);

        emit Deposited(msg.sender, amount, shares);
    }

    // ============ Treasury Operations ============
    /**
     * @notice Close the pool for new deposits (called by owner)
     */
    function closePool() external onlyOwner {
        if (block.timestamp < pool.depositDeadline) revert DepositPeriodActive();
        emit PoolClosed(pool.totalDeposited, pool.depositCount);
    }

    /**
     * @notice Record borrower repayment (called by treasury)
     * @param amount Total amount repaid by borrower
     */
    function recordRepayment(uint256 amount) external onlyTreasury nonReentrant {
        if (block.timestamp < pool.maturityDate) revert PoolNotMatured();
        if (pool.settled) revert PoolAlreadySettled();

        pool.totalRepaid += amount;

        // Calculate yield (repayment - principal)
        if (pool.totalRepaid > pool.totalDeposited) {
            pool.totalYield = pool.totalRepaid - pool.totalDeposited;
        }

        emit RepaymentReceived(amount, pool.totalYield);
    }

    /**
     * @notice Settle the pool and enable redemptions
     */
    function settle() external onlyOwner nonReentrant {
        if (block.timestamp < pool.maturityDate) revert PoolNotMatured();
        if (pool.settled) revert PoolAlreadySettled();

        pool.settled = true;

        // Calculate yield shares for each position
        if (pool.totalYield > 0 && pool.totalDeposited > 0) {
            for (uint256 i = 0; i < depositors.length; i++) {
                address user = depositors[i];
                Position storage pos = positions[user];
                
                // Pro-rata yield distribution
                pos.yieldShare = (pos.principal * pool.totalYield) / pool.totalDeposited;
            }
        }

        emit PoolSettled(pool.totalYield);
    }

    // ============ Redemption ============
    /**
     * @notice Redeem principal + yield after pool settlement
     */
    function redeem() external nonReentrant whenNotPaused {
        Position storage pos = positions[msg.sender];
        
        if (pos.principal == 0) revert NoPosition();
        if (pos.redeemed) revert AlreadyRedeemed();
        if (!pool.settled) revert PoolNotSettled();

        uint256 principal = pos.principal;
        uint256 yield = pos.yieldShare;
        uint256 total = principal + yield;

        pos.redeemed = true;

        // Transfer principal + yield
        pool.token.safeTransfer(msg.sender, total);

        emit Redeemed(msg.sender, principal, yield);
    }

    /**
     * @notice Get position details for a user
     */
    function getPosition(address user) external view returns (
        uint256 principal,
        uint256 shares,
        uint256 yieldShare,
        bool redeemed,
        uint256 expectedYield
    ) {
        Position storage pos = positions[user];
        
        // Calculate expected yield based on target APY
        if (pos.principal > 0 && pool.totalDeposited > 0) {
            expectedYield = (pos.principal * pool.targetApy * pool.tenorDays) / (365 * BASIS_POINTS);
        }

        return (pos.principal, pos.shares, pos.yieldShare, pos.redeemed, expectedYield);
    }

    /**
     * @notice Calculate expected total payout at target APY
     */
    function calculateExpectedPayout(uint256 principal) public view returns (uint256) {
        uint256 yield = (principal * pool.targetApy * pool.tenorDays) / (365 * BASIS_POINTS);
        return principal + yield;
    }

    // ============ Admin ============
    /**
     * @notice Update treasury address
     */
    function setTreasury(address _treasury) external onlyOwner {
        treasury = _treasury;
    }

    /**
     * @notice Emergency pause
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @notice Emergency withdraw (only owner, for stuck funds)
     */
    function emergencyWithdraw(address token, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(owner(), amount);
    }

    // ============ View Functions ============
    function getPoolInfo() external view returns (PoolInfo memory) {
        return pool;
    }

    function getDepositorCount() external view returns (uint256) {
        return depositors.length;
    }

    function getAllDepositors() external view returns (address[] memory) {
        return depositors;
    }

    function isDepositOpen() external view returns (bool) {
        return block.timestamp <= pool.depositDeadline;
    }

    function timeToMaturity() external view returns (uint256) {
        if (block.timestamp >= pool.maturityDate) return 0;
        return pool.maturityDate - block.timestamp;
    }
}
