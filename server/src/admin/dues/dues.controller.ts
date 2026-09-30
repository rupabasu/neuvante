import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { DuesService } from './dues.service';
import { CollectPaymentDto, DuesFilterDto } from './dto/dues.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin Dues')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/dues')
export class DuesController {
  constructor(private readonly duesService: DuesService) {}

  @Get()
  @ApiOperation({ summary: 'Get dues KPIs, customer breakdown, and unpaid sales' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'customer', required: false })
  async getDuesOverview(@Query() filter: DuesFilterDto) {
    return this.duesService.getDuesOverview(filter);
  }

  @Post('collect')
  @ApiOperation({ summary: 'Record full or partial payment collection against an order due' })
  async collectDuePayment(@Body() dto: CollectPaymentDto) {
    return this.duesService.collectDuePayment(dto);
  }
}
