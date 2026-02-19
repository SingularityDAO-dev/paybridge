import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TermService } from './term.service';

@ApiTags('TERM Pool')
@ApiBearerAuth()
@Controller('pools/term')
export class TermController {
  constructor(private readonly termService: TermService) {}

  @Get()
  @ApiOperation({ summary: 'Get all TERM pools' })
  async getPools() {
    return this.termService.getPools();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get TERM pool details' })
  async getPool(@Param('id') id: string) {
    return this.termService.getPool(id);
  }

  @Get('user/:userId/positions')
  @ApiOperation({ summary: 'Get user TERM positions' })
  async getUserPositions(@Param('userId') userId: string) {
    return this.termService.getUserPositions(userId);
  }

  @Post('webhook/deposit')
  @ApiOperation({ summary: 'Webhook for deposit events' })
  async processDeposit(@Body() data: {
    poolId: string;
    userId: string;
    amount: string;
    txHash: string;
    blockNumber: number;
  }) {
    return this.termService.processDeposit(
      data.poolId,
      data.userId,
      data.amount,
      data.txHash,
      data.blockNumber,
    );
  }

  @Post('webhook/maturity')
  @ApiOperation({ summary: 'Process pool maturity (from treasury)' })
  async processMaturity(@Body() data: {
    poolId: string;
    totalRepaid: string;
  }) {
    return this.termService.processMaturity(data.poolId, data.totalRepaid);
  }

  @Post('webhook/redemption')
  @ApiOperation({ summary: 'Webhook for redemption events' })
  async processRedemption(@Body() data: {
    positionId: string;
    txHash: string;
  }) {
    return this.termService.processRedemption(data.positionId, data.txHash);
  }

  @Get('admin/matured')
  @ApiOperation({ summary: 'Get pools ready for maturity processing' })
  async getMaturedPools() {
    return this.termService.getMaturedPools();
  }
}
