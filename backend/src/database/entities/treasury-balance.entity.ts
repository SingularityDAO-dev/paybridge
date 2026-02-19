import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum AssetType {
  STABLECOIN = 'stablecoin',
  DEFI_POSITION = 'defi_position',
  EWA_LOAN = 'ewa_loan',
  LIQUIDITY_RESERVE = 'liquidity_reserve',
}

@Entity('treasury_balances')
export class TreasuryBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AssetType })
  assetType: AssetType;

  @Column()
  token: string; // USDT, USDC, etc.

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  balance: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  allocatedToFlex: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  allocatedToTerm: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  liquidityReserve: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  pendingDrawdown: string;

  @Column()
  lastUpdatedBlock: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
