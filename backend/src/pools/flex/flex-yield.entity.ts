import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { FlexPosition } from './flex-position.entity';

@Entity('flex_yields')
export class FlexYield {
  @ApiProperty({ description: 'Yield record ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Position ID' })
  @Column({ name: 'position_id', type: 'uuid' })
  positionId: string;

  @ApiProperty({ description: 'Yield amount' })
  @Column({ type: 'decimal', precision: 78, scale: 18 })
  amount: string;

  @ApiProperty({ description: 'Share price at harvest' })
  @Column({ name: 'share_price', type: 'decimal', precision: 78, scale: 18 })
  sharePrice: string;

  @ApiProperty({ description: 'Previous share price' })
  @Column({ name: 'previous_share_price', type: 'decimal', precision: 78, scale: 18 })
  previousSharePrice: string;

  @ApiProperty({ description: 'APY at harvest' })
  @Column({ type: 'decimal', precision: 10, scale: 6 })
  apy: string;

  @ApiProperty({ description: 'Harvest transaction hash' })
  @Column({ name: 'harvest_tx_hash', type: 'varchar', length: 66 })
  harvestTxHash: string;

  @ApiProperty({ description: 'Block number' })
  @Column({ name: 'block_number', type: 'bigint' })
  blockNumber: string;

  @ApiProperty({ description: 'Harvest timestamp' })
  @Column({ name: 'harvested_at', type: 'timestamptz' })
  harvestedAt: Date;

  @ManyToOne(() => FlexPosition, (position) => position.yields)
  @JoinColumn({ name: 'position_id' })
  position: FlexPosition;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}