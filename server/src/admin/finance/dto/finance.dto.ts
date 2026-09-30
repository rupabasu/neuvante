import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsEnum,
  IsDateString,
  Min,
  Max,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LoanStatus, PaymentSource } from '@prisma/client';

export class SetPartnerShareItemDto {
  @ApiProperty({ example: 'Mohammad' })
  @IsString()
  @IsNotEmpty()
  partnerName: string;

  @ApiProperty({ example: 50.0 })
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  profitSharePercentage: number;
}

export class SetPartnerSharesDto {
  @ApiProperty({ type: [SetPartnerShareItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SetPartnerShareItemDto)
  shares: SetPartnerShareItemDto[];
}

export class CreatePartnerContributionDto {
  @ApiProperty({ example: 'Mohammad' })
  @IsString()
  @IsNotEmpty()
  partnerName: string;

  @ApiProperty({ example: 40000 })
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @ApiPropertyOptional({ example: 50.0 })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  profitSharePercentage?: number;

  @ApiPropertyOptional({ example: '2026-09-04T00:00:00Z' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ example: 'Initial capital injection' })
  @IsString()
  @IsOptional()
  note?: string;
}

export class UpdatePartnerContributionDto {
  @ApiPropertyOptional({ example: 'Mohammad' })
  @IsString()
  @IsOptional()
  partnerName?: string;

  @ApiPropertyOptional({ example: 45000 })
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  @Type(() => Number)
  amount?: number;

  @ApiPropertyOptional({ example: 50.0 })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  profitSharePercentage?: number;

  @ApiPropertyOptional({ example: '2026-09-04T00:00:00Z' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ example: 'Updated note' })
  @IsString()
  @IsOptional()
  note?: string;
}

export class CreateLoanDto {
  @ApiProperty({ example: 'Momo ammu' })
  @IsString()
  @IsNotEmpty()
  lenderName: string;

  @ApiProperty({ example: 3000 })
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  principal: number;

  @ApiPropertyOptional({ example: '2026-08-26T00:00:00Z' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ example: 'Eclaire er jonne nea' })
  @IsString()
  @IsOptional()
  note?: string;
}

export class UpdateLoanDto {
  @ApiPropertyOptional({ example: 'Momo ammu' })
  @IsString()
  @IsOptional()
  lenderName?: string;

  @ApiPropertyOptional({ example: 3500 })
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  @Type(() => Number)
  principal?: number;

  @ApiPropertyOptional({ example: '2026-08-26T00:00:00Z' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ example: 'Updated loan note' })
  @IsString()
  @IsOptional()
  note?: string;
}

export class CreateLoanRepaymentDto {
  @ApiProperty({ example: 'uuid-of-loan' })
  @IsString()
  @IsNotEmpty()
  loanId: string;

  @ApiProperty({ example: 1000 })
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @ApiPropertyOptional({ example: '2026-09-04T00:00:00Z' })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ enum: PaymentSource, default: PaymentSource.CASH })
  @IsEnum(PaymentSource)
  @IsOptional()
  paymentSource?: PaymentSource;

  @ApiPropertyOptional({ example: 'Paid by Neuvante via bKash' })
  @IsString()
  @IsOptional()
  note?: string;
}
