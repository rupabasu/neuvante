import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class CollectPaymentDto {
  @ApiProperty({ example: 'b1d0344d-f952-4753-9a40-a19e53093121' })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({ example: 1400 })
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ example: 'Collected in cash via counter' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class DuesFilterDto {
  @ApiPropertyOptional({ example: 'Abdullah' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ example: 'Abdullah bhaia' })
  @IsString()
  @IsOptional()
  customer?: string;
}
