// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "./USDpb.sol";
import "./IVault.sol";

/**
 * @title Vault
 * @notice Multi-collateral vault system for USDpb
 * @dev Manages collateral deposits and USDpb minting
 */
contract Vault is IVault, ReentrancyGuard, AccessControl {
    using SafeERC20 for IERC20;

    bytes32 public constant LIQUIDATOR_ROLE = keccak256("LIQUIDATOR_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    USDpb public usdpb;
    address public oracle; // Price oracle

    // Vault ID counter
    uint256 public nextVaultId = 1;
    
    // Vault data
    mapping(uint256 => VaultData) public vaults;
    mapping(address => uint256[]) public userVaults;
    
    // Collateral configs
    struct CollateralConfig {
        bool isActive;
        uint256 collateralRatioBps; // e.g., 10500 = 105%
        uint256 liquidationRatioBps; // e.g., 10200 = 102%
        uint256 liquidationBonusBps; // e.g., 500 = 5%
    }
    mapping(address => CollateralConfig) public collateralConfigs;
    address[] public supportedCollaterals;

    // Constants
    uint256 public constant BPS_DENOMINATOR = 10000;
    uint256 public constant MIN_COLLATERAL_RATIO = 10500; // 105%

    event OracleUpdated(address indexed newOracle);
    event CollateralConfigUpdated(
        address indexed collateral,
        bool isActive,
        uint256 collateralRatioBps,
        uint256 liquidationRatioBps
    );

    constructor(address _usdpb, address _oracle) {
        usdpb = USDpb(_usdpb);
        oracle = _oracle;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function setOracle(address _oracle) external onlyRole(ADMIN_ROLE) {
        oracle = _oracle;
        emit OracleUpdated(_oracle);
    }

    function setCollateralConfig(
        address collateral,
        bool isActive,
        uint256 collateralRatioBps,
        uint256 liquidationRatioBps,
        uint256 liquidationBonusBps
    ) external onlyRole(ADMIN_ROLE) {
        require(collateralRatioBps >= MIN_COLLATERAL_RATIO, "Ratio too low");
        require(liquidationRatioBps < collateralRatioBps, "Invalid liquidation ratio");

        if (isActive && !collateralConfigs[collateral].isActive) {
            supportedCollaterals.push(collateral);
        }

        collateralConfigs[collateral] = CollateralConfig({
            isActive: isActive,
            collateralRatioBps: collateralRatioBps,
            liquidationRatioBps: liquidationRatioBps,
            liquidationBonusBps: liquidationBonusBps
        });

        emit CollateralConfigUpdated(collateral, isActive, collateralRatioBps, liquidationRatioBps);
    }

    function createVault(address collateral) external nonReentrant returns (uint256 vaultId) {
        require(collateralConfigs[collateral].isActive, "Collateral not supported");
        
        vaultId = nextVaultId++;
        vaults[vaultId] = VaultData({
            owner: msg.sender,
            collateral: collateral,
            collateralAmount: 0,
            debt: 0,
            lastUpdate: block.timestamp
        });
        userVaults[msg.sender].push(vaultId);

        emit VaultCreated(vaultId, msg.sender, collateral);
    }

    function deposit(uint256 vaultId, uint256 amount) external nonReentrant {
        VaultData storage vault = vaults[vaultId];
        require(vault.owner == msg.sender, "Not vault owner");
        require(amount > 0, "Amount must be > 0");

        IERC20(vault.collateral).safeTransferFrom(msg.sender, address(this), amount);
        vault.collateralAmount += amount;
        vault.lastUpdate = block.timestamp;

        emit CollateralDeposited(vaultId, amount);
    }

    function withdraw(uint256 vaultId, uint256 amount) external nonReentrant {
        VaultData storage vault = vaults[vaultId];
        require(vault.owner == msg.sender, "Not vault owner");
        require(amount > 0, "Amount must be > 0");
        require(vault.collateralAmount >= amount, "Insufficient collateral");

        vault.collateralAmount -= amount;
        require(getCollateralRatio(vaultId) >= getMinCollateralRatio(vault.collateral), "Ratio too low");

        IERC20(vault.collateral).safeTransfer(msg.sender, amount);
        vault.lastUpdate = block.timestamp;

        emit CollateralWithdrawn(vaultId, amount);
    }

    function mintUSDpb(uint256 vaultId, uint256 amount) external nonReentrant {
        VaultData storage vault = vaults[vaultId];
        require(vault.owner == msg.sender, "Not vault owner");
        require(amount > 0, "Amount must be > 0");

        vault.debt += amount;
        require(getCollateralRatio(vaultId) >= getMinCollateralRatio(vault.collateral), "Ratio too low");

        usdpb.mint(msg.sender, amount);
        vault.lastUpdate = block.timestamp;

        emit USDpbMinted(vaultId, amount);
    }

    function burnUSDpb(uint256 vaultId, uint256 amount) external nonReentrant {
        VaultData storage vault = vaults[vaultId];
        require(vault.owner == msg.sender, "Not vault owner");
        require(amount > 0, "Amount must be > 0");
        require(vault.debt >= amount, "Amount exceeds debt");

        vault.debt -= amount;
        usdpb.burn(msg.sender, amount);
        vault.lastUpdate = block.timestamp;

        emit USDpbBurned(vaultId, amount);
    }

    function liquidate(uint256 vaultId, uint256 debtToCover) external nonReentrant onlyRole(LIQUIDATOR_ROLE) {
        VaultData storage vault = vaults[vaultId];
        require(vault.debt > 0, "No debt to liquidate");
        
        uint256 currentRatio = getCollateralRatio(vaultId);
        CollateralConfig memory config = collateralConfigs[vault.collateral];
        require(currentRatio < config.liquidationRatioBps, "Vault not liquidatable");

        // Calculate collateral to seize with bonus
        uint256 collateralPrice = getCollateralPrice(vault.collateral);
        uint256 collateralToSeize = (debtToCover * 1e18 / collateralPrice) * (BPS_DENOMINATOR + config.liquidationBonusBps) / BPS_DENOMINATOR;
        require(collateralToSeize <= vault.collateralAmount, "Insufficient collateral");

        // Transfer USDpb from liquidator
        usdpb.transferFrom(msg.sender, address(this), debtToCover);
        usdpb.burn(address(this), debtToCover);

        // Update vault
        vault.debt -= debtToCover;
        vault.collateralAmount -= collateralToSeize;

        // Transfer collateral to liquidator
        IERC20(vault.collateral).safeTransfer(msg.sender, collateralToSeize);

        emit Liquidation(vaultId, msg.sender, debtToCover, collateralToSeize);
    }

    function getCollateralRatio(uint256 vaultId) public view returns (uint256) {
        VaultData memory vault = vaults[vaultId];
        if (vault.debt == 0) return type(uint256).max;
        
        uint256 collateralPrice = getCollateralPrice(vault.collateral);
        uint256 collateralValueUsd = vault.collateralAmount * collateralPrice / 1e18;
        
        return collateralValueUsd * BPS_DENOMINATOR / vault.debt;
    }

    function getMinCollateralRatio(address collateral) public view returns (uint256) {
        return collateralConfigs[collateral].collateralRatioBps;
    }

    function getCollateralPrice(address collateral) public view returns (uint256) {
        // TODO: Integrate with Chainlink oracle
        // For now, return $1 for stablecoins
        return 1e18;
    }

    function getUserVaults(address user) external view returns (uint256[] memory) {
        return userVaults[user];
    }
}
