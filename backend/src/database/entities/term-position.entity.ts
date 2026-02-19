import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { TermPool } from './term-pool.entity';

export enum TermPositionStatus {
  ACTIVE = 'active',
  MATURED = 'matured',
  REDEEMED = 'redeemed',
  DEFAULTED = 'defaulted',
}

@Entity('term_positions')
export class TermPosition {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, user => user.termPositions)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  poolId: string;

  @ManyToOne(() => TermPool, pool => pool.positions)
  @JoinColumn({ name: 'poolId' })
  pool: TermPool;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  principal: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  expectedYield: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  actualYield: string;

  @Column({ type: 'enum', enum: TermPositionStatus, default: TermPositionStatus.ACTIVE })
  status: TermPositionStatus;

  @Column({ type: 'timestamp' })
  maturityDate: Date;

  @Column({ type: 'int', nullable: true })
  depositBlockNumber: number;

  @Column({ type: 'varchar', nullable: true })
  depositTxHash: string;

  @Column({ type: 'int', nullable: true })
  redeemBlockNumber: number;

  @Column({ type: 'varchar', nullable: true })
  redeemTxHash: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  redeemedAt: Date;
}
