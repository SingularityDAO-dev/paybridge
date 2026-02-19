import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BlockchainProviderService } from './blockchain-provider.service';
import { ContractService } from './contract.service';

@Injectable()
export class EventListenerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventListenerService.name);
  private listeners: any[] = [];
  private isRunning = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly providerService: BlockchainProviderService,
    private readonly contractService: ContractService,
  ) {}

  async onModuleInit() {
    const enableSync = this.configService.get('app.features.enableSync');
    if (enableSync) {
      await this.startListeners();
    }
  }

  onModuleDestroy() {
    this.stopListeners();
  }

  async startListeners(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.logger.log('Starting blockchain event listeners...');

    // Setup Flex Pool listeners
    await this.setupFlexPoolListeners();

    // Setup Term Pool listeners
    await this.setupTermPoolListeners();

    // Setup Treasury listeners
    await this.setupTreasuryListeners();

    this.isRunning = true;
    this.logger.log('Blockchain event listeners started');
  }

  stopListeners(): void {
    this.logger.log('Stopping blockchain event listeners...');
    
    for (const listener of this.listeners) {
      try {
        listener.removeAllListeners();
      } catch (error) {
        this.logger.error('Error removing listener:', error.message);
      }
    }
    
    this.listeners = [];
    this.isRunning = false;
    this.logger.log('Blockchain event listeners stopped');
  }

  private async setupFlexPoolListeners(): Promise<void> {
    const flexPool = this.contractService.getContract('flexPool');
    if (!flexPool) {
      this.logger.warn('Flex Pool contract not available, skipping listeners');
      return;
    }

    // Listen for deposits
    const depositFilter = flexPool.filters.Deposit();
    flexPool.on(depositFilter, async (sender, owner, assets, shares, event) => {
      this.logger.log(`Flex Pool Deposit: ${owner} deposited ${assets.toString()} assets, received ${shares.toString()} shares`);
      // Emit event for sync service to handle
    });

    // Listen for withdrawals
    const withdrawFilter = flexPool.filters.Withdraw();
    flexPool.on(withdrawFilter, async (sender, receiver, owner, assets, shares, event) => {
      this.logger.log(`Flex Pool Withdraw: ${owner} withdrew ${assets.toString()} assets, burned ${shares.toString()} shares`);
    });

    // Listen for yield harvests
    const harvestFilter = flexPool.filters.YieldHarvested();
    flexPool.on(harvestFilter, async (amount, timestamp, event) => {
      this.logger.log(`Flex Pool Yield Harvested: ${amount.toString()} at ${timestamp.toString()}`);
    });

    this.listeners.push(flexPool);
  }

  private async setupTermPoolListeners(): Promise<void> {
    const termPool = this.contractService.getContract('termPool');
    if (!termPool) {
      this.logger.warn('Term Pool contract not available, skipping listeners');
      return;
    }

    // Listen for term deposits
    const depositFilter = termPool.filters.TermDeposit();
    termPool.on(depositFilter, async (user, positionId, amount, maturity, event) => {
      this.logger.log(`Term Pool Deposit: ${user} created position ${positionId.toString()} with ${amount.toString()} until ${maturity.toString()}`);
    });

    // Listen for redemptions
    const redeemFilter = termPool.filters.TermRedeem();
    termPool.on(redeemFilter, async (user, positionId, amount, yield, event) => {
      this.logger.log(`Term Pool Redeem: ${user} redeemed position ${positionId.toString()} for ${amount.toString()} + ${yield.toString()} yield`);
    });

    this.listeners.push(termPool);
  }

  private async setupTreasuryListeners(): Promise<void> {
    const treasury = this.contractService.getContract('treasury');
    if (!treasury) {
      this.logger.warn('Treasury contract not available, skipping listeners');
      return;
    }

    // Listen for treasury deposits
    const depositFilter = treasury.filters.TreasuryDeposit();
    treasury.on(depositFilter, async (token, amount, event) => {
      this.logger.log(`Treasury Deposit: ${amount.toString()} of ${token}`);
    });

    // Listen for treasury withdrawals
    const withdrawFilter = treasury.filters.TreasuryWithdrawal();
    treasury.on(withdrawFilter, async (token, amount, to, event) => {
      this.logger.log(`Treasury Withdrawal: ${amount.toString()} of ${token} to ${to}`);
    });

    this.listeners.push(treasury);
  }
}