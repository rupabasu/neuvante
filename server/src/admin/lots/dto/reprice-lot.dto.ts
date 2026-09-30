import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min } from 'class-validator';

export class RepriceLotDto {
  @ApiPropertyOptional({ description: 'Target Full Bottle Selling Price (৳)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  targetSellingPrice?: number;

  @ApiPropertyOptional({ description: 'Target Regular Price (৳)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  targetRegularPrice?: number;
}
