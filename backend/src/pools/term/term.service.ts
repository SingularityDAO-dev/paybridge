import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { TermPool, TermPosition, TermPoolStatus, TermPositionStatus } from '../../database/entities';

@Injectable()
export class TermService {
  constructor(
    @InjectRepository(TermPool)
    private readonly poolRepo: Repository<TermPool>,
    @InjectRepository(TermPosition)
    private readonly positionRepo: Repository<TermPosition>,
  ) {}

  async getPools(): Promise<TermPool[]> {
    return this.poolRepo.find({
      where: [
        { status: TermPoolStatus.OPEN },
        { status: TermPoolStatus.CLOSED },
      ],
    });
  }

  async getPool(id: string): Promise<TermPool> {
    const pool = await this.poolRepo.findOne({
      where: { id },
      relations: ['positions'],
    });
    if (!pool) throw new NotFoundException('Pool not found');
    return pool;
  }

  async getUserPositions(userId: string): Promise<TermPosition[]> {
    return this.positionRepo.find({
      where: { userId },
      relations: ['pool'],
    });
  }

  async getPosition(id: string): Promise<TermPosition> {
    const position = await this.positionRepo.findOne({
      where: { id },
      relations: ['pool', 'user'],
    });
    if (!position) throw new NotFoundException('Position not found');
    return position;
  }

  async processDeposit(
    poolId: string,
    userId: string,
    amount: string,
    txHash: string,
    blockNumber: number,
  ): Promise<TermPosition> {
    const pool = await this.getPool(poolId);

    if (pool.status !== TermPoolStatus.OPEN) {
      throw new BadRequestException('Pool is not open for deposits');
    }

    if (new Date() > pool.depositDeadline) {
      throw new BadRequestException('Deposit deadline has passed');
    }

    // Calculate expected yield
    const principal = parseFloat(amount);
    const apy = pool.targetApy / 100;
    const days = pool.tenorDays;
    const expectedYield = (principal * apy * days / 365).toFixed(8);

    // Update pool totals
    pool.totalDeposited = (parseFloat(pool.totalDeposited) + principal).toFixed(8);
    pool.totalDepositors = await this.positionRepo.count({ where: { poolId } });
    await this.poolRepo.save(pool);

    // Create position
    const position = this.positionRepo.create({
      poolId,
      userId,
      principal: amount,
      expectedYield,
      maturityDate: pool.maturityDate,
      depositTxHash: txHash,
      depositBlockNumber: blockNumber,
    });

    return this.positionRepo.save(position);
  }

  async closePoolForDeposits(poolId: string): Promise<TermPool> {
    const pool = await this.getPool(poolId);
    pool.status = TermPoolStatus.CLOSED;
    return this.poolRepo.save(pool);
  }

  async processMaturity(poolId: string, totalRepaid: string): Promise<TermPool> {
    const pool = await this.getPool(poolId);
    
    pool.status = TermPoolStatus.SETTLING;
    pool.totalRepaid = totalRepaid;
    
    const totalExpected = parseFloat(pool.totalDeposited) + parseFloat(pool.totalYieldDistributed);
    const actualYield = Math.max(0, parseFloat(totalRepaid) - parseFloat(pool.totalDeposited));
    
    pool.totalYieldDistributed = actualYield.toFixed(8);
    
    // Update all positions
    const positions = await this.positionRepo.find({ where: { poolId } });
    for (const position of positions) {
      const share = parseFloat(position.principal) / parseFloat(pool.totalDeposited);
      position.actualYield = (actualYield * share).toFixed(8);
      position.status = TermPositionStatus.MATURED;
      await this.positionRepo.save(position);
    }

    pool.status = TermPoolStatus.MATURED;
    return this.poolRepo.save(pool);
  }

  async processRedemption(
    positionId: string,
    txHash: string,
  ): Promise<TermPosition> {
    const position = await this.getPosition(positionId);
    
    if (position.status !== TermPositionStatus.MATURED) {
      throw new BadRequestException('Position is not matured yet');
    }

    position.status = TermPositionStatus.REDEEMED;
    position.redeemTxHash = txHash;
    position.redeemedAt = new Date();

    return this.positionRepo.save(position);
  }

  async getMaturedPools(): Promise<TermPool[]> {
    return this.poolRepo.find({
      where: {
        status: TermPoolStatus.CLOSED,
        maturityDate: LessThan(new Date()),
      },
    });
  }

  async getPendingRedemptions(poolId: string): Promise<TermPosition[]> {
    return this.positionRepo.find({
      where: {
        poolId,
        status: TermPositionStatus.MATURED,
      },
    });
  }
}
