import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole, ExpenseType } from '@prisma/client';

@ApiTags('Admin Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new expense log (Admin only)' })
  async create(@Body() dto: CreateExpenseDto) {
    return this.expensesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all expense logs with filters (Admin only)' })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ExpenseType,
    description: 'Filter by expense category type',
  })
  async findAll(@Query('type') type?: ExpenseType) {
    return this.expensesService.findAll({ type });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get complete details of a single expense log (Admin only)' })
  async findOne(@Param('id') id: string) {
    return this.expensesService.findOne(id);
  }

  @Post(':id/confirm-lots')
  @ApiOperation({ summary: 'Confirm all pending lots for an expense consignment' })
  async confirmLots(@Param('id') id: string) {
    return this.expensesService.confirmExpenseLots(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing expense log (Admin only)' })
  async update(@Param('id') id: string, @Body() dto: UpdateExpenseDto) {
    return this.expensesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an expense log completely (Admin only)' })
  async remove(@Param('id') id: string) {
    return this.expensesService.remove(id);
  }
}
