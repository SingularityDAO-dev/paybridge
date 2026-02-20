// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title Vault
 * @notice Multi-collateral vault for USDpb backing
 * @dev Each vault holds collateral and mints USDpb against it
 */
interface IVault {
    struct VaultData {
        address owner;
        address collateral;
        uint256 collateralAmount;
        uint256 debt; // USDpb minted
        uint256 lastUpdate;
    }

    function createVault(address collateral) external returns (uint256 vaultId);
    function deposit(uint256 vaultId, uint256 amount) external;
    function withdraw(uint256 vaultId, uint256 amount) external;
    function mintUSDpb(uint256 vaultId, uint256 amount) external;
    function burnUSDpb(uint256 vaultId, uint256 amount) external;
    function liquidate(uint256 vaultId, uint256 debtToCover) external;
    function getCollateralRatio(uint256 vaultId) external view returns (uint256);
    
    event VaultCreated(uint256 indexed vaultId, address indexed owner, address collateral);
    event CollateralDeposited(uint256 indexed vaultId, uint256 amount);
    event CollateralWithdrawn(uint256 indexed vaultId, uint256 amount);
    event USDpbMinted(uint256 indexed vaultId, uint256 amount);
    event USDpbBurned(uint256 indexed vaultId, uint256 amount);
    event Liquidation(uint256 indexed vaultId, address indexed liquidator, uint256 debtCovered, uint256 collateralSeized);
}
