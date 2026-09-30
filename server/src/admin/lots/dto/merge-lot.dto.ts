import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class MergeLotDto {
  @ApiProperty({ description: 'Target Lot Item ID to merge remaining ML into' })
  @IsNotEmpty()
  @IsString()
  targetLotItemId: string;
}
