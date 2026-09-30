import { IsString, IsNumber, IsOptional, IsEmail, Min, Max, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';

export class UpdateReviewDto {
  @ApiPropertyOptional({ description: 'Reviewer Name' })
  @IsString()
  @IsOptional()
  reviewerName?: string;

  @ApiPropertyOptional({ description: 'Reviewer Email' })
  @IsEmail()
  @IsOptional()
  reviewerEmail?: string;

  @ApiPropertyOptional({ description: 'Rating (1 to 5 stars)', minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  @IsOptional()
  rating?: number;

  @ApiPropertyOptional({ description: 'Review Comment text' })
  @IsString()
  @IsOptional()
  comment?: string;

  @ApiPropertyOptional({ description: 'Review approval status', enum: ReviewStatus })
  @IsEnum(ReviewStatus)
  @IsOptional()
  status?: ReviewStatus;
}
