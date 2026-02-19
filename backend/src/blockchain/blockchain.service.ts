import { Injectable, Inject } from '@nestjs/common';
import { ethers, Contract } from 'ethers';

@Injectable()
export class BlockchainService {
  constructor(
    @Inject('WEB3_PROVIDER') private readonly provider: ethers.Provider,
    @Inject('TREASURY_SIGNER') private readonly signer: ethers.Wallet | null,
  ) {}

  getProvider(): ethers.Provider {
    return this.provider;
  }

  getSigner(): ethers.Wallet | null {
    return this.signer;
  }

  getContract(address: string, abi: any): Contract {
    if (this.signer) {
      return new Contract(address, abi, this.signer);
    }
    return new Contract(address, abi, this.provider);
  }

  async getBlockNumber(): Promise<number> {
    return this.provider.getBlockNumber();
  }

  async getBalance(address: string): Promise<string> {
    const balance = await this.provider.getBalance(address);
    return ethers.formatUnits(balance, 18);
  }

  async getTokenBalance(tokenAddress: string, walletAddress: string, decimals: number = 18): Promise<string> {
    const abi = ['function balanceOf(address) view returns (uint256)'];
    const contract = new Contract(tokenAddress, abi, this.provider);
    const balance = await contract.balanceOf(walletAddress);
    return ethers.formatUnits(balance, decimals);
  }

  async waitForTransaction(txHash: string, confirmations: number = 1): Promise<ethers.TransactionReceipt> {
    return this.provider.waitForTransaction(txHash, confirmations);
  }
}
