import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { 
  User, 
  UserRole, 
  FlexPool, 
  TermPool, 
  TermPoolStatus,
  BorrowerProfile,
  BorrowerStatus,
  TreasuryTransaction,
  TransactionStatus,
  BlockchainEvent,
} from '../database/entities';

export interface DashboardStats {
  totalUsers: number;
  totalDeposited: string;
  totalYieldDistributed: string;
  activeFlexPools: number;
  activeTermPools: number;
  activeBorrowers: number;
  totalOutstandingLoans: string;
  treasuryBalance: string;
}

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(FlexPool)
    private readonly flexPoolRepo: Repository<FlexPool>,
    @InjectRepository(TermPool)
    private readonly termPoolRepo: Repository<TermPool>,
    @InjectRepository(BorrowerProfile)
    private readonly borrowerRepo: Repository<BorrowerProfile>,
    @InjectRepository(TreasuryTransaction)
    private readonly transactionRepo: Repository<TreasuryTransaction>,
    @InjectRepository(BlockchainEvent)
    private readonly eventRepo: Repository<BlockchainEvent>,
  ) {}

  async getDashboardStats(): Promise<DashboardStats> {
    const [
      totalUsers,
      flexPools,
      termPools,
      borrowers,
      pendingTxs,
    ] = await Promise.all([
      this.userRepo.count(),
      this.flexPoolRepo.find(),
      this.termPoolRepo.find(),
      this.borrowerRepo.find({ where: { status: BorrowerStatus.ACTIVE } }),
      this.transactionRepo.find({ where: { status: TransactionStatus.PENDING } }),
    ]);

    const totalDeposited = flexPools.reduce((sum, p) => sum + parseFloat(p.totalDeposited), 0) +
      termPools.reduce((sum, p) => sum + parseFloat(p.totalDeposited), 0);

    const totalYield = flexPools.reduce((sum, p) => sum + parseFloat(p.totalYieldAccrued), 0) +
      termPools.reduce((sum, p) => sum + parseFloat(p.totalYieldDistributed), 0);

    const totalOutstanding = borrowers.reduce((sum, b) => sum + parseFloat(b.outstandingBalance), 0);

    return {
      totalUsers,
      totalDeposited: totalDeposited.toFixed(8),
      totalYieldDistributed: totalYield.toFixed(8),
      activeFlexPools: flexPools.filter(p => p.status === 'active').length,
      activeTermPools: termPools.filter(p => p.status === 'open' || p.status === 'closed').length,
      activeBorrowers: borrowers.length,
      totalOutstandingLoans: totalOutstanding.toFixed(8),
      treasuryBalance: '0', // Would calculate from treasury service
    };
  }

  async getAllUsers(): Promise<User[]> {
    return this.userRepo.find({ order: { createdAt: 'DESC' } });
  }

  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    await this.userRepo.update(userId, { role });
  }

  async createFlexPool(data: Partial<FlexPool>): Promise<FlexPool> {
    const pool = this.flexPoolRepo.create(data);
    return this.flexPoolRepo.save(pool);
  }

  async updateFlexPool(id: string, data: Partial<FlexPool>): Promise<FlexPool> {
    await this.flexPoolRepo.update(id, data);
    return this.flexPoolRepo.findOne({ where: { id } });
  }

  async createTermPool(data: Partial<TermPool>): Promise<TermPool> {
    const pool = this.termPoolRepo.create(data);
    return this.termPoolRepo.save(pool);
  }

  async updateTermPool(id: string, data: Partial<TermPool>): Promise<TermPool> {
    await this.termPoolRepo.update(id, data);
    return this.termPoolRepo.findOne({ where: { id } });
  }

  async createBorrowerProfile(data: Partial<BorrowerProfile>): Promise<BorrowerProfile> {
    const profile = this.borrowerRepo.create(data);
    return this.borrowerRepo.save(profile);
  }

  async updateBorrowerProfile(id: string, data: Partial<BorrowerProfile>): Promise<BorrowerProfile> {
    await this.borrowerRepo.update(id, data);
    return this.borrowerRepo.findOne({ where: { id } });
  }

  async getPendingEvents(): Promise<BlockchainEvent[]> {
    return this.eventRepo.find({
      where: { processed: false },
      order: { blockNumber: 'ASC' },
      take: 100,
    });
  }

  async markEventProcessed(eventId: string): Promise<void> {
    await this.eventRepo.update(eventId, { 
      processed: true, 
      processedAt: new Date(),
    });
  }
}
