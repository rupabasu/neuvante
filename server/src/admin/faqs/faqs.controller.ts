import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { FaqsService } from './faqs.service';
import { CreateFaqDto } from './dto/create-faq.dto';
import { UpdateFaqDto } from './dto/update-faq.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin FAQs')
@ApiBearerAuth()
@Controller('admin/faqs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class FaqsController {
  constructor(private readonly faqsService: FaqsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new FAQ (Admin/Staff only)' })
  async create(@Body() createFaqDto: CreateFaqDto) {
    return this.faqsService.create(createFaqDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all FAQs for admin dashboard' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search question or answer' })
  async findAll(@Query('search') search?: string) {
    return this.faqsService.findAll(search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single FAQ details' })
  async findOne(@Param('id') id: string) {
    return this.faqsService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an existing FAQ (Admin/Staff only)' })
  async update(@Param('id') id: string, @Body() updateFaqDto: UpdateFaqDto) {
    return this.faqsService.update(id, updateFaqDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an FAQ (Admin/Staff only)' })
  async remove(@Param('id') id: string) {
    return this.faqsService.remove(id);
  }
}
