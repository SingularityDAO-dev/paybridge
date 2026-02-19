import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvestorsService } from './investors.service';
import { InvestorsController } from './investors.controller';
import { User, FlexPosition, TermPosition } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, FlexPosition, TermPosition]),
  ],
  providers: [InvestorsService],
  controllers: [InvestorsController],
  exports: [InvestorsService],
})
export class InvestorsModule {}
