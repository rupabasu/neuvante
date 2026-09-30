import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProductStatus } from '@prisma/client';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Adds a product to the user's wishlist
   */
  async add(userId: string, productId: string) {
    // Verify product exists and is not draft
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.status === ProductStatus.DRAFT) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    // Check if the product is already in the user's wishlist
    const existing = await this.prisma.wishlist.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });
    if (existing) {
      throw new ConflictException('Product is already in your wishlist.');
    }

    // Create a new wishlist item
    return this.prisma.wishlist.create({
      data: {
        userId,
        productId,
      },
      include: {
        product: true,
      },
    });
  }

  /**
   * Get all items in the user's wishlist
   */
  async findAll(userId: string) {
    // Retrieve wishlist items with categories and reviews
    const wishlistItems = await this.prisma.wishlist.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            subcategory: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            reviews: {
              select: {
                rating: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Map the wishlist items to return mapped product information safely
    return wishlistItems.map((item) => {
      const product = item.product;
      const reviews = product.reviews || [];
      const reviewCount = reviews.length;
      const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);
      const rating =
        reviewCount > 0 ? Number((ratingSum / reviewCount).toFixed(2)) : 0;

      return {
        id: item.id,
        createdAt: item.createdAt,
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          discountRate: Number(product.discountRate || 0),
          regularPrice: Number(product.regularPrice),
          sellingPrice: Number(product.sellingPrice),
          stock: product.stock,
          images: product.images,
          badge: product.badge || 'NONE',
          category: product.category,
          subcategory: product.subcategory,
          rating,
          reviewCount,
        },
      };
    });
  }

  /**
   * Remove a product from the user's wishlist by product ID
   */
  async remove(userId: string, productId: string) {
    // Find the wishlist item first
    const wishlistItem = await this.prisma.wishlist.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (!wishlistItem) {
      throw new NotFoundException('Product not found in your wishlist.');
    }

    // Delete the wishlist item
    await this.prisma.wishlist.delete({
      where: {
        id: wishlistItem.id,
      },
    });

    return { message: 'Product successfully removed from wishlist' };
  }
}
