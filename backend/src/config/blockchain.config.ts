import { registerAs } from '@nestjs/config';

export default registerAs('blockchain', () => ({
  // Network configuration
  network: process.env.BLOCKCHAIN_NETWORK || 'hardhat',
  chainId: parseInt(process.env.CHAIN_ID, 10) || 31337,
  
  // RPC endpoints
  rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  wsUrl: process.env.WS_RPC_URL || undefined,
  
  // Contract addresses (update for each network)
  contracts: {
    flexPool: process.env.FLEX_POOL_CONTRACT || '0x0000000000000000000000000000000000000000',
    termPool: process.env.TERM_POOL_CONTRACT || '0x0000000000000000000000000000000000000000',
    pbToken: process.env.PB_TOKEN_CONTRACT || '0x0000000000000000000000000000000000000000',
    treasury: process.env.TREASURY_CONTRACT || '0x0000000000000000000000000000000000000000',
    liabifyEwa: process.env.LIABIFY_EWA_CONTRACT || '0x0000000000000000000000000000000000000000',
    yieldSources: {
      aave: process.env.AAVE_POOL_CONTRACT || '0x0000000000000000000000000000000000000000',
      compound: process.env.COMPOUND_CTOKEN_CONTRACT || '0x0000000000000000000000000000000000000000',
      morpho: process.env.MORPHO_CONTRACT || '0x0000000000000000000000000000000000000000',
    },
  },
  
  // Wallet configuration
  wallet: {
    // For testing/development - NEVER use in production
    privateKey: process.env.ADMIN_PRIVATE_KEY || '0x0000000000000000000000000000000000000000000000000000000000000000',
  },
  
  // Sync configuration
  sync: {
    startBlock: parseInt(process.env.SYNC_START_BLOCK, 10) || 0,
    confirmations: parseInt(process.env.SYNC_CONFIRMATIONS, 10) || 12,
    blockBatchSize: parseInt(process.env.SYNC_BATCH_SIZE, 10) || 1000,
    pollInterval: parseInt(process.env.SYNC_POLL_INTERVAL, 10) || 15000,
  },
  
  // Gas settings
  gas: {
    maxFeePerGas: process.env.MAX_FEE_PER_GAS || undefined,
    maxPriorityFeePerGas: process.env.MAX_PRIORITY_FEE_PER_GAS || undefined,
    gasLimitMultiplier: parseFloat(process.env.GAS_LIMIT_MULTIPLIER) || 1.2,
  },
}));