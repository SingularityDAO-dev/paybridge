import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BlockchainEvent, EventType } from '../database/entities';

@Injectable()
export class SyncService {
  constructor(
    @InjectRepository(BlockchainEvent)
    private readonly eventRepo: Repository<BlockchainEvent>,
  ) {}

  async recordEvent(data: Partial<BlockchainEvent>): Promise<BlockchainEvent> {
    // Check for duplicate
    const existing = await this.eventRepo.findOne({
      where: {
        txHash: data.txHash,
        logIndex: data.logIndex,
      },
    });

    if (existing) {
      return existing;
    }

    const event = this.eventRepo.create(data);
    return this.eventRepo.save(event);
  }

  async getUnprocessedEvents(): Promise<BlockchainEvent[]> {
    return this.eventRepo.find({
      where: { processed: false },
      order: { blockNumber: 'ASC' },
      take: 100,
    });
  }

  async markProcessed(eventId: string): Promise<void> {
    await this.eventRepo.update(eventId, {
      processed: true,
      processedAt: new Date(),
    });
  }

  async getLastProcessedBlock(): Promise<number> {
    const event = await this.eventRepo.findOne({
      where: { processed: true },
      order: { blockNumber: 'DESC' },
    });
    return event?.blockNumber || 0;
  }

  async ingestEvents(events: Array<{
    eventType: EventType;
    contractAddress: string;
    txHash: string;
    blockNumber: number;
    logIndex: number;
    fromAddress: string;
    toAddress?: string;
    amount?: string;
    eventData: Record<string, any>;
  }>): Promise<number> {
    let inserted = 0;
    
    for (const eventData of events) {
      try {
        await this.recordEvent(eventData);
        inserted++;
      } catch (err) {
        // Likely duplicate, skip
      }
    }
    
    return inserted;
  }
}
