import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';

// Feature Modules
import { PoolsModule } from './pools/pools.module';
import { TreasuryModule } from './treasury/treasury.module';
import { InvestorsModule } from './investors/investors.module';
import { BorrowersModule } from './borrowers/borrowers.module';
import { AdminModule } from './admin/admin.module';
import { SyncModule } from './sync/sync.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { JobsModule } from './jobs/jobs.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV === 'development',
      logging: process.env.NODE_ENV === 'development',
    }),
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
      },
    }),
    BlockchainModule,
    PoolsModule,
    TreasuryModule,
    InvestorsModule,
    BorrowersModule,
    AdminModule,
    SyncModule,
    JobsModule,
  ],
})
export class AppModule {}
