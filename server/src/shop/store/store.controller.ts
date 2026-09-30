import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ProductBadge } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt.guard';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { StoreService } from './store.service';

@ApiTags('Public Store')
@Controller('store')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  // -------------------- Get Store FAQs -------------------- //
  @Get('faqs')
  @ApiOperation({
    summary: 'Get all active FAQs (Public API)',
  })
  async getFaqs() {
    return this.storeService.getFaqs();
  }

  // -------------------- Get All Categories -------------------- //
  @Get('categories')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300_000) // rarely changes; 5 minute cache
  @ApiOperation({
    summary: 'Get all active categories with nested subcategories (Public API)',
  })
  async getCategories() {
    return this.storeService.getCategories();
  }

  // -------------------- Store Reviews -------------------- //
  @Get('reviews')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(30_000)
  @ApiOperation({
    summary: 'Get all approved reviews (Public API)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of reviews to retrieve (default: 10)',
  })
  async getReviews(@Query('limit') limit?: string) {
    return this.storeService.findAllReviews(limit ? parseInt(limit, 10) : 10);
  }

  // -------------------- Get All Products -------------------- //
  @Get('products')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(30_000)
  @ApiOperation({
    summary:
      'Get all active products with pagination, sorting, and filters (Public API)',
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
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category ID',
  })
  @ApiQuery({
    name: 'categorySlug',
    required: false,
    type: String,
    description: 'Filter by category slug',
  })
  @ApiQuery({
    name: 'subCategoryId',
    required: false,
    type: String,
    description: 'Filter by subcategory ID',
  })
  @ApiQuery({
    name: 'subcategorySlug',
    required: false,
    type: String,
    description: 'Filter by subcategory slug',
  })
  @ApiQuery({
    name: 'maxPrice',
    required: false,
    type: Number,
    description: 'Filter by maximum price',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    enum: ['low-to-high', 'high-to-low', 'top-rated', 'latest'],
    description: 'Sort products by criteria',
  })
  @ApiQuery({
    name: 'badge',
    required: false,
    enum: ProductBadge,
    description: 'Filter products by badge',
  })
  @ApiQuery({
    name: 'brandId',
    required: false,
    type: String,
    description: 'Filter by brand ID',
  })
  @ApiQuery({
    name: 'brandSlug',
    required: false,
    type: String,
    description: 'Filter by brand slug',
  })
  @ApiQuery({
    name: 'gender',
    required: false,
    type: String,
    description: 'Filter by gender',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search query',
  })
  @ApiQuery({
    name: 'isFeatured',
    required: false,
    type: Boolean,
    description: 'Filter by featured status (true = POPULAR status + isFeatured flag)',
  })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('categoryId') categoryId?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('subCategoryId') subCategoryId?: string,
    @Query('subcategorySlug') subcategorySlug?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('sortBy')
    sortBy?: 'low-to-high' | 'high-to-low' | 'top-rated' | 'latest',
    @Query('badge') badge?: ProductBadge,
    @Query('brandId') brandId?: string,
    @Query('brandSlug') brandSlug?: string,
    @Query('gender') gender?: string,
    @Query('search') search?: string,
    @Query('isFeatured') isFeatured?: string,
  ) {
    return this.storeService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      categoryId,
      categorySlug,
      subCategoryId,
      subcategorySlug,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      sortBy,
      badge,
      brandId,
      brandSlug,
      gender,
      search,
      isFeatured: isFeatured !== undefined ? isFeatured === 'true' : undefined,
    });
  }

  // -------------------- Validate Coupon -------------------- //
  @Get('coupons/validate')
  @ApiOperation({
    summary: 'Validate a coupon code against a subtotal (Public API)',
  })
  @ApiQuery({ name: 'code', type: String, required: true })
  @ApiQuery({ name: 'subtotal', type: Number, required: true })
  async validateCoupon(
    @Query('code') code: string,
    @Query('subtotal') subtotal: string,
  ) {
    return this.storeService.validateCoupon(code, parseFloat(subtotal) || 0);
  }

  // -------------------- Add Item to Cart -------------------- //
  @Post('cart')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Add an item to the logged-in user's cart (Logged-in users only)",
  })
  async addToCart(@Req() req: any, @Body() addToCartDto: AddToCartDto) {
    return this.storeService.addToCart(req.user.userId, addToCartDto);
  }

  // -------------------- Get User Cart -------------------- //
  @Get('cart')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get the logged-in user's cart items (Logged-in users only)",
  })
  async getCart(@Req() req: any) {
    return this.storeService.getCart(req.user.userId);
  }

  // -------------------- Update Cart Item -------------------- //
  @Put('cart/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update cart item quantity (Logged-in users only)',
  })
  async updateCartItem(
    @Req() req: any,
    @Param('id') cartItemId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ) {
    return this.storeService.updateCartItem(
      req.user.userId,
      cartItemId,
      updateCartItemDto.quantity,
    );
  }

  // -------------------- Clear Cart -------------------- //
  @Delete('cart/clear')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Clear all items from the cart (Logged-in users only)',
  })
  async clearCart(@Req() req: any) {
    return this.storeService.clearCart(req.user.userId);
  }

  @Delete('cart/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Remove a specific item from the cart (Logged-in users only)',
  })
  async removeCartItem(@Req() req: any, @Param('id') cartItemId: string) {
    return this.storeService.removeCartItem(req.user.userId, cartItemId);
  }

  // -------------------- Checkout Endpoints -------------------- //

  @Post('checkout')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Checkout items and place an order (Available for guests & logged-in users)',
  })
  async checkout(@Req() req: any, @Body() createOrderDto: CreateOrderDto) {
    const userId = req.user ? req.user.userId : null;
    return this.storeService.checkout(userId, createOrderDto);
  }

  // -------------------- Reviews Endpoints -------------------- //

  @Post('products/:productId/reviews')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Create a review for a product (Available for guest and logged-in users)',
  })
  async createReview(
    @Param('productId') productId: string,
    @Req() req: any,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    const userId = req.user ? req.user.userId : null;
    return this.storeService.createReview(productId, userId, createReviewDto);
  }

  @Get('products/:productId/reviews')
  @ApiOperation({
    summary: 'Get all approved reviews for a specific product (Public API)',
  })
  async findProductReviews(@Param('productId') productId: string) {
    return this.storeService.findProductReviews(productId);
  }

  @Get('brands')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300_000) // rarely changes; 5 minute cache
  @ApiOperation({
    summary: 'Get all active brands (Public API)',
  })
  async getBrands() {
    return this.storeService.getBrands();
  }

  @Get('orders/:id')
  @ApiOperation({
    summary: 'Get details of a specific order for tracking (Public API)',
  })
  async findOrderPublic(@Param('id') id: string) {
    return this.storeService.findOrderPublic(id);
  }

  // -------------------- Get Product Details -------------------- //
  // NOTE: this catch-all single-segment route must stay LAST in the class —
  // NestJS/Express registers routes in declaration order, and any literal
  // route (e.g. 'brands', 'cart') declared after it would otherwise be
  // shadowed and treated as a product id/slug lookup instead.
  @Get(':idOrSlug')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(30_000)
  @ApiOperation({
    summary: 'Get details of a single product by ID or Slug (Public API)',
  })
  async findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.storeService.findOne(idOrSlug);
  }
}
