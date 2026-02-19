import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { FlexPosition } from './flex-position.entity';

export enum FlexPoolStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EMERGENCY = 'emergency',
  DEPRECATED = 'deprecated',
}

@Entity('flex_pools')
export class FlexPool {
  @ApiProperty({ description: 'Pool ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Pool name' })
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ApiProperty({ description: 'Pool contract address' })
  @Column({ name: 'contract_address', type: 'varchar', length: 42, unique: true })
  contractAddress: string;

  @ApiProperty({ description: 'Underlying token address' })
  @Column({ name: 'token_address', type: 'varchar', length: 42 })
  tokenAddress: string;

  @ApiProperty({ description: 'Token symbol' })
  @Column({ name: 'token_symbol', type: 'varchar', length: 10 })
  tokenSymbol: string;

  @ApiProperty({ description: 'Token decimals' })
  @Column({ name: 'token_decimals', type: 'integer' })
  tokenDecimals: number;

  @ApiProperty({ description: 'Pool status' })
  @Column({ type: 'enum', enum: FlexPoolStatus, default: FlexPoolStatus.ACTIVE })
  status: FlexPoolStatus;

  @ApiProperty({ description: 'Current pool TVL' })
  @Column({ name: 'total_value_locked', type: 'decimal', precision: 78, scale: 18, default: '0' })
  totalValueLocked: string;

  @ApiProperty({ description: 'Total shares issued' })
  @Column({ name: 'total_shares', type: 'decimal', precision: 78, scale: 18, default: '0' })
  totalShares: string;

  @ApiProperty({ description: 'Current APY' })
  @Column({ type: 'decimal', precision: 10, scale: 6, default: '0' })
  apy: string;

  @ApiProperty({ description: 'Platform fee in basis points' })
  @Column({ name: 'platform_fee_bps', type: 'integer', default: 50 })
  platformFeeBps: number;

  @ApiProperty({ description: 'Performance fee in basis points' })
  @Column({ name: 'performance_fee_bps', type: 'integer', default: 1000 })
  performanceFeeBps: number;

  @ApiProperty({ description: 'Minimum deposit amount' })
  @Column({ name: 'min_deposit', type: 'decimal', precision: 78, scale: 18, default: '0' })
  minDeposit: string;

  @ApiProperty({ description: 'Maximum deposit amount' })
  @Column({ name: 'max_deposit', type: 'decimal', precision: 78, scale: 18, nullable: true })
  maxDeposit: string;

  @ApiProperty({ description: 'Maximum pool capacity' })
  @Column({ name: 'max_capacity', type: 'decimal', precision: 78, scale: 18, nullable: true })
  maxCapacity: string;

  @ApiProperty({ description: 'Last harvest timestamp' })
  @Column({ name: 'last_harvest_at', type: 'timestamptz', nullable: true })
  lastHarvestAt: Date;

  @ApiProperty({ description: 'Last harvest yield amount' })
  @Column({ name: 'last_harvest_amount', type: 'decimal', precision: 78, scale: 18, default: '0' })
  lastHarvestAmount: string;

  @ApiProperty({ description: 'Cumulative yield distributed' })
  @Column({ name: 'cumulative_yield', type: 'decimal', precision: 78, scale: 18, default: '0' })
  cumulativeYield: string;

  @ApiProperty({ description: 'Pool metadata' })
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @OneToMany(() => FlexPosition, (position) => position.pool)
  positions: FlexPosition[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}