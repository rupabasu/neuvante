import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves the logged-in user's order history with pagination
   */
  async findAll(userId: string, options: { page?: number; limit?: number }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;
    const skip = (page - 1) * limit;

    // Fetch order list count and records concurrently
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          orderItems: {
            include: {
              product: {
                select: {
                  id: true,
                  images: true,
                  slug: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.order.count({
        where: { userId },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      orders,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Get complete details of a specific order belonging to the user
   */
  async findOne(userId: string, orderId: string) {
    // Find the unique order record with relationships
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: {
          include: {
            product: {
              select: {
                id: true,
                images: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    // Check existence and verify user ownership of the order
    if (!order || order.userId !== userId) {
      throw new NotFoundException(`Order with ID "${orderId}" not found.`);
    }

    return order;
  }
}
