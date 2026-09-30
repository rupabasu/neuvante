import {
  IsEnum,
  IsNumber,
  Min,
  IsOptional,
  IsString,
  IsNotEmpty,
  IsArray,
  IsDateString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus, PaymentMethod, OrderSource } from '@prisma/client';

export class AdminOrderItemDto {
  @ApiProperty({ description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiPropertyOptional({ description: 'Variant ID for specific ml/type selection' })
  @IsString()
  @IsOptional()
  variantId?: string;

  @ApiPropertyOptional({ description: 'Custom manual decant ml amount (used instead of a preset variant)' })
  @IsNumber()
  @Min(1)
  @IsOptional()
  customMl?: number;

  @ApiProperty({ description: 'Quantity of product' })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ description: 'Custom selling price override per unit' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;
}

export class CreateAdminOrderDto {
  @ApiProperty({ description: 'Customer full name' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiPropertyOptional({ description: 'Customer phone number' })
  @IsString()
  @IsOptional()
  customerPhone?: string;

  @ApiPropertyOptional({ description: 'Customer email address' })
  @IsString()
  @IsOptional()
  customerEmail?: string;

  @ApiPropertyOptional({ description: 'Shipping address for order delivery' })
  @IsString()
  @IsOptional()
  shippingAddress?: string;

  @ApiProperty({ enum: OrderSource, description: 'Source channel of the order (FB, Instagram, etc.)' })
  @IsEnum(OrderSource)
  @IsNotEmpty()
  source: OrderSource;

  @ApiPropertyOptional({ description: 'Manual order notes / social media handle links' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ enum: PaymentStatus, default: PaymentStatus.COD })
  @IsEnum(PaymentStatus)
  @IsOptional()
  paymentType?: PaymentStatus;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'MFS sender phone number (bKash / Nagad / Rocket)' })
  @IsString()
  @IsOptional()
  bkashNumber?: string;

  @ApiPropertyOptional({ description: 'MFS transaction ID (TxID / TrxID)' })
  @IsString()
  @IsOptional()
  mfsTxid?: string;

  @ApiPropertyOptional({ description: 'Manual delivery charge' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  deliveryCharge?: number;

  @ApiPropertyOptional({ description: 'Amount paid upfront (only for PARTIAL_PAID orders)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  amountPaid?: number;

  @ApiPropertyOptional({ enum: ['PERCENTAGE', 'FLAT'], description: 'Discount type' })
  @IsEnum(['PERCENTAGE', 'FLAT'])
  @IsOptional()
  discountType?: 'PERCENTAGE' | 'FLAT';

  @ApiPropertyOptional({ description: 'Discount value (flat or percentage)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountValue?: number;

  @ApiProperty({ type: [AdminOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminOrderItemDto)
  items: AdminOrderItemDto[];

  @ApiPropertyOptional({ description: 'Order Creation Date' })
  @IsOptional()
  @IsDateString()
  createdAt?: string;
}
