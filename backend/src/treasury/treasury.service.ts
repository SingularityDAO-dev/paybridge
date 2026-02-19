import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TreasuryBalance, TreasuryTransaction, TransactionType, TransactionStatus, AssetType } from '../database/entities';

@Injectable()
export class TreasuryService {
  constructor(
    @InjectRepository(TreasuryBalance)
    private readonly balanceRepo: Repository<TreasuryBalance>,
    @InjectRepository(TreasuryTransaction)
    private readonly transactionRepo: Repository<TreasuryTransaction>,
  ) {}

  async getBalances(): Promise<TreasuryBalance[]> {
    return this.balanceRepo.find();
  }

  async getBalanceByToken(token: string): Promise<TreasuryBalance | null> {
    return this.balanceRepo.findOne({ where: { token } });
  }

  async getTransactions(type?: TransactionType): Promise<TreasuryTransaction[]> {
    const where = type ? { type } : {};
    return this.transactionRepo.find({
      where,
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async recordTransaction(data: Partial<TreasuryTransaction>): Promise<TreasuryTransaction> {
    const tx = this.transactionRepo.create(data);
    return this.transactionRepo.save(tx);
  }

  async updateBalance(
    token: string,
    assetType: AssetType,
    updates: Partial<TreasuryBalance>,
  ): Promise<TreasuryBalance> {
    let balance = await this.balanceRepo.findOne({ where: { token, assetType } });
    
    if (!balance) {
      balance = this.balanceRepo.create({ token, assetType, ...updates });
    } else {
      Object.assign(balance, updates);
    }
    
    return this.balanceRepo.save(balance);
  }

  async getAllocationSummary(): Promise<{
    totalAssets: string;
    flexAllocation: string;
    termAllocation: string;
    liquidityReserve: string;
    pendingDrawdown: string;
  }> {
    const balances = await this.balanceRepo.find();
    
    const summary = balances.reduce(
      (acc, b) => ({
        totalAssets: (parseFloat(acc.totalAssets) + parseFloat(b.balance)).toFixed(8),
        flexAllocation: (parseFloat(acc.flexAllocation) + parseFloat(b.allocatedToFlex)).toFixed(8),
        termAllocation: (parseFloat(acc.termAllocation) + parseFloat(b.allocatedToTerm)).toFixed(8),
        liquidityReserve: (parseFloat(acc.liquidityReserve) + parseFloat(b.liquidityReserve)).toFixed(8),
        pendingDrawdown: (parseFloat(acc.pendingDrawdown) + parseFloat(b.pendingDrawdown)).toFixed(8),
      }),
      { totalAssets: '0', flexAllocation: '0', termAllocation: '0', liquidityReserve: '0', pendingDrawdown: '0' },
    );
    
    return summary;
  }

  async processDrawdown(
    token: string,
    amount: string,
    borrowerAddress: string,
  ): Promise<TreasuryTransaction> {
    // Record transaction
    const tx = await this.recordTransaction({
      type: TransactionType.DRAWDOWN,
      token,
      amount,
      toAddress: borrowerAddress,
      status: TransactionStatus.PENDING,
    });

    // Update balance
    const balance = await this.getBalanceByToken(token);
    if (balance) {
      balance.pendingDrawdown = (parseFloat(balance.pendingDrawdown) + parseFloat(amount)).toFixed(8);
      balance.liquidityReserve = (parseFloat(balance.liquidityReserve) - parseFloat(amount)).toFixed(8);
      await this.balanceRepo.save(balance);
    }

    return tx;
  }

  async processRepayment(
    token: string,
    amount: string,
    borrowerAddress: string,
  ): Promise<TreasuryTransaction> {
    const tx = await this.recordTransaction({
      type: TransactionType.REPAYMENT,
      token,
      amount,
      fromAddress: borrowerAddress,
      status: TransactionStatus.PENDING,
    });

    // Update balance
    const balance = await this.getBalanceByToken(token);
    if (balance) {
      balance.balance = (parseFloat(balance.balance) + parseFloat(amount)).toFixed(8);
      balance.pendingDrawdown = Math.max(0, parseFloat(balance.pendingDrawdown) - parseFloat(amount)).toFixed(8);
      await this.balanceRepo.save(balance);
    }

    return tx;
  }

  async confirmTransaction(txHash: string, blockNumber: number): Promise<void> {
    await this.transactionRepo.update(
      { txHash },
      { 
        status: TransactionStatus.CONFIRMED, 
        blockNumber,
        confirmedAt: new Date(),
      },
    );
  }
}
