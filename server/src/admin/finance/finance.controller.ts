import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import {
  CreatePartnerContributionDto,
  UpdatePartnerContributionDto,
  CreateLoanDto,
  UpdateLoanDto,
  CreateLoanRepaymentDto,
  SetPartnerSharesDto,
} from './dto/finance.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole, LoanStatus } from '@prisma/client';

@ApiTags('Admin Finance & Capital')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  // 1. Cash Flow
  @Get('cash-flow')
  @ApiOperation({ summary: 'Get Cash In, Cash Out and Cash on Hand statement' })
  @ApiQuery({ name: 'period', required: false, enum: ['all', 'daily', 'weekly', 'monthly', 'yearly'] })
  async getCashFlow(@Query('period') period?: 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly') {
    return this.financeService.getCashFlow(period || 'all');
  }

  // 2. Partner Contributions (Capital)
  @Get('partner-contributions')
  @ApiOperation({ summary: 'Get all partner capital contributions' })
  @ApiQuery({ name: 'partnerName', required: false })
  async getPartnerContributions(@Query('partnerName') partnerName?: string) {
    return this.financeService.getPartnerContributions(partnerName);
  }

  @Post('partner-contributions')
  @ApiOperation({ summary: 'Record a new partner capital contribution' })
  async createPartnerContribution(@Body() dto: CreatePartnerContributionDto) {
    return this.financeService.createPartnerContribution(dto);
  }

  @Put('partner-contributions/:id')
  @ApiOperation({ summary: 'Update a partner capital contribution' })
  async updatePartnerContribution(
    @Param('id') id: string,
    @Body() dto: UpdatePartnerContributionDto,
  ) {
    return this.financeService.updatePartnerContribution(id, dto);
  }

  @Delete('partner-contributions/:id')
  @ApiOperation({ summary: 'Delete a partner capital contribution' })
  async deletePartnerContribution(@Param('id') id: string) {
    return this.financeService.deletePartnerContribution(id);
  }

  // 3. Profit Split
  @Get('profit-split')
  @ApiOperation({ summary: 'Get dynamic profit split by partner equity share %' })
  @ApiQuery({ name: 'period', required: false, enum: ['all', 'monthly', 'yearly'] })
  async getProfitSplit(@Query('period') period?: 'all' | 'monthly' | 'yearly') {
    return this.financeService.getProfitSplit(period || 'all');
  }

  @Put('partner-shares')
  @ApiOperation({ summary: 'Update configured profit share percentages for partners' })
  async setPartnerShares(@Body() dto: SetPartnerSharesDto) {
    return this.financeService.setPartnerShares(dto);
  }

  // 4. Loans (Debt Obligations)
  @Get('loans')
  @ApiOperation({ summary: 'Get all loans with repaid and outstanding amounts' })
  @ApiQuery({ name: 'status', required: false, enum: LoanStatus })
  async getLoans(@Query('status') status?: LoanStatus) {
    return this.financeService.getLoans(status);
  }

  @Post('loans')
  @ApiOperation({ summary: 'Record a new loan' })
  async createLoan(@Body() dto: CreateLoanDto) {
    return this.financeService.createLoan(dto);
  }

  @Put('loans/:id')
  @ApiOperation({ summary: 'Update an existing loan' })
  async updateLoan(@Param('id') id: string, @Body() dto: UpdateLoanDto) {
    return this.financeService.updateLoan(id, dto);
  }

  @Delete('loans/:id')
  @ApiOperation({ summary: 'Delete a loan and cascade delete repayments' })
  async deleteLoan(@Param('id') id: string) {
    return this.financeService.deleteLoan(id);
  }

  @Get('loans/:id/history')
  @ApiOperation({ summary: 'Get detailed repayment history ledger for a loan' })
  async getLoanHistory(@Param('id') id: string) {
    return this.financeService.getLoanHistory(id);
  }

  // 5. Repayments
  @Get('repayments')
  @ApiOperation({ summary: 'Get master loan repayments list' })
  @ApiQuery({ name: 'loanId', required: false })
  async getLoanRepayments(@Query('loanId') loanId?: string) {
    return this.financeService.getLoanRepayments(loanId);
  }

  @Post('repayments')
  @ApiOperation({ summary: 'Record full or partial repayment for a loan' })
  async createLoanRepayment(@Body() dto: CreateLoanRepaymentDto) {
    return this.financeService.createLoanRepayment(dto);
  }

  @Delete('repayments/:id')
  @ApiOperation({ summary: 'Reverse / delete a loan repayment' })
  async deleteLoanRepayment(@Param('id') id: string) {
    return this.financeService.deleteLoanRepayment(id);
  }
}
