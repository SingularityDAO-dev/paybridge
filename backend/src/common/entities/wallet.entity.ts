import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from './user.entity';

export enum WalletType {
  EOA = 'eoa',
  SMART_CONTRACT = 'smart_contract',
  MULTISIG = 'multisig',
}

export enum WalletStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  REVOKED = 'revoked',
}

@Entity('wallets')
export class Wallet {
  @ApiProperty({ description: 'Unique wallet ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User ID' })
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ApiProperty({ description: 'Wallet address' })
  @Column({ name: 'address', type: 'varchar', length: 42 })
  address: string;

  @ApiProperty({ description: 'Wallet chain ID' })
  @Column({ name: 'chain_id', type: 'integer' })
  chainId: number;

  @ApiProperty({ description: 'Wallet type' })
  @Column({ type: 'enum', enum: WalletType, default: WalletType.EOA })
  type: WalletType;

  @ApiProperty({ description: 'Wallet status' })
  @Column({ type: 'enum', enum: WalletStatus, default: WalletStatus.PENDING })
  status: WalletStatus;

  @ApiProperty({ description: 'Wallet nickname' })
  @Column({ type: 'varchar', length: 50, nullable: true })
  nickname: string;

  @ApiProperty({ description: 'Is primary wallet' })
  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  @ApiProperty({ description: 'Nonce for signature verification' })
  @Column({ type: 'varchar', length: 255, nullable: true })
  nonce: string;

  @ApiProperty({ description: 'Nonce expiration' })
  @Column({ name: 'nonce_expires_at', type: 'timestamptz', nullable: true })
  nonceExpiresAt: Date;

  @ApiProperty({ description: 'Signature verification timestamp' })
  @Column({ name: 'verified_at', type: 'timestamptz', nullable: true })
  verifiedAt: Date;

  @ApiProperty({ description: 'Wallet metadata' })
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.id)
  @JoinColumn({ name: 'user_id' })
  user: User;
}