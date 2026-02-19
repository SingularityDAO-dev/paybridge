import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BorrowerProfile } from './borrower-profile.entity';

export enum DrawdownStatus {
  REQUESTED = 'requested',
  APPROVED = 'approved',
  EXECUTED = 'executed',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Entity('drawdowns')
export class Drawdown {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  borrowerId: string;

  @ManyToOne(() => BorrowerProfile, borrower => borrower.drawdowns)
  @JoinColumn({ name: 'borrowerId' })
  borrower: BorrowerProfile;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  amount: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  interestRate: number; // Annual rate

  @Column({ type: 'enum', enum: DrawdownStatus, default: DrawdownStatus.REQUESTED })
  status: DrawdownStatus;

  @Column({ type: 'timestamp' })
  expectedRepaymentDate: Date;

  @Column({ type: 'text', nullable: true })
  purpose: string;

  @Column({ nullable: true })
  approvedBy: string; // User ID

  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ nullable: true })
  txHash: string;

  @Column({ type: 'int', nullable: true })
  blockNumber: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
