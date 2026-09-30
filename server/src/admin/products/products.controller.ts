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
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole, ProductStatus, ProductBadge } from '@prisma/client';

@ApiTags('Admin Products')
@ApiBearerAuth()
@Controller('admin/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // -------------------- Add Product -------------------- //
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Add a new product (Staff, Admin, Super Admin only)',
  })
  async create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  // -------------------- Get Products -------------------- //
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary:
      'Get all products with pagination and complete details (Staff, Admin, Super Admin only)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Products per page (default: 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for name/description/tags',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category ID',
  })
  @ApiQuery({
    name: 'subCategoryId',
    required: false,
    type: String,
    description: 'Filter by subcategory ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ProductStatus,
    description: 'Filter by product status',
  })
  @ApiQuery({
    name: 'badge',
    required: false,
    enum: ProductBadge,
    description: 'Filter by product badge',
  })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('subCategoryId') subCategoryId?: string,
    @Query('status') status?: ProductStatus,
    @Query('badge') badge?: ProductBadge,
  ) {
    return this.productsService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search,
      categoryId,
      subCategoryId,
      status,
      badge,
    });
  }

  // -------------------- Get Products -------------------- //
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Get details of a single product (Staff, Admin, Super Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  // -------------------- Update Products -------------------- //
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Update an existing product (Staff, Admin, Super Admin only)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, updateProductDto);
  }

  // -------------------- Delete Product -------------------- //
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Delete a product (Staff, Admin, Super Admin only)',
  })
  async remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
