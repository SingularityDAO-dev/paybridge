import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FlexService } from './flex.service';

@ApiTags('FLEX Pool')
@ApiBearerAuth()
@Controller('pools/flex')
export class FlexController {
  constructor(private readonly flexService: FlexService) {}

  @Get()
  @ApiOperation({ summary: 'Get all active FLEX pools' })
  async getPools() {
    return this.flexService.getPools();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get FLEX pool details' })
  async getPool(@Param('id') id: string) {
    return this.flexService.getPool(id);
  }

  @Get('user/:userId/positions')
  @ApiOperation({ summary: 'Get user FLEX positions' })
  async getUserPositions(@Param('userId') userId: string) {
    return this.flexService.getUserPositions(userId);
  }

  @Post('webhook/deposit')
  @ApiOperation({ summary: 'Webhook for deposit events (from sync service)' })
  async processDeposit(@Body() data: {
    poolId: string;
    userId: string;
    amount: string;
    txHash: string;
    blockNumber: number;
  }) {
    return this.flexService.processDeposit(
      data.poolId,
      data.userId,
      data.amount,
      data.txHash,
      data.blockNumber,
    );
  }

  @Post('webhook/withdrawal')
  @ApiOperation({ summary: 'Webhook for withdrawal events (from sync service)' })
  async processWithdrawal(@Body() data: {
    positionId: string;
    shares: string;
    txHash: string;
  }) {
    return this.flexService.processWithdrawal(
      data.positionId,
      data.shares,
      data.txHash,
    );
  }
}
