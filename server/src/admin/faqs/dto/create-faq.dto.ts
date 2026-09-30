import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFaqDto {
  @ApiProperty({ description: 'The question of the FAQ item' })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({ description: 'The answer of the FAQ item' })
  @IsString()
  @IsNotEmpty()
  answer: string;

  @ApiProperty({ description: 'Display ordering weight', required: false, default: 0 })
  @IsInt()
  @IsOptional()
  displayOrder?: number;

  @ApiProperty({ description: 'Whether the FAQ is visible on the site', required: false, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
