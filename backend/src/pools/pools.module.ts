import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlexModule } from './flex/flex.module';
import { TermModule } from './term/term.module';
import { FlexPool, FlexPosition, TermPool, TermPosition } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([FlexPool, FlexPosition, TermPool, TermPosition]),
    FlexModule,
    TermModule,
  ],
  exports: [FlexModule, TermModule],
})
export class PoolsModule {}
