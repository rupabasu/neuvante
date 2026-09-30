import {
  IsString,
  IsOptional,
  IsNumber,
  IsPositive,
  IsArray,
  IsEnum,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { ProductStatus, UnitMeasurement, ProductBadge, VariantType } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { ValidateNested, IsInt } from 'class-validator';

export class ProductVariantDto {
  @ApiProperty({ description: 'Size in ML' })
  @IsInt()
  @Min(1)
  @Transform(({ value }) => {
    const val = Number(value);
    console.log(`[DTO Transform] ml: ${value} -> ${val} (type: ${typeof val})`);
    return val;
  })
  ml: number;

  @ApiProperty({ enum: VariantType })
  @IsEnum(VariantType)
  type: VariantType;

  @ApiPropertyOptional({ description: 'Regular Price' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value, obj }) => {
    if (value === undefined || value === null || value === "") {
      return Number(obj?.sellingPrice) || 0;
    }
    const val = Number(value);
    return isNaN(val) ? (Number(obj?.sellingPrice) || 0) : val;
  })
  regularPrice?: number;

  @ApiProperty({ description: 'Selling Price' })
  @IsNumber()
  @IsPositive()
  @Transform(({ value }) => {
    const val = Number(value);
    return val;
  })
  sellingPrice: number;

  @ApiPropertyOptional({ description: 'Buying price/cost of the variant' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === "") return 0;
    const val = Number(value);
    return isNaN(val) ? 0 : val;
  })
  buyingPrice?: number;

  @ApiPropertyOptional({ description: 'Bottle Price' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === "") return 0;
    const val = Number(value);
    return isNaN(val) ? 0 : val;
  })
  bottlePrice?: number;

  @ApiPropertyOptional({ description: 'Profit Margin percentage' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === "") return 0;
    const val = Number(value);
    return isNaN(val) ? 0 : val;
  })
  profitMargin?: number;

  @ApiProperty({ description: 'Stock amount' })
  @IsInt()
  @Min(0)
  @Transform(({ value }) => {
    const val = Number(value);
    console.log(`[DTO Transform] stock: ${value} -> ${val} (type: ${typeof val})`);
    return val;
  })
  stock: number;
}

export class CreateProductDto {
  @ApiProperty({ description: 'Product name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Product custom slug (auto-generated if not provided)' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiProperty({ description: 'Category ID relationship' })
  @IsString()
  categoryId: string;

  @ApiPropertyOptional({ description: 'Sub-category ID relationship' })
  @IsString()
  @IsOptional()
  subCategoryId?: string;

  @ApiPropertyOptional({ description: 'Brand ID relationship' })
  @IsString()
  @IsOptional()
  brandId?: string;

  @ApiProperty({ description: 'Full description of the product' })
  @IsString()
  description: string;

  @ApiPropertyOptional({ description: 'Short description/summary of the product' })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiPropertyOptional({ description: 'Discount percentage rate (0 to 100)', default: 0.00 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  discountRate?: number;

  @ApiPropertyOptional({ description: 'Regular base price of the product' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value, obj }) => {
    if (value === undefined || value === null || value === "") {
      return Number(obj?.sellingPrice) || 0;
    }
    const val = Number(value);
    return isNaN(val) ? (Number(obj?.sellingPrice) || 0) : val;
  })
  regularPrice?: number;

  @ApiProperty({ description: 'Actual selling price of the product' })
  @IsNumber()
  @IsPositive()
  sellingPrice: number;

  @ApiPropertyOptional({ description: 'Buying price/cost of the product' })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  buyingPrice?: number;

  @ApiPropertyOptional({ description: 'Profit margin percentage of the product' })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === "") return 0;
    const val = Number(value);
    return isNaN(val) ? 0 : val;
  })
  profitMargin?: number;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.ACTIVE })
  @IsEnum(ProductStatus)
  @IsOptional()
  status?: ProductStatus;

  @ApiPropertyOptional({ enum: UnitMeasurement, default: UnitMeasurement.PCS })
  @IsEnum(UnitMeasurement)
  @IsOptional()
  unit?: UnitMeasurement;

  @ApiPropertyOptional({ description: 'Inventory stock level', default: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ description: 'Full (undecanted) bottle size in ML' })
  @IsInt()
  @Min(1)
  @IsOptional()
  fullBottleMl?: number;

  @ApiPropertyOptional({ description: 'Array of product image URLs', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  images?: string[];

  @ApiPropertyOptional({ enum: ProductBadge, default: ProductBadge.NONE })
  @IsEnum(ProductBadge)
  @IsOptional()
  badge?: ProductBadge;

  @ApiPropertyOptional({ description: 'Whether the product is featured on homepage', default: false })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @ApiPropertyOptional({ description: 'SEO Meta Title' })
  @IsString()
  @IsOptional()
  metaTitle?: string;

  @ApiPropertyOptional({ description: 'SEO Meta Description' })
  @IsString()
  @IsOptional()
  metaDescription?: string;

  @ApiPropertyOptional({ description: 'Search tags / keywords', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ description: 'Size variants', type: [ProductVariantDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];

  @ApiPropertyOptional({ description: 'Seasons', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  seasons?: string[];

  @ApiPropertyOptional({ description: 'Occasions', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  occasions?: string[];

  @ApiPropertyOptional({ description: 'Scent Profiles', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  scentProfile?: string[];

  @ApiPropertyOptional({ description: 'Concentration' })
  @IsString()
  @IsOptional()
  concentration?: string;

  @ApiPropertyOptional({ description: 'Gender' })
  @IsString()
  @IsOptional()
  gender?: string;
}
