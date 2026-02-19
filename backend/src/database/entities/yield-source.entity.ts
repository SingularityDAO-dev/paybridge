import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum YieldSourceType {
  PENDLE = 'pendle',
  BEEFY = 'beefy',
  AAVE = 'aave',
  COMPOUND = 'compound',
  CUSTOM = 'custom',
}

export enum YieldSourceStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  DEPRECATED = 'deprecated',
}

@Entity('yield_sources')
export class YieldSource {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: YieldSourceType })
  type: YieldSourceType;

  @Column({ type: 'enum', enum: YieldSourceStatus, default: YieldSourceStatus.ACTIVE })
  status: YieldSourceStatus;

  @Column()
  contractAddress: string;

  @Column()
  token: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  currentApy: number;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  tvl: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  allocatedAmount: string;

  @Column({ type: 'jsonb', nullable: true })
  riskMetrics: {
    liquidityScore: number;
    protocolRisk: number;
    impermanentLossRisk: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
