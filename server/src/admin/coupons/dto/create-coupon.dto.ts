import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  Min,
  IsOptional,
  IsDateString,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CouponType } from '@prisma/client';

export class CreateCouponDto {
  @ApiProperty({ description: 'Unique coupon code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ enum: CouponType, default: CouponType.PERCENTAGE })
  @IsEnum(CouponType)
  discountType: CouponType;

  @ApiProperty({ description: 'Discount value (percentage rate or flat amount)' })
  @IsNumber()
  @Min(0)
  discountValue: number;

  @ApiPropertyOptional({ description: 'Minimum subtotal required to use this coupon', default: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  minOrderAmount?: number;

  @ApiPropertyOptional({ description: 'Maximum discount cap (applicable for PERCENTAGE type)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  maxDiscountAmount?: number;

  @ApiProperty({ description: 'Validity start date' })
  @IsDateString()
  startsAt: string;

  @ApiProperty({ description: 'Validity expiration date' })
  @IsDateString()
  expiresAt: string;

  @ApiPropertyOptional({ description: 'Total usage limit across all users' })
  @IsNumber()
  @Min(1)
  @IsOptional()
  usageLimitTotal?: number;

  @ApiPropertyOptional({ description: 'Whether the coupon is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
