import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Drawdown } from './drawdown.entity';
import { Repayment } from './repayment.entity';

export enum BorrowerStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DEFAULTED = 'defaulted',
}

export enum BorrowerType {
  EWA = 'ewa', // Earned Wage Access
  INSTITUTIONAL = 'institutional',
}

@Entity('borrower_profiles')
export class BorrowerProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string; // e.g., "Liabify"

  @Column({ type: 'enum', enum: BorrowerType, default: BorrowerType.EWA })
  type: BorrowerType;

  @Column({ type: 'enum', enum: BorrowerStatus, default: BorrowerStatus.PENDING })
  status: BorrowerStatus;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalCreditLimit: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalDrawnDown: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalRepaid: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  outstandingBalance: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  riskScore: number;

  @Column({ type: 'jsonb', nullable: true })
  contactInfo: {
    email: string;
    phone?: string;
    address?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @OneToMany(() => Drawdown, drawdown => drawdown.borrower)
  drawdowns: Drawdown[];

  @OneToMany(() => Repayment, repayment => repayment.borrower)
  repayments: Repayment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
