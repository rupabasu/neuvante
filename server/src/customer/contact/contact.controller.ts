import {
  Body,
  Controller,
  Post,
  UseGuards,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Delete,
  Get,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ContactService } from './contact.service';
import { CreateContactDto } from './dto/create-contact.dto';

@ApiTags('Customer Contact')
@ApiBearerAuth()
@Controller('customer/contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) { }

  @Post()
  @ApiOperation({ summary: 'Create a new contact' })
  @HttpCode(HttpStatus.OK)
  async create(@Body() dto: CreateContactDto) {
    return this.contactService.create(dto);
  }
}
