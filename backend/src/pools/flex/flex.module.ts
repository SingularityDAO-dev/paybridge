import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { FlexService } from './flex.service';
import { FlexController } from './flex.controller';
import { FlexPool, FlexPosition, YieldSource } from '../../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([FlexPool, FlexPosition, YieldSource]),
    BullModule.registerQueue({ name: 'flex-harvest' }),
  ],
  providers: [FlexService],
  controllers: [FlexController],
  exports: [FlexService],
})
export class FlexModule {}
