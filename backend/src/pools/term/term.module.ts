import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { TermService } from './term.service';
import { TermController } from './term.controller';
import { TermPool, TermPosition } from '../../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([TermPool, TermPosition]),
    BullModule.registerQueue({ name: 'term-maturity' }),
  ],
  providers: [TermService],
  controllers: [TermController],
  exports: [TermService],
})
export class TermModule {}
