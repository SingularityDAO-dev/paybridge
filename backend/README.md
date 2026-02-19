# Paybridge Backend

## Project Structure

```
src/
├── app.module.ts              # Root module
├── main.ts                    # Entry point
├── config/                    # Configuration files
├── database/                  # Database entities & migrations
│   ├── entities/              # TypeORM entities
│   └── database.module.ts
├── blockchain/                # Web3 integration
│   ├── blockchain.module.ts
│   ├── blockchain.service.ts
│   └── abis.ts
├── pools/                     # Pool management
│   ├── pools.module.ts
│   ├── flex/                  # FLEX Pool (DeFi yield)
│   │   ├── flex.module.ts
│   │   ├── flex.service.ts
│   │   └── flex.controller.ts
│   └── term/                  # TERM Pool (fixed-term)
│       ├── term.module.ts
│       ├── term.service.ts
│       └── term.controller.ts
├── treasury/                  # Treasury orchestration
│   ├── treasury.module.ts
│   ├── treasury.service.ts
│   └── treasury.controller.ts
├── investors/                 # Investor portal APIs
│   ├── investors.module.ts
│   ├── investors.service.ts
│   └── investors.controller.ts
├── borrowers/                 # Borrower portal APIs (Liabify)
│   ├── borrowers.module.ts
│   ├── borrowers.service.ts
│   └── borrowers.controller.ts
├── admin/                     # Admin console APIs
│   ├── admin.module.ts
│   ├── admin.service.ts
│   └── admin.controller.ts
├── sync/                      # Blockchain sync
│   ├── sync.module.ts
│   ├── sync.service.ts
│   └── sync.controller.ts
└── jobs/                      # Background jobs (BullMQ)
    ├── jobs.module.ts
    ├── flex-harvest.processor.ts
    ├── term-maturity.processor.ts
    └── treasury-ops.processor.ts
```

## API Endpoints

### Investor Portal
- `POST /investors/auth/nonce` - Generate SIWE nonce
- `POST /investors/auth/verify` - Verify signature & login
- `GET /investors/:walletAddress` - Get user profile
- `GET /investors/:walletAddress/portfolio` - Portfolio summary
- `GET /investors/:walletAddress/portfolio/detailed` - Detailed positions

### FLEX Pool
- `GET /pools/flex` - List active pools
- `GET /pools/flex/:id` - Pool details
- `GET /pools/flex/user/:userId/positions` - User positions

### TERM Pool
- `GET /pools/term` - List pools
- `GET /pools/term/:id` - Pool details
- `GET /pools/term/user/:userId/positions` - User positions

### Borrower Portal (Liabify)
- `GET /borrowers/:id/profile` - Borrower profile
- `GET /borrowers/:id/metrics` - Credit metrics
- `POST /borrowers/:id/drawdowns` - Request drawdown
- `POST /borrowers/:id/repayments` - Submit repayment

### Treasury
- `GET /treasury/balances` - Treasury balances
- `GET /treasury/allocation` - Allocation summary
- `GET /treasury/transactions` - Transaction history

### Admin Console
- `GET /admin/dashboard` - Dashboard stats
- `GET /admin/users` - List users
- `POST /admin/pools/flex` - Create FLEX pool
- `POST /admin/pools/term` - Create TERM pool
- `POST /admin/borrowers` - Create borrower profile

## Running Locally

```bash
# 1. Start infrastructure
docker-compose up -d postgres redis

# 2. Install dependencies
npm install

# 3. Copy and configure environment
cp .env.example .env
# Edit .env with your values

# 4. Run migrations
npm run migration:run

# 5. Start dev server
npm run start:dev
```

## MVP Features

- ✅ FLEX Pool: Deposit/withdraw, yield tracking
- ✅ TERM Pool: Fixed-term deposits, maturity processing
- ✅ Treasury: Balance tracking, drawdown/repayment flow
- ✅ Investor Portal: Portfolio view, SIWE auth
- ✅ Borrower Portal: Liabify drawdowns & repayments
- ✅ Admin Console: Pool management, borrower onboarding
- ✅ Blockchain Sync: Event ingestion, reconciliation
- ✅ Background Jobs: Yield harvesting, maturity processing
