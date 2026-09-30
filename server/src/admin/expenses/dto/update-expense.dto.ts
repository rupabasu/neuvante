import { PartialType } from '@nestjs/swagger';
import { CreateExpenseDto, ExpenseItemDto } from './create-expense.dto';
import { IsOptional, IsString, IsArray, ValidateNested, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class UpdateExpenseItemDto {
  @ApiPropertyOptional({ description: 'ID of existing item (leave empty for new items)' })
  @IsString()
  @IsOptional()
  id?: string;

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
      'Pre-generated lot number, used only if this item creates a new stock lot (e.g. LOT-2026-SEP-29-EHAEFF).',
  })
  @IsString()
  @IsOptional()
  lotNumber?: string;
}

export class UpdateExpenseDto extends PartialType(CreateExpenseDto) {
  @ApiPropertyOptional({ type: [UpdateExpenseItemDto], description: 'Items in this expense' })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => UpdateExpenseItemDto)
  items?: UpdateExpenseItemDto[];
}
