import { IsString, IsOptional, IsEnum } from 'class-validator';
import { CategoryStatus } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoryDto {
  @ApiProperty({ description: 'Category name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'URL-friendly slug (auto-generated if not provided)' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ description: 'Category image URL' })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Parent category ID (provide to make this a subcategory)' })
  @IsString()
  @IsOptional()
  parentId?: string;

  @ApiPropertyOptional({ enum: CategoryStatus, default: CategoryStatus.DRAFT })
  @IsEnum(CategoryStatus)
  @IsOptional()
  status?: CategoryStatus;
}
