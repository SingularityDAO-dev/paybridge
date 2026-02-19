// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "../core/USDpb.sol";
import "../core/SOLV.sol";
import "../core/VEST.sol";

/**
 * @title CreditEnforcer
 * @notice Automated risk management - enforces solvency ratios
 * @dev Monitors liquidity, asset, and equity ratios. Triggers asset sales if below 105%
 */
contract CreditEnforcer is AccessControl, Pausable {
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");
    bytes32 public constant KEEPER_ROLE = keccak256("KEEPER_ROLE");

    USDpb public usdpb;
    SOLV public solv;
    VEST public vest;

    // Risk thresholds (in basis points, 10500 = 105%)
    uint256 public constant THRESHOLD_BPS = 10500;
    uint256 public constant BPS_DENOMINATOR = 10000;

    // Asset valuation oracle
    address public balanceSheetOracle;

    // Risk ratios (reported by oracle)
    uint256 public liquidityRatio;  // Liquid assets / 30-day redemptions
    uint256 public assetRatio;      // Total assets / Total liabilities
    uint256 public equityRatio;     // Equity / Risk-weighted assets

    // Enforcer state
    bool public enforcementActive;
    uint256 public lastEnforcement;

    event RatiosUpdated(uint256 liquidity, uint256 asset, uint256 equity);
    event EnforcementTriggered(string ratioType, uint256 value);
    event AssetSale(address indexed asset, uint256 amount, uint256 proceeds);
    event OracleUpdated(address indexed oracle);

    constructor(
        address _usdpb,
        address _solv,
        address _vest,
        address _oracle
    ) {
        usdpb = USDpb(_usdpb);
        solv = SOLV(_solv);
        vest = VEST(_vest);
        balanceSheetOracle = _oracle;
        
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        enforcementActive = true;
    }

    function setOracle(address _oracle) external onlyRole(DEFAULT_ADMIN_ROLE) {
        balanceSheetOracle = _oracle;
        emit OracleUpdated(_oracle);
    }

    /**
     * @notice Update risk ratios from oracle
     * @dev Called by keeper or guardian
     */
    function updateRatios(
        uint256 _liquidity,
        uint256 _asset,
        uint256 _equity
    ) external onlyRole(GUARDIAN_ROLE) {
        liquidityRatio = _liquidity;
        assetRatio = _asset;
        equityRatio = _equity;
        
        emit RatiosUpdated(_liquidity, _asset, _equity);

        // Check if enforcement needed
        if (enforcementActive) {
            _checkAndEnforce();
        }
    }

    /**
     * @notice Trigger enforcement manually
     */
    function triggerEnforcement() external onlyRole(KEEPER_ROLE) whenNotPaused {
        _checkAndEnforce();
    }

    /**
     * @dev Internal enforcement logic
     */
    function _checkAndEnforce() internal {
        // Check liquidity ratio (< 105%)
        if (liquidityRatio < THRESHOLD_BPS) {
            _enforceLiquidity();
            emit EnforcementTriggered("liquidity", liquidityRatio);
        }

        // Check asset ratio (< 105%)
        if (assetRatio < THRESHOLD_BPS) {
            _enforceSolvency();
            emit EnforcementTriggered("asset", assetRatio);
        }

        // Check equity ratio (< 105%)
        if (equityRatio < THRESHOLD_BPS) {
            _enforceCapital();
            emit EnforcementTriggered("equity", equityRatio);
        }

        lastEnforcement = block.timestamp;
    }

    /**
     * @dev Sell assets to increase liquidity
     */
    function _enforceLiquidity() internal {
        // Sell liquid assets to meet 30-day redemption needs
        // Implementation would interact with DEX or OTC desk
    }

    /**
     * @dev Sell assets to restore solvency
     */
    function _enforceSolvency() internal {
        // Calculate shortfall and sell assets
        // Prioritize selling less liquid assets first
    }

    /**
     * @dev Sell risky assets to restore capital adequacy
     */
    function _enforceCapital() internal {
        // Reduce exposure to risky assets
        // Sell highest risk-weighted assets first
    }

    function toggleEnforcement() external onlyRole(DEFAULT_ADMIN_ROLE) {
        enforcementActive = !enforcementActive;
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @notice Get current risk status
     */
    function getRiskStatus() external view returns (
        bool liquidityHealthy,
        bool assetHealthy,
        bool equityHealthy,
        bool healthy
    ) {
        liquidityHealthy = liquidityRatio >= THRESHOLD_BPS;
        assetHealthy = assetRatio >= THRESHOLD_BPS;
        equityHealthy = equityRatio >= THRESHOLD_BPS;
        healthy = liquidityHealthy && assetHealthy && equityHealthy;
    }
}
