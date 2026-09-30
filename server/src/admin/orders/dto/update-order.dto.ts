import {
  IsEnum,
  IsNumber,
  Min,
  IsOptional,
  IsString,
  IsArray,
  IsDateString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus, PaymentMethod, OrderSource } from '@prisma/client';

export class UpdateOrderItemDto {
  @ApiPropertyOptional({ description: 'Product ID' })
  @IsString()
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

  @ApiPropertyOptional({ description: 'Quantity of product', default: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ description: 'Custom selling price override per unit' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;
}

export class UpdateOrderDto {
  @ApiPropertyOptional({ description: 'Customer full name' })
  @IsString()
  @IsOptional()
  customerName?: string;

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

  @ApiPropertyOptional({ enum: OrderSource })
  @IsEnum(OrderSource)
  @IsOptional()
  source?: OrderSource;

  @ApiPropertyOptional({ description: 'Manual order notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ enum: PaymentStatus })
  @IsEnum(PaymentStatus)
  @IsOptional()
  paymentType?: PaymentStatus;

  @ApiPropertyOptional({ enum: PaymentMethod })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'MFS sender phone number (bKash / Nagad / Rocket)' })
  @IsString()
  @IsOptional()
  bkashNumber?: string;

  @ApiPropertyOptional({ description: 'MFS Transaction ID' })
  @IsString()
  @IsOptional()
  mfsTxid?: string;

  @ApiPropertyOptional({ description: 'Amount paid by customer' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  amountPaid?: number;

  @ApiPropertyOptional({ description: 'Manual delivery charge' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  deliveryCharge?: number;

  @ApiPropertyOptional({ enum: ['PERCENTAGE', 'FLAT'], description: 'Discount type' })
  @IsEnum(['PERCENTAGE', 'FLAT'])
  @IsOptional()
  discountType?: 'PERCENTAGE' | 'FLAT';

  @ApiPropertyOptional({ description: 'Discount value (flat or percentage)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountValue?: number;

  @ApiPropertyOptional({ type: [UpdateOrderItemDto], description: 'Items to be ordered' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateOrderItemDto)
  @IsOptional()
  items?: UpdateOrderItemDto[];

  @ApiPropertyOptional({ description: 'Order Creation Date' })
  @IsOptional()
  @IsDateString()
  createdAt?: string;
}
