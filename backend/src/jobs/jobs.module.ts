import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { FlexHarvestProcessor } from './flex-harvest.processor';
import { TermMaturityProcessor } from './term-maturity.processor';
import { TreasuryOpsProcessor } from './treasury-ops.processor';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: 'flex-harvest' },
      { name: 'term-maturity' },
      { name: 'treasury-ops' },
      { name: 'sync-events' },
    ),
  ],
  providers: [FlexHarvestProcessor, TermMaturityProcessor, TreasuryOpsProcessor],
})
export class JobsModule {}
