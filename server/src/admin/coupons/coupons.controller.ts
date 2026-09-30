import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CouponsService } from './coupons.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin Coupons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  // -------------------- Create Coupon -------------------- //
  @Post()
  @ApiOperation({
    summary: 'Create a new coupon (Staff, Admin, Super Admin only)',
  })
  async create(@Body() createCouponDto: CreateCouponDto) {
    return this.couponsService.create(createCouponDto);
  }

  // -------------------- Get Coupons -------------------- //
  @Get()
  @ApiOperation({
    summary: 'Get all coupons (Staff, Admin, Super Admin only)',
  })
  async findAll() {
    return this.couponsService.findAll();
  }

  // -------------------- Get Coupon -------------------- //
  @Get(':id')
  @ApiOperation({
    summary: 'Get details of a single coupon (Staff, Admin, Super Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.couponsService.findOne(id);
  }

  // -------------------- Update Coupon -------------------- //
  @Put(':id')
  @ApiOperation({
    summary: 'Update an existing coupon (Staff, Admin, Super Admin only)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateCouponDto: UpdateCouponDto,
  ) {
    return this.couponsService.update(id, updateCouponDto);
  }

  // -------------------- Delete Coupon -------------------- //
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an existing coupon (Staff, Admin, Super Admin only)',
  })
  async remove(@Param('id') id: string) {
    return this.couponsService.remove(id);
  }
}
