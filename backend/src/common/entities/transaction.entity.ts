import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
  YIELD_DISTRIBUTION = 'yield_distribution',
  FEE = 'fee',
  TRANSFER = 'transfer',
  SWAP = 'swap',
}

export enum TransactionStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('transactions')
export class Transaction {
  @ApiProperty({ description: 'Unique transaction ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User ID' })
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ApiProperty({ description: 'Transaction type' })
  @Column({ name: 'type', type: 'enum', enum: TransactionType })
  type: TransactionType;

  @ApiProperty({ description: 'Transaction status' })
  @Column({ name: 'status', type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
  status: TransactionStatus;

  @ApiProperty({ description: 'Token address' })
  @Column({ name: 'token_address', type: 'varchar', length: 42 })
  tokenAddress: string;

  @ApiProperty({ description: 'Token symbol' })
  @Column({ name: 'token_symbol', type: 'varchar', length: 10 })
  tokenSymbol: string;

  @ApiProperty({ description: 'Token decimals' })
  @Column({ name: 'token_decimals', type: 'integer' })
  tokenDecimals: number;

  @ApiProperty({ description: 'Amount in wei' })
  @Column({ name: 'amount_wei', type: 'decimal', precision: 78, scale: 0 })
  amountWei: string;

  @ApiProperty({ description: 'Amount in human readable format' })
  @Column({ name: 'amount', type: 'decimal', precision: 78, scale: 18 })
  amount: string;

  @ApiProperty({ description: 'USD value at time of transaction' })
  @Column({ name: 'usd_value', type: 'decimal', precision: 78, scale: 18, nullable: true })
  usdValue: string;

  @ApiProperty({ description: 'On-chain transaction hash' })
  @Column({ name: 'tx_hash', type: 'varchar', length: 66, nullable: true })
  txHash: string;

  @ApiProperty({ description: 'Block number' })
  @Column({ name: 'block_number', type: 'bigint', nullable: true })
  blockNumber: string;

  @ApiProperty({ description: 'Gas used' })
  @Column({ name: 'gas_used', type: 'bigint', nullable: true })
  gasUsed: string;

  @ApiProperty({ description: 'Gas price' })
  @Column({ name: 'gas_price', type: 'bigint', nullable: true })
  gasPrice: string;

  @ApiProperty({ description: 'Related entity type' })
  @Column({ name: 'entity_type', type: 'varchar', length: 50, nullable: true })
  entityType: string;

  @ApiProperty({ description: 'Related entity ID' })
  @Column({ name: 'entity_id', type: 'uuid', nullable: true })
  entityId: string;

  @ApiProperty({ description: 'Error message' })
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @ApiProperty({ description: 'Transaction metadata' })
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date;
}