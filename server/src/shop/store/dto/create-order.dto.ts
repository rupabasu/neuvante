import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus, PaymentMethod } from '@prisma/client';

export class OrderItemDto {
  @ApiProperty({ description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiPropertyOptional({ description: 'Product variant ID' })
  @IsString()
  @IsOptional()
  variantId?: string;

  @ApiPropertyOptional({ description: 'Product variant label' })
  @IsString()
  @IsOptional()
  variantLabel?: string;

  @ApiProperty({ description: 'Quantity of the product', default: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @ApiProperty({ description: 'Customer full name' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ description: 'Customer phone number' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiPropertyOptional({ description: 'Customer email address' })
  @IsString()
  @IsOptional()
  customerEmail?: string;

  @ApiProperty({ description: 'Full shipping address' })
  @IsString()
  @IsNotEmpty()
  shippingAddress: string;

  @ApiPropertyOptional({ description: 'Coupon code used' })
  @IsString()
  @IsOptional()
  couponCode?: string;

  @ApiPropertyOptional({ enum: PaymentStatus, default: PaymentStatus.COD })
  @IsOptional()
  paymentType?: PaymentStatus;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.CASH })
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'MFS transaction ID (for Bkash/Nagad/Rocket)' })
  @IsString()
  @IsOptional()
  mfsTxid?: string;

  @ApiPropertyOptional({ description: 'Manual bKash payment phone number' })
  @IsString()
  @IsOptional()
  bkashNumber?: string;

  @ApiPropertyOptional({ description: 'Manual bKash payment transaction ID' })
  @IsString()
  @IsOptional()
  trxId?: string;

  @ApiPropertyOptional({ description: 'Delivery charge amount' })
  @IsNumber()
  @IsOptional()
  deliveryCharge?: number;

  @ApiPropertyOptional({ description: 'List of items to purchase (required for guests, optional for logged-in users to checkout their cart)', type: [OrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  @IsOptional()
  items?: OrderItemDto[];
}
