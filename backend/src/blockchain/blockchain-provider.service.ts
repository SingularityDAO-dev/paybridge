import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers, JsonRpcProvider, WebSocketProvider, Wallet } from 'ethers';
import Web3 from 'web3';

@Injectable()
export class BlockchainProviderService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainProviderService.name);
  private ethersProvider: JsonRpcProvider | WebSocketProvider;
  private web3Provider: Web3;
  private adminWallet: Wallet;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.initializeProviders();
  }

  private initializeProviders(): void {
    const rpcUrl = this.configService.get<string>('blockchain.rpcUrl');
    const wsUrl = this.configService.get<string>('blockchain.wsUrl');
    const privateKey = this.configService.get<string>('blockchain.wallet.privateKey');

    // Initialize Ethers provider
    if (wsUrl) {
      try {
        this.ethersProvider = new WebSocketProvider(wsUrl);
        this.logger.log('WebSocket provider initialized');
      } catch (error) {
        this.logger.warn('Failed to initialize WebSocket provider, falling back to HTTP');
        this.ethersProvider = new JsonRpcProvider(rpcUrl);
      }
    } else {
      this.ethersProvider = new JsonRpcProvider(rpcUrl);
      this.logger.log('HTTP provider initialized');
    }

    // Initialize Web3 provider
    this.web3Provider = new Web3(rpcUrl);

    // Initialize admin wallet if private key provided
    if (privateKey && privateKey !== '0x0000000000000000000000000000000000000000000000000000000000000000') {
      this.adminWallet = new Wallet(privateKey, this.ethersProvider);
      this.logger.log(`Admin wallet initialized: ${this.adminWallet.address}`);
    }

    this.logger.log('Blockchain providers initialized successfully');
  }

  getEthersProvider(): JsonRpcProvider | WebSocketProvider {
    return this.ethersProvider;
  }

  getWeb3Provider(): Web3 {
    return this.web3Provider;
  }

  getAdminWallet(): Wallet {
    return this.adminWallet;
  }

  async getBlockNumber(): Promise<number> {
    return this.ethersProvider.getBlockNumber();
  }

  async getBalance(address: string): Promise<bigint> {
    return this.ethersProvider.getBalance(address);
  }

  async getNetwork(): Promise<{ chainId: bigint; name: string }> {
    return this.ethersProvider.getNetwork();
  }
}