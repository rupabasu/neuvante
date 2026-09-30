import { IsInt, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateDecantConfigDto {
  @ApiProperty({ description: 'Decant volume in ML (e.g. 3, 5, 10)', example: 3 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  ml: number;

  @ApiProperty({ description: 'Empty bottle / packaging cost in Taka', example: 39.0 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  bottlePrice: number;

  @ApiProperty({ description: 'Profit margin percentage on perfume juice cost', example: 39.0 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  profitMargin: number;

  @ApiPropertyOptional({ description: 'Whether this decant rule is active for generation', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Display order sorting index', default: 0 })
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  displayOrder?: number;
}
