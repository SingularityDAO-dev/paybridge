import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TreasuryService } from './treasury.service';
import { TransactionType } from '../database/entities';

@ApiTags('Treasury')
@ApiBearerAuth()
@Controller('treasury')
export class TreasuryController {
  constructor(private readonly treasuryService: TreasuryService) {}

  @Get('balances')
  @ApiOperation({ summary: 'Get all treasury balances' })
  async getBalances() {
    return this.treasuryService.getBalances();
  }

  @Get('allocation')
  @ApiOperation({ summary: 'Get allocation summary across pools' })
  async getAllocationSummary() {
    return this.treasuryService.getAllocationSummary();
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get treasury transactions' })
  async getTransactions(@Query('type') type?: TransactionType) {
    return this.treasuryService.getTransactions(type);
  }

  @Post('webhook/confirm')
  @ApiOperation({ summary: 'Confirm a transaction by hash' })
  async confirmTransaction(@Body() data: { txHash: string; blockNumber: number }) {
    return this.treasuryService.confirmTransaction(data.txHash, data.blockNumber);
  }
}
