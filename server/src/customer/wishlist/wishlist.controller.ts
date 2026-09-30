import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { WishlistService } from './wishlist.service';
import { AddToWishlistDto } from './dto/add-to-wishlist.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Customer Wishlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customer/wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  // -------------------- Add to Wishlist -------------------- //
  @Post()
  @ApiOperation({
    summary: 'Add a product to the wishlist (Logged-in users only)',
  })
  async add(@Req() req: any, @Body() dto: AddToWishlistDto) {
    return this.wishlistService.add(req.user.userId, dto.productId);
  }

  // -------------------- Get Wishlist -------------------- //
  @Get()
  @ApiOperation({
    summary: 'Get all items in the user\'s wishlist (Logged-in users only)',
  })
  async findAll(@Req() req: any) {
    return this.wishlistService.findAll(req.user.userId);
  }

  // -------------------- Remove from Wishlist -------------------- //
  @Delete(':productId')
  @ApiOperation({
    summary: 'Remove a product from the wishlist by Product ID (Logged-in users only)',
  })
  async remove(@Req() req: any, @Param('productId') productId: string) {
    return this.wishlistService.remove(req.user.userId, productId);
  }
}
