import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, description: 'New status of the order' })
  @IsEnum(OrderStatus)
  @IsNotEmpty()
  status: OrderStatus;
}
