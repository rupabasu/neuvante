import {
  IsEnum,
  IsNumber,
  Min,
  IsOptional,
  IsString,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseType } from '@prisma/client';

export class ExpenseItemDto {
  @ApiPropertyOptional({ description: 'Perfume / product name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Product ID (for PRODUCT type)' })
  @IsString()
  @IsOptional()
  productId?: string;

  @ApiPropertyOptional({ description: 'Bottle Size in ML (e.g. 100 for PRODUCT)' })
  @IsNumber()
  @IsOptional()
  bottleSizeMl?: number;

  @ApiPropertyOptional({ description: 'Size for bottle/sticker/box' })
  @IsString()
  @IsOptional()
  size?: string;

  @ApiProperty({ description: 'Unit price of item' })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiProperty({ description: 'Quantity of item' })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ description: 'Supplier / vendor name' })
  @IsString()
  @IsOptional()
  source?: string;

  @ApiPropertyOptional({
    description:
      'Pre-generated lot number for the stock lot this item creates (e.g. LOT-2026-SEP-29-EHAEFF). Generated server-side when omitted.',
  })
  @IsString()
  @IsOptional()
  lotNumber?: string;
}

export class CreateExpenseDto {
  @ApiProperty({ enum: ExpenseType, description: 'Type of the expense (PRODUCT, BOTTLE, STICKER, BOX)' })
  @IsEnum(ExpenseType)
  @IsNotEmpty()
  type: ExpenseType;

  @ApiPropertyOptional({ description: 'Specific category name (e.g. Decant supplies, Packaging & labels)' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ description: 'Cost type (One-time, Variable, Marketing, Stall, Monthly)' })
  @IsString()
  @IsOptional()
  costType?: string;

  @ApiPropertyOptional({ description: 'Lot title (for PRODUCT type)' })
  @IsString()
  @IsOptional()
  lotTitle?: string;

  @ApiPropertyOptional({ description: 'Supplier name' })
  @IsString()
  @IsOptional()
  supplier?: string;

  @ApiPropertyOptional({ description: 'Purchase date' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ description: 'Logistics cost (shipping/delivery cost)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  logisticsCost?: number;

  @ApiPropertyOptional({ description: 'Custom notes or comments' })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ description: 'Perfume Product ID if category is Decant loss' })
  @IsString()
  @IsOptional()
  productId?: string;

  @ApiPropertyOptional({ description: 'Volume of perfume lost in ML' })
  @IsNumber()
  @Min(0.1)
  @IsOptional()
  lostMl?: number;

  @ApiProperty({ type: [ExpenseItemDto], description: 'List of expense line items' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExpenseItemDto)
  items: ExpenseItemDto[];
}
