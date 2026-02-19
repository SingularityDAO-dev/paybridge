import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BorrowerProfile } from './borrower-profile.entity';

export enum RepaymentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PARTIAL = 'partial',
  FAILED = 'failed',
}

@Entity('repayments')
export class Repayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  borrowerId: string;

  @ManyToOne(() => BorrowerProfile, borrower => borrower.repayments)
  @JoinColumn({ name: 'borrowerId' })
  borrower: BorrowerProfile;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  principalAmount: string;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  interestAmount: string;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  totalAmount: string;

  @Column({ type: 'enum', enum: RepaymentStatus, default: RepaymentStatus.PENDING })
  status: RepaymentStatus;

  @Column({ type: 'timestamp' })
  repaymentDate: Date;

  @Column({ nullable: true })
  txHash: string;

  @Column({ type: 'int', nullable: true })
  blockNumber: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  confirmedAt: Date;
}
