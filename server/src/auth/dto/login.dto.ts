import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'superadmin@gmail.com', description: 'User email address' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '12345678', description: 'User password' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiPropertyOptional({ example: true, description: 'Remember user session for extended duration' })
  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;
}
