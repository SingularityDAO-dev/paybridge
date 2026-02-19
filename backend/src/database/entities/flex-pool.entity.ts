import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { FlexPosition } from './flex-position.entity';

export enum FlexPoolStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EMERGENCY = 'emergency',
}

@Entity('flex_pools')
export class FlexPool {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  token: string; // USDT, USDC, etc.

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalDeposited: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalYieldAccrued: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  currentApy: number; // Current APY in percentage

  @Column({ type: 'enum', enum: FlexPoolStatus, default: FlexPoolStatus.ACTIVE })
  status: FlexPoolStatus;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: '1000000' })
  maxDepositCap: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  minDepositAmount: string;

  @Column({ type: 'int', default: 0 })
  totalDepositors: number;

  @Column()
  contractAddress: string;

  @Column({ type: 'int', default: 1 })
  version: number;

  @OneToMany(() => FlexPosition, position => position.pool)
  positions: FlexPosition[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
