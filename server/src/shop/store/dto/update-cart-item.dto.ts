import { IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCartItemDto {
  @ApiProperty({ description: 'New quantity of the cart item' })
  @IsNumber()
  @Min(1)
  quantity: number;
}
