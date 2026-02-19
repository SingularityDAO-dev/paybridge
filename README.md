# Paybridge Smart Contracts

Fixed-term yield pools for real-world asset (RWA) backed lending.

## TERM Pool

A fixed-term deposit vault that:
- Accepts deposits during an open period
- Locks funds until maturity
- Distributes yield from borrower repayments
- Supports pro-rata yield distribution

### Usage

```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Run tests
npm test

# Start local node
npm run node

# Deploy locally
npm run deploy:local
```

### Environment Variables

```bash
SEPOLIA_RPC_URL=https://...
PRIVATE_KEY=0x...
ETHERSCAN_API_KEY=...
```
