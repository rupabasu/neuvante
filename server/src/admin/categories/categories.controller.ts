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
  ApiResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ReorderCategoryDto } from './dto/reorder-category.dto';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  // -------------------- Create Category -------------------- //
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a new Category or Subcategory (Staff/Admin only)',
  })
  @ApiResponse({ status: 201, description: 'Created successfully' })
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  // -------------------- Get All Categories -------------------- //
  @Get()
  @ApiOperation({ summary: 'Get all Categories & Subcategories' })
  @ApiQuery({
    name: 'nested',
    required: false,
    type: Boolean,
    description: 'Get categories with nested subcategories',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['parent', 'subcategory'],
    description: 'Filter categories by type',
  })
  async findAll(
    @Query('nested') nested?: string,
    @Query('type') type?: 'parent' | 'subcategory',
  ) {
    return this.categoriesService.findAll({ nested, type });
  }

  // -------------------- Get Single Category -------------------- //
  @Get(':idOrSlug')
  @ApiOperation({
    summary: 'Get a single Category or Subcategory by ID or Slug',
  })
  async findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.categoriesService.findOne(idOrSlug);
  }

  // -------------------- Rearrange Categories -------------------- //
  @Put('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Rearrange Categories or Subcategories (Staff/Admin only)',
  })
  @ApiResponse({ status: 200, description: 'Reordered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async reorder(@Body() reorderDto: ReorderCategoryDto) {
    return this.categoriesService.reorder(reorderDto);
  }

  // -------------------- Update Category -------------------- //
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update an existing Category or Subcategory (Staff/Admin only)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  // -------------------- Delete Category -------------------- //
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete a Category or Subcategory (Staff/Admin only)',
  })
  async remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
