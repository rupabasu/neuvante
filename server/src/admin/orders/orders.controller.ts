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
  ApiQuery,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { CreateAdminOrderDto } from './dto/create-admin-order.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole, OrderStatus } from '@prisma/client';

@ApiTags('Admin Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // -------------------- Create Order (Manual/Social) -------------------- //
  @Post()
  @ApiOperation({
    summary: 'Create a new order manually (Staff, Admin, Super Admin only)',
  })
  async create(@Body() createAdminOrderDto: CreateAdminOrderDto) {
    return this.ordersService.create(createAdminOrderDto);
  }

  // -------------------- Get Orders -------------------- //
  @Get()
  @ApiOperation({
    summary: 'Get all orders with pagination and filters (Staff, Admin, Super Admin only)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Orders per page (default: 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for name/phone/email/order ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: OrderStatus,
    description: 'Filter by order status',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Filter orders starting from date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'Filter orders up to date (YYYY-MM-DD)',
  })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: OrderStatus,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.ordersService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search,
      status,
      startDate,
      endDate,
    });
  }

  // -------------------- Get Order Details -------------------- //
  @Get(':id')
  @ApiOperation({
    summary: 'Get complete details of a single order (Staff, Admin, Super Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  // -------------------- Update Order Status -------------------- //
  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update order status and adjust stock levels (Staff, Admin, Super Admin only)',
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, updateOrderStatusDto.status);
  }

  // -------------------- Delete Order -------------------- //
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an order completely (Staff, Admin, Super Admin only)',
  })
  async remove(@Param('id') id: string) {
    return this.ordersService.remove(id);
  }

  // -------------------- Update Order General Info / Items / Payment -------------------- //
  @Patch(':id')
  @ApiOperation({
    summary: 'Update order details, payments, and optional item list (Staff, Admin, Super Admin only)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, updateOrderDto);
  }
}
