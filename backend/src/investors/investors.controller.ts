import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InvestorsService } from './investors.service';

@ApiTags('Investor Portal')
@ApiBearerAuth()
@Controller('investors')
export class InvestorsController {
  constructor(private readonly investorsService: InvestorsService) {}

  @Post('auth/nonce')
  @ApiOperation({ summary: 'Generate SIWE nonce for wallet authentication' })
  async generateNonce(@Body() data: { walletAddress: string }) {
    const nonce = `paybridge-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    await this.investorsService.updateNonce(data.walletAddress, nonce);
    return { nonce };
  }

  @Post('auth/verify')
  @ApiOperation({ summary: 'Verify SIWE signature and login' })
  async verifyAndLogin(@Body() data: { walletAddress: string; signature: string; message: string }) {
    // In production: verify SIWE signature
    const user = await this.investorsService.findOrCreateUser(data.walletAddress);
    return {
      user,
      token: 'jwt-token-here', // In production: generate actual JWT
    };
  }

  @Get(':walletAddress')
  @ApiOperation({ summary: 'Get user profile' })
  async getUser(@Param('walletAddress') walletAddress: string) {
    return this.investorsService.getUserByWallet(walletAddress);
  }

  @Get(':walletAddress/portfolio')
  @ApiOperation({ summary: 'Get portfolio summary' })
  async getPortfolio(@Param('walletAddress') walletAddress: string) {
    const user = await this.investorsService.getUserByWallet(walletAddress);
    return this.investorsService.getPortfolio(user.id);
  }

  @Get(':walletAddress/portfolio/detailed')
  @ApiOperation({ summary: 'Get detailed portfolio with all positions' })
  async getDetailedPortfolio(@Param('walletAddress') walletAddress: string) {
    const user = await this.investorsService.getUserByWallet(walletAddress);
    return this.investorsService.getDetailedPortfolio(user.id);
  }
}
