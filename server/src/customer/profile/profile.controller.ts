import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Customer Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customer/profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // -------------------- Get Profile -------------------- //
  @Get()
  @ApiOperation({
    summary: 'Get current user profile (Logged-in users only)',
  })
  async getProfile(@Req() req: any) {
    return this.profileService.getProfile(req.user.userId);
  }

  // -------------------- Update Profile -------------------- //
  @Put()
  @ApiOperation({
    summary: 'Update current user profile details (Logged-in users only)',
  })
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.profileService.updateProfile(req.user.userId, dto);
  }

  // -------------------- Change Password -------------------- //
  @Put('change-password')
  @ApiOperation({
    summary: 'Change current user password (Logged-in users only)',
  })
  async changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.profileService.changePassword(req.user.userId, dto);
  }
}

