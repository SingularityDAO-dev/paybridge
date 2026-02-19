import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { FlexPool } from './flex-pool.entity';
import { FlexYield } from './flex-yield.entity';

export enum FlexPositionStatus {
  ACTIVE = 'active',
  WITHDRAWN = 'withdrawn',
  FROZEN = 'frozen',
}

@Entity('flex_positions')
export class FlexPosition {
  @ApiProperty({ description: 'Position ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User ID' })
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ApiProperty({ description: 'Pool ID' })
  @Column({ name: 'pool_id', type: 'uuid' })
  poolId: string;

  @ApiProperty({ description: 'On-chain position ID (if applicable)' })
  @Column({ name: 'chain_position_id', type: 'varchar', length: 255, nullable: true })
  chainPositionId: string;

  @ApiProperty({ description: 'User wallet address' })
  @Column({ name: 'wallet_address', type: 'varchar', length: 42 })
  walletAddress: string;

  @ApiProperty({ description: 'Initial deposit amount' })
  @Column({ name: 'initial_deposit', type: 'decimal', precision: 78, scale: 18 })
  initialDeposit: string;

  @ApiProperty({ description: 'Current shares balance' })
  @Column({ name: 'shares', type: 'decimal', precision: 78, scale: 18 })
  shares: string;

  @ApiProperty({ description: 'Current asset value' })
  @Column({ name: 'current_value', type: 'decimal', precision: 78, scale: 18 })
  currentValue: string;

  @ApiProperty({ description: 'Yield earned to date' })
  @Column({ name: 'yield_earned', type: 'decimal', precision: 78, scale: 18, default: '0' })
  yieldEarned: string;

  @ApiProperty({ description: 'Position status' })
  @Column({ type: 'enum', enum: FlexPositionStatus, default: FlexPositionStatus.ACTIVE })
  status: FlexPositionStatus;

  @ApiProperty({ description: 'Deposit transaction hash' })
  @Column({ name: 'deposit_tx_hash', type: 'varchar', length: 66, nullable: true })
  depositTxHash: string;

  @ApiProperty({ description: 'Withdrawal transaction hash' })
  @Column({ name: 'withdraw_tx_hash', type: 'varchar', length: 66, nullable: true })
  withdrawTxHash: string;

  @ApiProperty({ description: 'Deposit timestamp' })
  @Column({ name: 'deposited_at', type: 'timestamptz' })
  depositedAt: Date;

  @ApiProperty({ description: 'Withdrawal timestamp' })
  @Column({ name: 'withdrawn_at', type: 'timestamptz', nullable: true })
  withdrawnAt: Date;

  @ManyToOne(() => FlexPool, (pool) => pool.positions)
  @JoinColumn({ name: 'pool_id' })
  pool: FlexPool;

  @OneToMany(() => FlexYield, (yield) => yield.position)
  yields: FlexYield[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}