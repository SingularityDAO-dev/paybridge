import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BorrowersService } from './borrowers.service';
import { BorrowersController } from './borrowers.controller';
import { BorrowerProfile, Drawdown, Repayment, TermPool } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([BorrowerProfile, Drawdown, Repayment, TermPool]),
  ],
  providers: [BorrowersService],
  controllers: [BorrowersController],
  exports: [BorrowersService],
})
export class BorrowersModule {}
