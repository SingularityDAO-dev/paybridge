# USDpb - Paybridge USD Stablecoin

A multi-collateral, yield-bearing stablecoin backed by real-world and digital assets.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        USDpb                                 │
│                   (ERC-20 Token)                             │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌──────────────┐    ┌────────────────┐    ┌──────────────────┐
│     PSM      │    │     Vault      │    │ InterestRate     │
│  (Peg        │    │  (Multi-coll   │    │    Module        │
│  Stability   │    │   vaults)      │    │                  │
│   Module)    │    │                │    │                  │
└──────────────┘    └────────────────┘    └──────────────────┘
        │                     │
        │                     │
        ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Collateral Assets                         │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌──────────────────┐  │
│  │  USDT  │  │  USDC  │  │  DAI   │  │  RWA Tokens      │  │
│  └────────┘  └────────┘  └────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Components

### 1. USDpb.sol
The core ERC-20 stablecoin token.
- 6 decimals (USDT compatible)
- Mint/burn controlled by Vault and PSM
- Pausable for emergencies

### 2. PegStabilityModule.sol (PSM)
1:1 mint/redeem with USDT for arbitrage.
- 0.1% fee on mint/redeem
- Daily limits for safety
- Maintains peg through arbitrage

### 3. Vault.sol
Multi-collateral vault system.
- Deposit collateral, mint USDpb
- Minimum 105% collateral ratio
- Liquidation at 102% ratio
- 5% liquidation bonus for liquidators

### 4. InterestRateModule.sol
Dynamic stability fees based on utilization.
- Base rate + variable slope
- Optimal utilization target (80%)
- Interest accrues to protocol

## Key Parameters

| Parameter | Value | Description |
|-----------|-------|-------------|
| Min Collateral Ratio | 105% | Minimum for new debt |
| Liquidation Ratio | 102% | Liquidation threshold |
| Liquidation Bonus | 5% | Incentive for liquidators |
| PSM Fee | 0.1% | Mint/redeem fee |
| Daily PSM Limit | 1M USDpb | Safety limit |

## Usage

### Via PSM (Simple)
```solidity
// Mint USDpb with USDT
psm.mint(1000000000); // 1000 USDT -> 999 USDpb

// Redeem USDpb for USDT
psm.redeem(1000000000); // 1000 USDpb -> 999 USDT
```

### Via Vault (Advanced)
```solidity
// Create vault
uint256 vaultId = vault.createVault(USDC_ADDRESS);

// Deposit collateral
vault.deposit(vaultId, 1000000000); // 1000 USDC

// Mint USDpb
vault.mintUSDpb(vaultId, 500000000); // 500 USDpb

// Maintain 105%+ collateral ratio
```

## Integration

Connect to TERM/FLEX pools for yield:
1. User deposits USDC -> gets USDpb
2. USDpb deposited into TERM Pool
3. Yield distributed to USDpb holders

## Roadmap

- [x] Basic ERC-20
- [x] PSM (1:1 USDT)
- [x] Multi-collateral vaults
- [x] Interest rate module
- [ ] Chainlink oracle integration
- [ ] Liquidation bots
- [ ] Governance integration
- [ ] Emergency shutdown
