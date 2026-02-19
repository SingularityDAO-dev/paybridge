import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';

@Global()
@Module({
  providers: [
    {
      provide: 'WEB3_PROVIDER',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const rpcUrl = config.get('RPC_URL') || 'http://localhost:8545';
        return new ethers.JsonRpcProvider(rpcUrl);
      },
    },
    {
      provide: 'TREASURY_SIGNER',
      inject: [ConfigService, 'WEB3_PROVIDER'],
      useFactory: (config: ConfigService, provider: ethers.Provider) => {
        const privateKey = config.get('PRIVATE_KEY');
        if (!privateKey) {
          console.warn('No PRIVATE_KEY configured - treasury operations disabled');
          return null;
        }
        return new ethers.Wallet(privateKey, provider);
      },
    },
    BlockchainService,
  ],
  exports: ['WEB3_PROVIDER', 'TREASURY_SIGNER', BlockchainService],
})
export class BlockchainModule {}
