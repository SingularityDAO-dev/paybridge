// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title InterestRateModule
 * @notice Dynamic stability fees for USDpb
 * @dev Adjusts rates based on collateral utilization
 */
contract InterestRateModule is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    struct InterestRateConfig {
        uint256 baseRateBps;           // Base annual rate (e.g., 200 = 2%)
        uint256 optimalUtilization;    // Target utilization (e.g., 8000 = 80%)
        uint256 slope1Bps;             // Slope before optimal (e.g., 400 = 4%)
        uint256 slope2Bps;             // Slope after optimal (e.g., 1000 = 10%)
    }

    mapping(address => InterestRateConfig) public collateralRates;
    mapping(uint256 => uint256) public vaultDebtSnapshot; // vaultId => last accrued debt
    mapping(uint256 => uint256) public lastAccrualTime;

    uint256 public constant BPS_DENOMINATOR = 10000;
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    event InterestAccrued(uint256 indexed vaultId, uint256 interest);
    event RateConfigUpdated(
        address indexed collateral,
        uint256 baseRateBps,
        uint256 optimalUtilization,
        uint256 slope1Bps,
        uint256 slope2Bps
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function setInterestRateConfig(
        address collateral,
        uint256 baseRateBps,
        uint256 optimalUtilization,
        uint256 slope1Bps,
        uint256 slope2Bps
    ) external onlyRole(ADMIN_ROLE) {
        collateralRates[collateral] = InterestRateConfig({
            baseRateBps: baseRateBps,
            optimalUtilization: optimalUtilization,
            slope1Bps: slope1Bps,
            slope2Bps: slope2Bps
        });

        emit RateConfigUpdated(collateral, baseRateBps, optimalUtilization, slope1Bps, slope2Bps);
    }

    /**
     * @notice Calculate current interest rate based on utilization
     * @param collateral The collateral asset
     * @param utilizationBps Current utilization (debt / supply) in bps
     */
    function getInterestRate(address collateral, uint256 utilizationBps) public view returns (uint256) {
        InterestRateConfig memory config = collateralRates[collateral];
        
        if (config.optimalUtilization == 0) {
            return config.baseRateBps;
        }

        if (utilizationBps <= config.optimalUtilization) {
            // Slope 1: Linear increase from 0 to optimal
            return config.baseRateBps + (utilizationBps * config.slope1Bps / config.optimalUtilization);
        } else {
            // Slope 2: Sharp increase after optimal
            uint256 excessUtilization = utilizationBps - config.optimalUtilization;
            uint256 maxExcess = BPS_DENOMINATOR - config.optimalUtilization;
            return config.baseRateBps + config.slope1Bps + (excessUtilization * config.slope2Bps / maxExcess);
        }
    }

    /**
     * @notice Calculate accrued interest for a vault
     */
    function calculateInterest(
        uint256 vaultId,
        address collateral,
        uint256 debt,
        uint256 utilizationBps
    ) public view returns (uint256) {
        uint256 lastAccrual = lastAccrualTime[vaultId];
        if (lastAccrual == 0 || debt == 0) return 0;

        uint256 timeElapsed = block.timestamp - lastAccrual;
        uint256 annualRate = getInterestRate(collateral, utilizationBps);
        
        // Compound interest: debt * (1 + rate)^time - debt
        // Simplified linear approximation for short periods
        return debt * annualRate * timeElapsed / (SECONDS_PER_YEAR * BPS_DENOMINATOR);
    }

    /**
     * @notice Accrue interest for a vault
     * @return newDebt Total debt after interest accrual
     */
    function accrueInterest(
        uint256 vaultId,
        address collateral,
        uint256 currentDebt,
        uint256 utilizationBps
    ) external returns (uint256 newDebt) {
        uint256 interest = calculateInterest(vaultId, collateral, currentDebt, utilizationBps);
        
        if (interest > 0) {
            newDebt = currentDebt + interest;
            vaultDebtSnapshot[vaultId] = newDebt;
            emit InterestAccrued(vaultId, interest);
        } else {
            newDebt = currentDebt;
        }

        lastAccrualTime[vaultId] = block.timestamp;
    }

    /**
     * @notice Get APY for a collateral type at current utilization
     */
    function getAPY(address collateral, uint256 utilizationBps) external view returns (uint256) {
        return getInterestRate(collateral, utilizationBps);
    }
}
