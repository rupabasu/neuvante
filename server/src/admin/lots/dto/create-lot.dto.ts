import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateLotItemDto {
  @ApiProperty({ description: 'Product ID' })
  @IsNotEmpty()
  @IsString()
  productId: string;

  @ApiProperty({ description: 'Bottle Size in ML (e.g. 100)' })
  @IsNumber()
  @Min(1)
  bottleSizeMl: number;

  @ApiProperty({ description: 'Number of bottles purchased' })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiProperty({ description: 'Buying price per bottle (৳)' })
  @IsNumber()
  @Min(0)
  unitBuyingPrice: number;

  @ApiPropertyOptional({
    description:
      'Pre-generated lot number (e.g. LOT-2026-SEP-29-EHAEFF). Generated server-side when omitted.',
  })
  @IsOptional()
  @IsString()
  lotNumber?: string;
}

export class CreateLotDto {
  @ApiPropertyOptional({ description: 'Lot Title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Purchase Date' })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({ description: 'Supplier / Source name' })
  @IsOptional()
  @IsString()
  supplier?: string;

  @ApiPropertyOptional({ description: 'Expense ID if created from expense' })
  @IsOptional()
  @IsString()
  expenseId?: string;

  @ApiPropertyOptional({ description: 'Optional Note' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiProperty({ description: 'Products included in this lot', type: [CreateLotItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLotItemDto)
  items: CreateLotItemDto[];
}
