import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Delete,
  Get,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ContactService } from './contact.service';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin Contact')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/contacts')
export class ContactController {
  constructor(private readonly contactService: ContactService) { }

  @Get()
  @ApiOperation({ summary: 'Get all contacts' })
  @HttpCode(HttpStatus.OK)
  async findAll() {
    return this.contactService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get contact by ID' })
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string) {
    return this.contactService.findOne(+id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete contact' })
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    return this.contactService.remove(+id);
  }
}
