import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum UserRole {
  INVESTOR = 'investor',
  BORROWER = 'borrower',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  BLOCKED = 'blocked',
}

@Entity('users')
@Index(['walletAddress'], { unique: true })
@Index(['email'], { unique: true, where: '"email" IS NOT NULL' })
export class User {
  @ApiProperty({ description: 'Unique user ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User wallet address' })
  @Column({ name: 'wallet_address', type: 'varchar', length: 42, unique: true })
  walletAddress: string;

  @ApiProperty({ description: 'User email' })
  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  email: string;

  @ApiProperty({ description: 'User role' })
  @Column({ type: 'enum', enum: UserRole, default: UserRole.INVESTOR })
  role: UserRole;

  @ApiProperty({ description: 'User status' })
  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.PENDING })
  status: UserStatus;

  @ApiProperty({ description: 'Email verification status' })
  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified: boolean;

  @ApiProperty({ description: 'KYC verification status' })
  @Column({ name: 'kyc_verified', type: 'boolean', default: false })
  kycVerified: boolean;

  @ApiProperty({ description: 'KYC verification date' })
  @Column({ name: 'kyc_verified_at', type: 'timestamptz', nullable: true })
  kycVerifiedAt: Date;

  @ApiProperty({ description: 'KYC provider reference' })
  @Column({ name: 'kyc_reference', type: 'varchar', length: 255, nullable: true })
  kycReference: string;

  @ApiProperty({ description: 'User display name' })
  @Column({ name: 'display_name', type: 'varchar', length: 100, nullable: true })
  displayName: string;

  @ApiProperty({ description: 'User profile metadata' })
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @ApiProperty({ description: 'Last login timestamp' })
  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  @ApiProperty({ description: 'Last login IP address' })
  @Column({ name: 'last_login_ip', type: 'varchar', length: 45, nullable: true })
  lastLoginIp: string;

  @ApiProperty({ description: 'Account creation timestamp' })
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ApiProperty({ description: 'Soft delete timestamp' })
  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date;
}