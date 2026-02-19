import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { EventType } from '../database/entities';

@ApiTags('Blockchain Sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('events')
  @ApiOperation({ summary: 'Ingest blockchain events' })
  async ingestEvents(@Body() data: {
    events: Array<{
      eventType: EventType;
      contractAddress: string;
      txHash: string;
      blockNumber: number;
      logIndex: number;
      fromAddress: string;
      toAddress?: string;
      amount?: string;
      eventData: Record<string, any>;
    }>;
  }) {
    const inserted = await this.syncService.ingestEvents(data.events);
    return { inserted };
  }

  @Get('events/unprocessed')
  @ApiOperation({ summary: 'Get unprocessed events' })
  async getUnprocessedEvents() {
    return this.syncService.getUnprocessedEvents();
  }

  @Get('status')
  @ApiOperation({ summary: 'Get sync status' })
  async getStatus() {
    const lastBlock = await this.syncService.getLastProcessedBlock();
    const unprocessed = await this.syncService.getUnprocessedEvents();
    return {
      lastProcessedBlock: lastBlock,
      unprocessedEvents: unprocessed.length,
    };
  }

  @Post('events/:id/process')
  @ApiOperation({ summary: 'Mark event as processed' })
  async markProcessed(@Query('id') id: string) {
    await this.syncService.markProcessed(id);
    return { success: true };
  }
}
