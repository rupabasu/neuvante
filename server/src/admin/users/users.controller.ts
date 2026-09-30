import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // -------------------- Get Staff -------------------- //
  @Get('staff')
  @ApiOperation({
    summary: 'Get all staff, admin, and super admin users (excludes CUSTOMER role; Admin and Super Admin only)',
  })
  async getStaff() {
    return this.usersService.findStaff();
  }

  // -------------------- Get Customer -------------------- //
  @Get('customers')
  @ApiOperation({
    summary: 'Get all customer users (CUSTOMER role only; Admin and Super Admin only)',
  })
  async getCustomers() {
    return this.usersService.findCustomers();
  }
}
