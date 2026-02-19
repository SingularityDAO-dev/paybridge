import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FlexPool, FlexPosition, FlexPoolStatus, FlexPositionStatus } from '../../database/entities';

@Injectable()
export class FlexService {
  constructor(
    @InjectRepository(FlexPool)
    private readonly poolRepo: Repository<FlexPool>,
    @InjectRepository(FlexPosition)
    private readonly positionRepo: Repository<FlexPosition>,
  ) {}

  async getPools(): Promise<FlexPool[]> {
    return this.poolRepo.find({ where: { status: FlexPoolStatus.ACTIVE } });
  }

  async getPool(id: string): Promise<FlexPool> {
    const pool = await this.poolRepo.findOne({ 
      where: { id },
      relations: ['positions'],
    });
    if (!pool) throw new NotFoundException('Pool not found');
    return pool;
  }

  async getUserPositions(userId: string): Promise<FlexPosition[]> {
    return this.positionRepo.find({
      where: { userId },
      relations: ['pool'],
    });
  }

  async getPosition(id: string): Promise<FlexPosition> {
    const position = await this.positionRepo.findOne({
      where: { id },
      relations: ['pool', 'user'],
    });
    if (!position) throw new NotFoundException('Position not found');
    return position;
  }

  async calculateSharePrice(poolId: string): Promise<string> {
    const pool = await this.getPool(poolId);
    const totalAssets = parseFloat(pool.totalDeposited) + parseFloat(pool.totalYieldAccrued);
    const totalShares = parseFloat(pool.totalDeposited) || 1; // Prevent div by zero
    return (totalAssets / totalShares).toFixed(8);
  }

  async processDeposit(
    poolId: string,
    userId: string,
    amount: string,
    txHash: string,
    blockNumber: number,
  ): Promise<FlexPosition> {
    const pool = await this.getPool(poolId);
    const sharePrice = await this.calculateSharePrice(poolId);
    const shares = (parseFloat(amount) / parseFloat(sharePrice)).toFixed(8);

    // Update pool totals
    pool.totalDeposited = (parseFloat(pool.totalDeposited) + parseFloat(amount)).toFixed(8);
    pool.totalDepositors = await this.positionRepo.count({ where: { poolId } });
    await this.poolRepo.save(pool);

    // Create position
    const position = this.positionRepo.create({
      poolId,
      userId,
      principal: amount,
      entrySharePrice: sharePrice,
      shares,
      depositTxHash: txHash,
      depositBlockNumber: blockNumber,
    });

    return this.positionRepo.save(position);
  }

  async processWithdrawal(
    positionId: string,
    shares: string,
    txHash: string,
  ): Promise<FlexPosition> {
    const position = await this.getPosition(positionId);
    const pool = await this.getPool(position.poolId);
    const sharePrice = await this.calculateSharePrice(pool.id);

    const assets = parseFloat(shares) * parseFloat(sharePrice);
    
    // Update position
    position.shares = (parseFloat(position.shares) - parseFloat(shares)).toFixed(8);
    position.totalWithdrawn = (parseFloat(position.totalWithdrawn) + assets).toFixed(8);
    position.yieldAccrued = (parseFloat(position.yieldAccrued) + (assets - parseFloat(position.principal))).toFixed(8);
    
    if (parseFloat(position.shares) <= 0) {
      position.status = FlexPositionStatus.WITHDRAWN;
      position.withdrawnAt = new Date();
    }

    // Update pool
    pool.totalDeposited = (parseFloat(pool.totalDeposited) - assets).toFixed(8);
    await this.poolRepo.save(pool);

    return this.positionRepo.save(position);
  }

  async updateYield(poolId: string, newYield: string): Promise<void> {
    const pool = await this.getPool(poolId);
    pool.totalYieldAccrued = newYield;
    await this.poolRepo.save(pool);
  }
}
