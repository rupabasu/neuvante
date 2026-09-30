import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({
    summary: 'Get aggregated dashboard statistics (Staff, Admin, Super Admin only)',
  })
  async getStats() {
    return this.dashboardService.getStats();
  }

  @Get('financial-stats')
  @ApiOperation({
    summary: 'Get financial statistics for analysis page',
  })
  @ApiQuery({ name: 'period', required: false })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getFinancialStats(
    @Query('period') period?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.dashboardService.getFinancialStats({
      period: period || 'monthly',
      startDate,
      endDate,
    });
  }

  @Get('perfume-profitability')
  @ApiOperation({
    summary: 'Get profit by perfume product-level metrics',
  })
  @ApiQuery({ name: 'period', required: false })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false })
  @ApiQuery({ name: 'sortOrder', required: false })
  async getPerfumeProfitability(
    @Query('period') period?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: 'profit' | 'margin' | 'revenue' | 'mlSold' | 'cost',
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.dashboardService.getPerfumeProfitability({
      period,
      startDate,
      endDate,
      search,
      sortBy,
      sortOrder,
    });
  }
}
