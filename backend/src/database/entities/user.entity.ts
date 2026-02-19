import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { FlexPosition } from './flex-position.entity';
import { TermPosition } from './term-position.entity';

export enum UserRole {
  INVESTOR = 'investor',
  BORROWER = 'borrower',
  ADMIN = 'admin',
  OPERATOR = 'operator',
}

export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  BLOCKED = 'blocked',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  walletAddress: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.INVESTOR })
  role: UserRole;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.PENDING })
  status: UserStatus;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  nonce: string; // For SIWE authentication

  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @OneToMany(() => FlexPosition, position => position.user)
  flexPositions: FlexPosition[];

  @OneToMany(() => TermPosition, position => position.user)
  termPositions: TermPosition[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
