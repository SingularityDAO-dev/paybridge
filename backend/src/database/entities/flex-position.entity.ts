import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { FlexPool } from './flex-pool.entity';

export enum FlexPositionStatus {
  ACTIVE = 'active',
  WITHDRAWN = 'withdrawn',
}

@Entity('flex_positions')
export class FlexPosition {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, user => user.flexPositions)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  poolId: string;

  @ManyToOne(() => FlexPool, pool => pool.positions)
  @JoinColumn({ name: 'poolId' })
  pool: FlexPool;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  principal: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  yieldAccrued: string;

  @Column({ type: 'decimal', precision: 28, scale: 8, default: 0 })
  totalWithdrawn: string;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  entrySharePrice: string;

  @Column({ type: 'decimal', precision: 28, scale: 8 })
  shares: string;

  @Column({ type: 'enum', enum: FlexPositionStatus, default: FlexPositionStatus.ACTIVE })
  status: FlexPositionStatus;

  @Column({ type: 'int', nullable: true })
  depositBlockNumber: number;

  @Column({ type: 'varchar', nullable: true })
  depositTxHash: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  withdrawnAt: Date;
}
