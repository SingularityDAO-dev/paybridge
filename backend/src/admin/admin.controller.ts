import { Controller, Get, Post, Put, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { UserRole } from '../database/entities';

@ApiTags('Admin Console')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard stats' })
  async getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  @ApiOperation({ summary: 'List all users' })
  async getAllUsers() {
    return this.adminService.getAllUsers();
  }

  @Put('users/:id/role')
  @ApiOperation({ summary: 'Update user role' })
  async updateUserRole(
    @Param('id') id: string,
    @Body() data: { role: UserRole },
  ) {
    await this.adminService.updateUserRole(id, data.role);
    return { success: true };
  }

  @Post('pools/flex')
  @ApiOperation({ summary: 'Create new FLEX pool' })
  async createFlexPool(@Body() data: {
    name: string;
    token: string;
    contractAddress: string;
    maxDepositCap?: string;
    minDepositAmount?: string;
  }) {
    return this.adminService.createFlexPool(data);
  }

  @Put('pools/flex/:id')
  @ApiOperation({ summary: 'Update FLEX pool' })
  async updateFlexPool(
    @Param('id') id: string,
    @Body() data: Partial<{ maxDepositCap: string; minDepositAmount: string; status: string }>,
  ) {
    return this.adminService.updateFlexPool(id, data);
  }

  @Post('pools/term')
  @ApiOperation({ summary: 'Create new TERM pool' })
  async createTermPool(@Body() data: {
    name: string;
    token: string;
    tenorDays: number;
    targetApy: number;
    maturityDate: string;
    depositDeadline: string;
    contractAddress: string;
    borrowerProfileId: string;
    maxDepositCap?: string;
    minDepositAmount?: string;
  }) {
    return this.adminService.createTermPool({
      ...data,
      maturityDate: new Date(data.maturityDate),
      depositDeadline: new Date(data.depositDeadline),
    });
  }

  @Put('pools/term/:id')
  @ApiOperation({ summary: 'Update TERM pool' })
  async updateTermPool(
    @Param('id') id: string,
    @Body() data: Partial<{ maxDepositCap: string; status: string }>,
  ) {
    return this.adminService.updateTermPool(id, data);
  }

  @Post('borrowers')
  @ApiOperation({ summary: 'Create new borrower profile' })
  async createBorrowerProfile(@Body() data: {
    name: string;
    type: string;
    totalCreditLimit: string;
    contactInfo?: { email: string; phone?: string };
  }) {
    return this.adminService.createBorrowerProfile(data);
  }

  @Put('borrowers/:id')
  @ApiOperation({ summary: 'Update borrower profile' })
  async updateBorrowerProfile(
    @Param('id') id: string,
    @Body() data: Partial<{ totalCreditLimit: string; status: string; riskScore: number }>,
  ) {
    return this.adminService.updateBorrowerProfile(id, data);
  }

  @Get('events/pending')
  @ApiOperation({ summary: 'Get pending blockchain events' })
  async getPendingEvents() {
    return this.adminService.getPendingEvents();
  }

  @Post('events/:id/process')
  @ApiOperation({ summary: 'Mark event as processed' })
  async markEventProcessed(@Param('id') id: string) {
    await this.adminService.markEventProcessed(id);
    return { success: true };
  }
}
