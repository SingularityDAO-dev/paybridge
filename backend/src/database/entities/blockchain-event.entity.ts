import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum EventType {
  FLEX_DEPOSIT = 'flex_deposit',
  FLEX_WITHDRAWAL = 'flex_withdrawal',
  TERM_DEPOSIT = 'term_deposit',
  TERM_REDEEM = 'term_redeem',
  DRAWDOWN = 'drawdown',
  REPAYMENT = 'repayment',
  YIELD_HARVESTED = 'yield_harvested',
  POOL_CREATED = 'pool_created',
  POOL_CLOSED = 'pool_closed',
}

@Entity('blockchain_events')
export class BlockchainEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: EventType })
  eventType: EventType;

  @Column()
  contractAddress: string;

  @Column()
  txHash: string;

  @Column({ type: 'int' })
  blockNumber: number;

  @Column({ type: 'int' })
  logIndex: number;

  @Column()
  fromAddress: string;

  @Column({ nullable: true })
  toAddress: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, nullable: true })
  amount: string;

  @Column({ type: 'jsonb' })
  eventData: Record<string, any>;

  @Column({ type: 'boolean', default: false })
  processed: boolean;

  @Column({ type: 'timestamp', nullable: true })
  processedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
