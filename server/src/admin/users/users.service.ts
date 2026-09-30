import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves all users who are not customers (staff, admin, super admin)
   */
  async findStaff() {
    // Fetch staff members excluding users with CUSTOMER role
    return this.prisma.user.findMany({
      where: {
        NOT: {
          role: UserRole.CUSTOMER,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        image_url: true,
        role: true,
        is_active: true,
        is_verified: true,
        last_login: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  /**
   * Retrieves all users who are customers
   */
  async findCustomers() {
    // Fetch only users with CUSTOMER role
    return this.prisma.user.findMany({
      where: {
        role: UserRole.CUSTOMER,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image_url: true,
        role: true,
        is_active: true,
        is_verified: true,
        last_login: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }
}
