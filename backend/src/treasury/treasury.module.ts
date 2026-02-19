import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { TreasuryService } from './treasury.service';
import { TreasuryController } from './treasury.controller';
import { TreasuryBalance, TreasuryTransaction, TermPool, BorrowerProfile } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([TreasuryBalance, TreasuryTransaction, TermPool, BorrowerProfile]),
    BullModule.registerQueue({ name: 'treasury-ops' }),
  ],
  providers: [TreasuryService],
  controllers: [TreasuryController],
  exports: [TreasuryService],
})
export class TreasuryModule {}
