import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ReviewStatus } from '@prisma/client';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Fetch all reviews with pagination, search, and filters (Admin only)
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: ReviewStatus;
    productId?: string;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Filter by Approval Status
    if (options.status) {
      where.status = options.status;
    }

    // Filter by Product ID
    if (options.productId) {
      where.productId = options.productId;
    }

    // Search query for reviewerName, comment, or product name
    if (options.search) {
      where.OR = [
        { reviewerName: { contains: options.search, mode: 'insensitive' } },
        { comment: { contains: options.search, mode: 'insensitive' } },
        { product: { name: { contains: options.search, mode: 'insensitive' } } },
      ];
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      reviews,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Fetch details of a single review
   */
  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID "${id}" not found`);
    }

    return review;
  }

  /**
   * Update a review's rating, comment, or approval status
   */
  async update(id: string, dto: UpdateReviewDto) {
    // 1. Verify existence of the review
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Review with ID "${id}" not found`);
    }

    // 2. Perform update
    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        reviewerName: dto.reviewerName,
        reviewerEmail: dto.reviewerEmail,
        rating: dto.rating !== undefined ? Math.round(dto.rating) : undefined,
        comment: dto.comment,
        status: dto.status,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Delete a review
   */
  async remove(id: string) {
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Review with ID "${id}" not found`);
    }

    await this.prisma.review.delete({
      where: { id },
    });

    return { message: 'Review successfully deleted' };
  }
}
