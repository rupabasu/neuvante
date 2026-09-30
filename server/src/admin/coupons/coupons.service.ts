import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper to map Decimal fields to Number to avoid serialization issues
   */
  private mapCouponDecimals(coupon: any) {
    if (!coupon) return null;
    return {
      ...coupon,
      discountValue: coupon.discountValue ? Number(coupon.discountValue) : 0,
      minOrderAmount: coupon.minOrderAmount ? Number(coupon.minOrderAmount) : 0,
      maxDiscountAmount: coupon.maxDiscountAmount ? Number(coupon.maxDiscountAmount) : null,
    };
  }

  /**
   * Adds a new coupon to the database
   */
  async create(dto: CreateCouponDto) {
    // Check if a coupon with the same code already exists
    const existing = await this.prisma.coupon.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Coupon code "${dto.code}" already exists.`);
    }

    // Create the coupon record in the database
    const coupon = await this.prisma.coupon.create({
      data: {
        code: dto.code.toUpperCase(),
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderAmount: dto.minOrderAmount ?? 0,
        maxDiscountAmount: dto.maxDiscountAmount ?? null,
        startsAt: new Date(dto.startsAt),
        expiresAt: new Date(dto.expiresAt),
        usageLimitTotal: dto.usageLimitTotal ?? null,
        isActive: dto.isActive ?? true,
      },
    });

    return this.mapCouponDecimals(coupon);
  }

  /**
   * Get all coupons from the database
   */
  async findAll() {
    // Retrieve list of all coupons ordered by creation date
    const coupons = await this.prisma.coupon.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    return coupons.map((c) => this.mapCouponDecimals(c));
  }

  /**
   * Get a single coupon by ID
   */
  async findOne(id: string) {
    // Find coupon by unique identifier
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
    });
    if (!coupon) {
      throw new NotFoundException(`Coupon with ID "${id}" not found.`);
    }
    return this.mapCouponDecimals(coupon);
  }

  /**
   * Update an existing coupon
   */
  async update(id: string, dto: UpdateCouponDto) {
    // Verify that the coupon exists
    await this.findOne(id);

    // If code is updated, verify it is unique
    if (dto.code) {
      const codeUpper = dto.code.toUpperCase();
      const duplicate = await this.prisma.coupon.findFirst({
        where: {
          code: codeUpper,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new ConflictException(`Coupon code "${dto.code}" is already in use.`);
      }
    }

    // Update coupon details in the database
    const updated = await this.prisma.coupon.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code.toUpperCase() }),
        ...(dto.discountType && { discountType: dto.discountType }),
        ...(dto.discountValue !== undefined && { discountValue: dto.discountValue }),
        ...(dto.minOrderAmount !== undefined && { minOrderAmount: dto.minOrderAmount }),
        ...(dto.maxDiscountAmount !== undefined && { maxDiscountAmount: dto.maxDiscountAmount }),
        ...(dto.startsAt && { startsAt: new Date(dto.startsAt) }),
        ...(dto.expiresAt && { expiresAt: new Date(dto.expiresAt) }),
        ...(dto.usageLimitTotal !== undefined && { usageLimitTotal: dto.usageLimitTotal }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    return this.mapCouponDecimals(updated);
  }

  /**
   * Delete an existing coupon
   */
  async remove(id: string) {
    // Verify that the coupon exists
    await this.findOne(id);

    // Delete coupon from the database
    await this.prisma.coupon.delete({
      where: { id },
    });

    return { message: 'Coupon successfully deleted' };
  }
}
