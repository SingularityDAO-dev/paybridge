import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { BlockchainEvent, FlexPosition, TermPosition, TreasuryTransaction } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlockchainEvent, FlexPosition, TermPosition, TreasuryTransaction]),
    BullModule.registerQueue({ name: 'sync-events' }),
  ],
  providers: [SyncService],
  controllers: [SyncController],
  exports: [SyncService],
})
export class SyncModule {}
