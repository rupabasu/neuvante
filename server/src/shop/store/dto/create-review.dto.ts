import { IsString, IsNumber, IsOptional, IsEmail, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ description: 'Reviewer Name' })
  @IsString()
  reviewerName: string;

  @ApiPropertyOptional({ description: 'Reviewer Email' })
  @IsEmail()
  @IsOptional()
  reviewerEmail?: string;

  @ApiProperty({ description: 'Rating (1 to 5 stars)', minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({ description: 'Review Comment text' })
  @IsString()
  @IsOptional()
  comment?: string;
}
