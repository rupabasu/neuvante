import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { ReviewsService } from './reviews.service';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole, ReviewStatus } from '@prisma/client';

@ApiTags('Admin Reviews')
@ApiBearerAuth()
@Controller('admin/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // -------------------- Get Reviews -------------------- //
  @Get()
  @ApiOperation({
    summary: 'Get all product reviews with pagination, search, and filters (Admin, Super Admin only)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Reviews per page (default: 10)' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search term for name/comment/product' })
  @ApiQuery({ name: 'status', required: false, enum: ReviewStatus, description: 'Filter by approval status' })
  @ApiQuery({ name: 'productId', required: false, type: String, description: 'Filter by product ID' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: ReviewStatus,
    @Query('productId') productId?: string,
  ) {
    return this.reviewsService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search,
      status,
      productId,
    });
  }

  // -------------------- Get Single Review -------------------- //
  @Get(':id')
  @ApiOperation({
    summary: 'Get details of a single product review (Admin, Super Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.reviewsService.findOne(id);
  }

  // -------------------- Update Review -------------------- //
  @Put(':id')
  @ApiOperation({
    summary: 'Update review details or change approval status (Admin, Super Admin only)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, updateReviewDto);
  }

  // -------------------- Delete Review -------------------- //
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a product review (Admin, Super Admin only)',
  })
  async remove(@Param('id') id: string) {
    return this.reviewsService.remove(id);
  }
}
