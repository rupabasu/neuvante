import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateContactDto {
  @ApiProperty({ description: 'Contact name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Contact email' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Contact subject' })
  @IsString()
  subject: string;

  @ApiProperty({ description: 'Contact message' })
  @IsString()
  message: string;
}
