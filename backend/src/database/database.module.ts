import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

// Entities
import { User } from './entities/user.entity';
import { FlexPool } from './entities/flex-pool.entity';
import { FlexPosition } from './entities/flex-position.entity';
import { TermPool } from './entities/term-pool.entity';
import { TermPosition } from './entities/term-position.entity';
import { TreasuryBalance } from './entities/treasury-balance.entity';
import { TreasuryTransaction } from './entities/treasury-transaction.entity';
import { BorrowerProfile } from './entities/borrower-profile.entity';
import { Drawdown } from './entities/drawdown.entity';
import { Repayment } from './entities/repayment.entity';
import { YieldSource } from './entities/yield-source.entity';
import { BlockchainEvent } from './entities/blockchain-event.entity';
import { SystemConfig } from './entities/system-config.entity';

export const ENTITIES = [
  User,
  FlexPool,
  FlexPosition,
  TermPool,
  TermPosition,
  TreasuryBalance,
  TreasuryTransaction,
  BorrowerProfile,
  Drawdown,
  Repayment,
  YieldSource,
  BlockchainEvent,
  SystemConfig,
];

@Module({
  imports: [
    TypeOrmModule.forFeature(ENTITIES),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET') || 'dev-secret',
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  exports: [TypeOrmModule, JwtModule, PassportModule],
})
export class DatabaseModule {}
