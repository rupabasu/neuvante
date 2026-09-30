import { IsString, IsOptional, IsUrl, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBrandDto {
  @ApiProperty({ description: 'Brand name', example: 'Lattafa' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Logo image URL', example: 'https://...' })
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  logoUrl?: string;
}
