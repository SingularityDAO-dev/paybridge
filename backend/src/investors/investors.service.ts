import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole, UserStatus, FlexPosition, TermPosition } from '../database/entities';

export interface PortfolioSummary {
  totalDeposited: string;
  totalYieldAccrued: string;
  flexPositions: number;
  termPositions: number;
  activeTermValue: string;
  flexLiquidity: string;
}

@Injectable()
export class InvestorsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(FlexPosition)
    private readonly flexPositionRepo: Repository<FlexPosition>,
    @InjectRepository(TermPosition)
    private readonly termPositionRepo: Repository<TermPosition>,
  ) {}

  async findOrCreateUser(walletAddress: string): Promise<User> {
    let user = await this.userRepo.findOne({ where: { walletAddress } });
    
    if (!user) {
      user = this.userRepo.create({
        walletAddress,
        role: UserRole.INVESTOR,
        status: UserStatus.ACTIVE,
      });
      await this.userRepo.save(user);
    }
    
    return user;
  }

  async getUserByWallet(walletAddress: string): Promise<User> {
    const user = await this.userRepo.findOne({ 
      where: { walletAddress },
      relations: ['flexPositions', 'termPositions'],
    });
    
    if (!user) {
      throw new NotFoundException('User not found');
    }
    
    return user;
  }

  async getPortfolio(userId: string): Promise<PortfolioSummary> {
    const flexPositions = await this.flexPositionRepo.find({
      where: { userId },
      relations: ['pool'],
    });
    
    const termPositions = await this.termPositionRepo.find({
      where: { userId },
      relations: ['pool'],
    });

    const flexLiquidity = flexPositions
      .filter(p => p.status === 'active')
      .reduce((sum, p) => sum + parseFloat(p.principal) + parseFloat(p.yieldAccrued), 0);

    const activeTermValue = termPositions
      .filter(p => p.status === 'active' || p.status === 'matured')
      .reduce((sum, p) => sum + parseFloat(p.principal), 0);

    const totalYieldAccrued = flexPositions
      .reduce((sum, p) => sum + parseFloat(p.yieldAccrued), 0);

    const totalDeposited = [...flexPositions, ...termPositions]
      .reduce((sum, p) => sum + parseFloat(p.principal), 0);

    return {
      totalDeposited: totalDeposited.toFixed(8),
      totalYieldAccrued: totalYieldAccrued.toFixed(8),
      flexPositions: flexPositions.length,
      termPositions: termPositions.length,
      activeTermValue: activeTermValue.toFixed(8),
      flexLiquidity: flexLiquidity.toFixed(8),
    };
  }

  async getDetailedPortfolio(userId: string): Promise<{
    flex: FlexPosition[];
    term: TermPosition[];
  }> {
    const [flex, term] = await Promise.all([
      this.flexPositionRepo.find({
        where: { userId },
        relations: ['pool'],
        order: { createdAt: 'DESC' },
      }),
      this.termPositionRepo.find({
        where: { userId },
        relations: ['pool'],
        order: { createdAt: 'DESC' },
      }),
    ]);

    return { flex, term };
  }

  async updateNonce(walletAddress: string, nonce: string): Promise<void> {
    await this.userRepo.update({ walletAddress }, { nonce });
  }
}
