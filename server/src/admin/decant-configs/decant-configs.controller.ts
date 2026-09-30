import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DecantConfigsService } from './decant-configs.service';
import { CreateDecantConfigDto } from './dto/create-decant-config.dto';
import { UpdateDecantConfigDto } from './dto/update-decant-config.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Decant Configurations')
@Controller('admin/decant-configs')
export class DecantConfigsController {
  constructor(private readonly decantConfigsService: DecantConfigsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all decant configurations' })
  async findAll() {
    await this.decantConfigsService.ensureDefaults();
    return this.decantConfigsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single decant configuration by ID' })
  async findOne(@Param('id') id: string) {
    return this.decantConfigsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new decant rule (Admin only)' })
  @ApiResponse({ status: 201, description: 'Created successfully' })
  async create(@Body() dto: CreateDecantConfigDto) {
    return this.decantConfigsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a decant rule (Admin only)' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateDecantConfigDto,
  ) {
    return this.decantConfigsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a decant rule (Admin only)' })
  async remove(@Param('id') id: string) {
    return this.decantConfigsService.remove(id);
  }
}
