# Paybridge Contracts

## Architecture

```
contracts/
├── core/
│   ├── USDpb.sol          # ERC20 stablecoin (6 decimals)
│   ├── SOLV.sol           # Liquid yield-bearing token
│   └── VEST.sol           # Term-based fixed yield token
├── psm/
│   └── PegStabilityModule.sol  # 1:1 USDT <> USDpb
├── risk/
│   └── CreditEnforcer.sol      # Automated risk management
├── lending/
│   └── LendingMarket.sol       # Collateralized borrowing
└── mocks/
    └── MockTokens.sol          # Test mocks
```

## Products

### USDpb (Paybridge USD)
- 6 decimals (USDT/USDC compatible)
- Mintable only by PSM and LendingMarket
- Pausable by admin

### SOLV (Savings)
- Liquid yield-bearing token
- Daily interest accrual
- Micro burn fee = 1 day interest on redemption
- Yield rate set by governance

### VEST (Term)
- Fixed maturity tokens
- Monthly/quarterly/yearly coupons
- Redeem at face value after maturity
- Multiple concurrent terms supported

### PSM (Peg Stability Module)
- 1:1 mint/redeem USDpb <-> USDT
- 0.1% fee
- Daily mint/redeem limits
- Maintains peg through arbitrage

### Credit Enforcer
- Monitors 3 risk ratios (all @ 105% threshold):
  - Liquidity Ratio: 30-day redemption capacity
  - Asset Ratio: Solvency (assets/liabilities)
  - Equity Ratio: Capital adequacy
- Auto-triggers asset sales if ratios drop
- Keeper/guardian operated

### Lending Market
- Variable and fixed rate borrowing
- Multi-asset collateral support
- Interest rate model
- Liquidation mechanism

## Testing

```bash
# Install dependencies
forge install

# Run tests
forge test

# Coverage
forge coverage

# Deploy local
forge script script/DeployPaybridge.s.sol --rpc-url anvil --broadcast
```

## Deployment Addresses

| Contract | Address | Network |
|----------|---------|---------|
| USDpb | TBD | TBD |
| SOLV | TBD | TBD |
| VEST | TBD | TBD |
| PSM | TBD | TBD |
| Credit Enforcer | TBD | TBD |
| Lending Market | TBD | TBD |

## Security

- All contracts use OpenZeppelin
- Role-based access control
- Reentrancy guards on external entrypoints
- Pausable for emergency stops
- 105% safeguarding thresholds on all ratios
