import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves the current user's profile details
   */
  async getProfile(userId: string) {
    // Find unique user and select only safe fields
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image_url: true,
        role: true,
        is_active: true,
        is_verified: true,
        last_login: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found.');
    }

    return user;
  }

  /**
   * Updates the current user's profile details
   */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    // Verify user existence
    await this.getProfile(userId);

    // Update user profile fields in the database
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.image_url !== undefined && { image_url: dto.image_url }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image_url: true,
        role: true,
        is_active: true,
        is_verified: true,
        last_login: true,
        created_at: true,
        updated_at: true,
      },
    });
  }

  /**
   * Changes the user's password after validating the current password
   */
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    // Verify current password
    const isPasswordMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isPasswordMatch) {
      throw new BadRequestException('Incorrect current password.');
    }

    // Hash the new password
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(dto.newPassword, salt);

    // Update the password in database
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { success: true, message: 'Password changed successfully.' };
  }
}

