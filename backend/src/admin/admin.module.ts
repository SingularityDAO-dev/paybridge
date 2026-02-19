import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { 
  User, 
  FlexPool, 
  TermPool, 
  BorrowerProfile, 
  TreasuryTransaction,
  BlockchainEvent,
} from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, FlexPool, TermPool, BorrowerProfile, TreasuryTransaction, BlockchainEvent]),
    BullModule.registerQueue({ name: 'admin-ops' }),
  ],
  providers: [AdminService],
  controllers: [AdminController],
  exports: [AdminService],
})
export class AdminModule {}
