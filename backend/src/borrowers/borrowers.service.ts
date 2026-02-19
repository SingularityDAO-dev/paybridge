import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { 
  BorrowerProfile, 
  BorrowerStatus, 
  Drawdown, 
  DrawdownStatus,
  Repayment,
  RepaymentStatus,
  TermPool,
} from '../database/entities';

export interface BorrowerMetrics {
  totalCreditLimit: string;
  availableCredit: string;
  outstandingBalance: string;
  totalRepaid: string;
  onTimeRepaymentRate: number;
  riskScore: number;
}

@Injectable()
export class BorrowersService {
  constructor(
    @InjectRepository(BorrowerProfile)
    private readonly borrowerRepo: Repository<BorrowerProfile>,
    @InjectRepository(Drawdown)
    private readonly drawdownRepo: Repository<Drawdown>,
    @InjectRepository(Repayment)
    private readonly repaymentRepo: Repository<Repayment>,
    @InjectRepository(TermPool)
    private readonly termPoolRepo: Repository<TermPool>,
  ) {}

  async getProfile(id: string): Promise<BorrowerProfile> {
    const profile = await this.borrowerRepo.findOne({
      where: { id },
      relations: ['drawdowns', 'repayments'],
    });
    
    if (!profile) {
      throw new NotFoundException('Borrower profile not found');
    }
    
    return profile;
  }

  async getProfileByName(name: string): Promise<BorrowerProfile> {
    const profile = await this.borrowerRepo.findOne({
      where: { name },
    });
    
    if (!profile) {
      throw new NotFoundException('Borrower profile not found');
    }
    
    return profile;
  }

  async getMetrics(borrowerId: string): Promise<BorrowerMetrics> {
    const profile = await this.getProfile(borrowerId);
    
    const availableCredit = parseFloat(profile.totalCreditLimit) - parseFloat(profile.outstandingBalance);
    
    // Calculate on-time repayment rate
    const repayments = await this.repaymentRepo.find({ where: { borrowerId } });
    const onTimeCount = repayments.filter(r => r.status === RepaymentStatus.CONFIRMED).length;
    const onTimeRate = repayments.length > 0 ? (onTimeCount / repayments.length) * 100 : 100;

    return {
      totalCreditLimit: profile.totalCreditLimit,
      availableCredit: availableCredit.toFixed(8),
      outstandingBalance: profile.outstandingBalance,
      totalRepaid: profile.totalRepaid,
      onTimeRepaymentRate: onTimeRate,
      riskScore: profile.riskScore || 0,
    };
  }

  async requestDrawdown(
    borrowerId: string,
    amount: string,
    purpose: string,
    expectedRepaymentDate: Date,
  ): Promise<Drawdown> {
    const profile = await this.getProfile(borrowerId);
    
    if (profile.status !== BorrowerStatus.ACTIVE) {
      throw new BadRequestException('Borrower is not active');
    }

    const availableCredit = parseFloat(profile.totalCreditLimit) - parseFloat(profile.outstandingBalance);
    if (parseFloat(amount) > availableCredit) {
      throw new BadRequestException('Amount exceeds available credit');
    }

    const drawdown = this.drawdownRepo.create({
      borrowerId,
      amount,
      purpose,
      expectedRepaymentDate,
      status: DrawdownStatus.REQUESTED,
    });

    return this.drawdownRepo.save(drawdown);
  }

  async approveDrawdown(drawdownId: string, approvedBy: string): Promise<Drawdown> {
    const drawdown = await this.drawdownRepo.findOne({ where: { id: drawdownId } });
    
    if (!drawdown) {
      throw new NotFoundException('Drawdown not found');
    }

    drawdown.status = DrawdownStatus.APPROVED;
    drawdown.approvedBy = approvedBy;
    drawdown.approvedAt = new Date();

    return this.drawdownRepo.save(drawdown);
  }

  async executeDrawdown(drawdownId: string, txHash: string): Promise<Drawdown> {
    const drawdown = await this.drawdownRepo.findOne({ 
      where: { id: drawdownId },
      relations: ['borrower'],
    });
    
    if (!drawdown) {
      throw new NotFoundException('Drawdown not found');
    }

    drawdown.status = DrawdownStatus.EXECUTED;
    drawdown.txHash = txHash;

    // Update borrower balance
    const borrower = drawdown.borrower;
    borrower.totalDrawnDown = (parseFloat(borrower.totalDrawnDown) + parseFloat(drawdown.amount)).toFixed(8);
    borrower.outstandingBalance = (parseFloat(borrower.outstandingBalance) + parseFloat(drawdown.amount)).toFixed(8);
    
    await this.borrowerRepo.save(borrower);
    return this.drawdownRepo.save(drawdown);
  }

  async submitRepayment(
    borrowerId: string,
    principalAmount: string,
    interestAmount: string,
    repaymentDate: Date,
  ): Promise<Repayment> {
    const profile = await this.getProfile(borrowerId);
    
    const totalAmount = (parseFloat(principalAmount) + parseFloat(interestAmount)).toFixed(8);
    
    const repayment = this.repaymentRepo.create({
      borrowerId,
      principalAmount,
      interestAmount,
      totalAmount,
      repaymentDate,
      status: RepaymentStatus.PENDING,
    });

    return this.repaymentRepo.save(repayment);
  }

  async confirmRepayment(repaymentId: string, txHash: string): Promise<Repayment> {
    const repayment = await this.repaymentRepo.findOne({
      where: { id: repaymentId },
      relations: ['borrower'],
    });
    
    if (!repayment) {
      throw new NotFoundException('Repayment not found');
    }

    repayment.status = RepaymentStatus.CONFIRMED;
    repayment.txHash = txHash;
    repayment.confirmedAt = new Date();

    // Update borrower balance
    const borrower = repayment.borrower;
    borrower.totalRepaid = (parseFloat(borrower.totalRepaid) + parseFloat(repayment.totalAmount)).toFixed(8);
    borrower.outstandingBalance = Math.max(0, parseFloat(borrower.outstandingBalance) - parseFloat(repayment.principalAmount)).toFixed(8);
    
    await this.borrowerRepo.save(borrower);
    return this.repaymentRepo.save(repayment);
  }

  async getLinkedTermPools(borrowerId: string): Promise<TermPool[]> {
    return this.termPoolRepo.find({ where: { borrowerProfileId: borrowerId } });
  }
}
