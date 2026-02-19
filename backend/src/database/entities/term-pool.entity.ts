import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { TermPosition } from './term-position.entity';

export enum TermPoolStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  MATURED = 'matured',
  SETTLING = 'settling',
  SETTLED = 'settled',
}

@Entity('term_pools')
export class TermPool {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  token: string; // USDT, USDC, etc.

  @Column({ type: 'int' }) // in days: 90, 180, 365
  tenorDays: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  targetApy: number;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalDeposited: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalYieldDistributed: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalRepaid: string; // From borrower

  @Column({ type: 'enum', enum: TermPoolStatus, default: TermPoolStatus.OPEN })
  status: TermPoolStatus;

  @Column({ type: 'timestamp' })
  maturityDate: Date;

  @Column({ type: 'timestamp' })
  depositDeadline: Date;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: '1000000' })
  maxDepositCap: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  minDepositAmount: string;

  @Column()
  contractAddress: string;

  @Column()
  borrowerProfileId: string;

  @Column({ type: 'int', default: 0 })
  totalDepositors: number;

  @OneToMany(() => TermPosition, position => position.pool)
  positions: TermPosition[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
