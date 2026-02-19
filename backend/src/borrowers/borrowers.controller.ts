import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BorrowersService } from './borrowers.service';

@ApiTags('Borrower Portal (Liabify)')
@ApiBearerAuth()
@Controller('borrowers')
export class BorrowersController {
  constructor(private readonly borrowersService: BorrowersService) {}

  @Get(':id/profile')
  @ApiOperation({ summary: 'Get borrower profile' })
  async getProfile(@Param('id') id: string) {
    return this.borrowersService.getProfile(id);
  }

  @Get(':id/metrics')
  @ApiOperation({ summary: 'Get borrower metrics and credit status' })
  async getMetrics(@Param('id') id: string) {
    return this.borrowersService.getMetrics(id);
  }

  @Get(':id/term-pools')
  @ApiOperation({ summary: 'Get TERM pools linked to this borrower' })
  async getLinkedTermPools(@Param('id') id: string) {
    return this.borrowersService.getLinkedTermPools(id);
  }

  @Post(':id/drawdowns')
  @ApiOperation({ summary: 'Request a new drawdown' })
  async requestDrawdown(
    @Param('id') id: string,
    @Body() data: {
      amount: string;
      purpose: string;
      expectedRepaymentDate: string;
    },
  ) {
    return this.borrowersService.requestDrawdown(
      id,
      data.amount,
      data.purpose,
      new Date(data.expectedRepaymentDate),
    );
  }

  @Post('drawdowns/:drawdownId/approve')
  @ApiOperation({ summary: 'Approve a drawdown request' })
  async approveDrawdown(
    @Param('drawdownId') drawdownId: string,
    @Body() data: { approvedBy: string },
  ) {
    return this.borrowersService.approveDrawdown(drawdownId, data.approvedBy);
  }

  @Post('drawdowns/:drawdownId/execute')
  @ApiOperation({ summary: 'Mark drawdown as executed (after on-chain tx)' })
  async executeDrawdown(
    @Param('drawdownId') drawdownId: string,
    @Body() data: { txHash: string },
  ) {
    return this.borrowersService.executeDrawdown(drawdownId, data.txHash);
  }

  @Post(':id/repayments')
  @ApiOperation({ summary: 'Submit a repayment' })
  async submitRepayment(
    @Param('id') id: string,
    @Body() data: {
      principalAmount: string;
      interestAmount: string;
      repaymentDate: string;
    },
  ) {
    return this.borrowersService.submitRepayment(
      id,
      data.principalAmount,
      data.interestAmount,
      new Date(data.repaymentDate),
    );
  }

  @Post('repayments/:repaymentId/confirm')
  @ApiOperation({ summary: 'Confirm repayment (after on-chain receipt)' })
  async confirmRepayment(
    @Param('repaymentId') repaymentId: string,
    @Body() data: { txHash: string },
  ) {
    return this.borrowersService.confirmRepayment(repaymentId, data.txHash);
  }
}
