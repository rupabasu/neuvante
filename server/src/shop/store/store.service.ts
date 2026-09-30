import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CategoryStatus,
  CouponType,
  LotStatus,
  Prisma,
  ProductBadge,
  ProductStatus,
  ReviewStatus,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper: Deduct liquid stock from confirmed lots, prioritizing the ACTIVE lot first!
   */
  private async deductFifoStock(
    tx: Prisma.TransactionClient,
    productId: string,
    requiredMl: number,
    orderItemId: string,
  ) {
    if (requiredMl <= 0) return;

    // 1. Fetch master product to identify activeLotItemId & profitMargin
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true, activeLotItemId: true, profitMargin: true },
    });

    // 2. Fetch all eligible lots with remainingMl > 0
    const lotItems = await tx.productLotItem.findMany({
      where: {
        productId,
        remainingMl: { gt: 0 },
        status: { in: [LotStatus.ACTIVE, LotStatus.QUEUED] },
      },
      orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
    });

    // 3. Prioritize ACTIVE lot first
    const activeLot = lotItems.find(
      (item) => item.id === product?.activeLotItemId || item.status === LotStatus.ACTIVE,
    );
    const queuedLots = lotItems.filter((item) => item.id !== activeLot?.id);
    const prioritizedLots = activeLot ? [activeLot, ...queuedLots] : queuedLots;

    let mlStillNeeded = requiredMl;

    for (const item of prioritizedLots) {
      if (mlStillNeeded <= 0) break;
      const currentMl = Number(item.remainingMl);
      const takeMl = Math.min(currentMl, mlStillNeeded);
      const remainingAfter = currentMl - takeMl;
      const isExhausted = remainingAfter <= 0;

      await tx.productLotItem.update({
        where: { id: item.id },
        data: {
          remainingMl: remainingAfter,
          status: isExhausted ? LotStatus.CONSUMED : item.status,
        },
      });

      // Record deduction breakdown
      await tx.orderItemLotDeduction.create({
        data: {
          orderItemId,
          lotItemId: item.id,
          mlDeducted: takeMl,
          costPerMl: item.costPerMl,
          totalCost: Number(item.costPerMl) * takeMl,
        },
      });

      mlStillNeeded -= takeMl;

      // If active lot was exhausted, promote next lot to ACTIVE
      if (isExhausted && (item.status === LotStatus.ACTIVE || item.id === product?.activeLotItemId)) {
        const nextActive = await tx.productLotItem.findFirst({
          where: {
            productId,
            remainingMl: { gt: 0 },
            status: LotStatus.QUEUED,
            id: { not: item.id },
          },
          orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
        });

        if (nextActive) {
          await tx.productLotItem.update({
            where: { id: nextActive.id },
            data: { status: LotStatus.ACTIVE },
          });

          const newBuyingPrice = Number(nextActive.unitBuyingPrice) || 0;
          const currentProfitMargin = product?.profitMargin ? Number(product.profitMargin) : 0;
          const newSellingPrice = Math.round(newBuyingPrice * (1 + currentProfitMargin / 100));
          const newRegularPrice = newSellingPrice + 300;

          await tx.product.update({
            where: { id: productId },
            data: {
              activeLotItemId: nextActive.id,
              buyingPrice: newBuyingPrice,
              sellingPrice: newSellingPrice,
              regularPrice: newRegularPrice,
            },
          });

          // Sync decants to match the new active lot's cost per ML
          await this.syncProductDecantPrices(
            tx,
            productId,
            Number(nextActive.costPerMl),
          );
        } else {
          await tx.product.update({
            where: { id: productId },
            data: { activeLotItemId: null },
          });
        }
      }
    }

    // Update master product remainingMl and totalMlSold
    await tx.product.update({
      where: { id: productId },
      data: {
        remainingMl: { decrement: requiredMl },
        totalMlSold: { increment: requiredMl },
      },
    });
  }

  /**
   * Recalculate and synchronize all decant variants for a product when active lot changes
   */
  private async syncProductDecantPrices(
    tx: Prisma.TransactionClient,
    productId: string,
    costPerMl: number,
  ) {
    const variants = await tx.productVariant.findMany({
      where: { productId, type: 'DECANT' },
    });

    const decantConfigs = await tx.decantConfig.findMany({
      where: { isActive: true },
    });
    const configMap = new Map(decantConfigs.map((c) => [c.ml, c]));

    await Promise.all(
      variants.map((v) => {
        let bottlePrice = v.bottlePrice ? Number(v.bottlePrice) : 0;
        let profitMargin = v.profitMargin ? Number(v.profitMargin) : 0;

        const matchedConfig = configMap.get(v.ml);
        if (bottlePrice === 0 && matchedConfig) {
          bottlePrice = Number(matchedConfig.bottlePrice);
        }
        if (profitMargin === 0 && matchedConfig) {
          profitMargin = Number(matchedConfig.profitMargin);
        }

        const juiceCost = costPerMl * v.ml;
        const calculatedBuyingPrice = Math.ceil(juiceCost + bottlePrice);
        const calculatedSellingPrice = Math.ceil(
          juiceCost + (juiceCost * profitMargin) / 100 + bottlePrice,
        );
        const calculatedRegularPrice = Math.ceil(calculatedSellingPrice * 1.15);

        return tx.productVariant.update({
          where: { id: v.id },
          data: {
            buyingPrice: calculatedBuyingPrice,
            sellingPrice: calculatedSellingPrice,
            regularPrice: calculatedRegularPrice,
            bottlePrice,
            profitMargin,
          },
        });
      }),
    );
  }

  /**
   * Get all active FAQs sorted by displayOrder
   */
  async getFaqs() {
    return this.prisma.faq.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        displayOrder: 'asc',
      },
    });
  }

  /**
   * Get all active categories with their active subcategories for public store
   */
  async getCategories() {
    return this.prisma.category.findMany({
      where: {
        parentId: null,
        status: {
          in: [CategoryStatus.ACTIVE, CategoryStatus.POPULAR],
        },
      },
      include: {
        subcategories: {
          where: {
            status: {
              in: [CategoryStatus.ACTIVE, CategoryStatus.POPULAR],
            },
          },
          include: {
            _count: {
              select: {
                products: true,
                subClassProducts: true,
              },
            },
          },
          orderBy: {
            name: 'asc',
          },
        },
        _count: {
          select: {
            products: true,
            subClassProducts: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  /**
   * Get all active products with filters, sorting, and pagination for public shop store
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    categoryId?: string;
    categorySlug?: string;
    subCategoryId?: string;
    subcategorySlug?: string;
    maxPrice?: number;
    sortBy?: 'low-to-high' | 'high-to-low' | 'top-rated' | 'latest';
    badge?: ProductBadge;
    brandId?: string;
    brandSlug?: string;
    gender?: string;
    search?: string;
    isFeatured?: boolean;
  }) {
    // Setup pagination variables
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = Math.min(
      options.limit && options.limit > 0 ? options.limit : 10,
      100,
    );
    const skip = (page - 1) * limit;

    // Build where filter conditions
    const where: any = {
      status: {
        in: [ProductStatus.ACTIVE, ProductStatus.POPULAR],
      },
    };

    // Filter by isFeatured flag
    if (options.isFeatured !== undefined) {
      where.isFeatured = options.isFeatured;
    }

    // Filter by Category (ID or Slug)
    if (options.categoryId) {
      where.categoryId = options.categoryId;
    } else if (options.categorySlug) {
      where.category = { slug: options.categorySlug };
    }

    // Filter by Subcategory (ID or Slug)
    if (options.subCategoryId) {
      where.subCategoryId = options.subCategoryId;
    } else if (options.subcategorySlug) {
      where.subcategory = { slug: options.subcategorySlug };
    }

    // Filter by Brand (ID or Slug)
    if (options.brandId) {
      where.brandId = options.brandId;
    } else if (options.brandSlug) {
      where.brand = { slug: options.brandSlug };
    }

    // Filter by Gender
    if (options.gender && options.gender !== 'all') {
      where.gender = { equals: options.gender, mode: 'insensitive' };
    }

    // Filter by Search Query
    if (options.search) {
      where.OR = [
        { name: { contains: options.search, mode: 'insensitive' } },
        { description: { contains: options.search, mode: 'insensitive' } },
        { tags: { has: options.search } },
      ];
    }

    // Filter by Maximum Price
    if (options.maxPrice && options.maxPrice > 0) {
      where.sellingPrice = { lte: options.maxPrice };
    }

    // Filter by Badge
    if (options.badge) {
      where.badge = options.badge;
    }

    // Build sorting / order conditions
    let orderBy: any = { createdAt: 'desc' }; // Default is latest

    if (options.sortBy === 'low-to-high') {
      orderBy = { sellingPrice: 'asc' };
    } else if (options.sortBy === 'high-to-low') {
      orderBy = { sellingPrice: 'desc' };
    } else if (options.sortBy === 'latest') {
      orderBy = { createdAt: 'desc' };
    } else if (options.sortBy === 'top-rated') {
      orderBy = {
        reviews: {
          _avg: {
            rating: 'desc',
          },
        },
      };
    }

    // Fetch total count and filtered products concurrently
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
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
          brand: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
            },
          },
          variants: {
            orderBy: [{ type: 'asc' }, { ml: 'asc' }],
          },
        },
        orderBy,
      }),
      this.prisma.product.count({ where }),
    ]);

    // Aggregate approved-review ratings via a single groupBy instead of pulling every review row
    const productIds = products.map((product) => product.id);
    const ratingGroups = productIds.length
      ? await this.prisma.review.groupBy({
          by: ['productId'],
          where: { productId: { in: productIds }, status: ReviewStatus.APPROVED },
          _avg: { rating: true },
          _count: { rating: true },
        })
      : [];
    const ratingByProductId = new Map(
      ratingGroups.map((g) => [
        g.productId,
        { avg: g._avg.rating ?? 0, count: g._count.rating },
      ]),
    );

    // Map the products to return only requested storefront fields
    const mappedProducts = products.map((product) => {
      const ratingInfo = ratingByProductId.get(product.id);
      const reviewCount = ratingInfo?.count ?? 0;
      const rating = ratingInfo?.avg ? Number(ratingInfo.avg.toFixed(2)) : 0;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        discountRate: Number(product.discountRate || 0),
        regularPrice: Number(product.regularPrice),
        sellingPrice: Number(product.sellingPrice),
        stock: product.stock,
        remainingMl: Number(product.remainingMl || 0),
        images: product.images,
        badge: product.badge || 'NONE',
        category: product.category,
        subcategory: product.subcategory,
        brand: product.brand,
        variants: product.variants
          ? product.variants.map((v) => {
              const isDecant = v.type === 'DECANT';
              const isFull = v.type === 'FULL';
              const remMl = Number(product.remainingMl || 0);
              let computedVariantStock = 0;

              if (isDecant) {
                computedVariantStock =
                  v.ml > 0 && remMl > 0
                    ? Math.floor(remMl / v.ml)
                    : (v.stock ?? 0);
              } else if (isFull) {
                const bottleSize = v.ml > 0 ? v.ml : 100;
                const liquidFullBottles =
                  bottleSize > 0 && remMl > 0
                    ? Math.floor(remMl / bottleSize)
                    : 0;
                computedVariantStock =
                  v.stock && v.stock > 0
                    ? v.stock
                    : product.stock && product.stock > 0
                    ? product.stock
                    : liquidFullBottles;
              } else {
                computedVariantStock = v.stock ?? 0;
              }

              return {
                id: v.id,
                ml: v.ml,
                type: v.type,
                regularPrice: Number(v.regularPrice ?? v.sellingPrice),
                sellingPrice: Number(v.sellingPrice),
                price: Number(v.sellingPrice),
                stock: computedVariantStock,
              };
            })
          : [],
        rating,
        reviewCount,
        isFeatured: product.isFeatured,
        seasons: product.seasons,
        occasions: product.occasions,
        scentProfile: product.scentProfile,
        concentration: product.concentration,
        gender: product.gender,
      };
    });

    const totalPages = Math.ceil(total / limit);

    return {
      products: mappedProducts,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Get a single product details by ID or Slug for public shop store
   */
  async findOne(idOrSlug: string) {
    // Fetch product with category, subcategory, and approved reviews
    const product = await this.prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        status: {
          in: [ProductStatus.ACTIVE, ProductStatus.POPULAR],
        },
      },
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
        brand: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
          },
        },
        variants: {
          orderBy: [{ type: 'asc' }, { ml: 'asc' }],
        },
        reviews: {
          where: {
            status: ReviewStatus.APPROVED,
          },
          select: {
            id: true,
            reviewerName: true,
            rating: true,
            comment: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product "${idOrSlug}" not found`);
    }

    // Calculate average rating and total review count
    const reviews = product.reviews || [];
    const reviewCount = reviews.length;
    const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);
    const rating =
      reviewCount > 0 ? Number((ratingSum / reviewCount).toFixed(2)) : 0;

    // Return mapped product details with ONLY the needed public information
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      discountRate: Number(product.discountRate || 0),
      regularPrice: Number(product.regularPrice),
      sellingPrice: Number(product.sellingPrice),
      unit: product.unit,
      stock: product.stock,
      remainingMl: Number(product.remainingMl || 0),
      images: product.images,
      badge: product.badge || 'NONE',
      isFeatured: product.isFeatured,
      tags: product.tags,
      metaTitle: product.metaTitle,
      metaDescription: product.metaDescription,
      category: product.category,
      subcategory: product.subcategory,
      brand: product.brand,
      variants: product.variants
        ? product.variants.map((v) => {
            const isDecant = v.type === 'DECANT';
            const isFull = v.type === 'FULL';
            const remMl = Number(product.remainingMl || 0);
            let computedVariantStock = 0;

            if (isDecant) {
              computedVariantStock =
                v.ml > 0 && remMl > 0
                  ? Math.floor(remMl / v.ml)
                  : (v.stock ?? 0);
            } else if (isFull) {
              const bottleSize = v.ml > 0 ? v.ml : 100;
              const liquidFullBottles =
                bottleSize > 0 && remMl > 0
                  ? Math.floor(remMl / bottleSize)
                  : 0;
              computedVariantStock =
                v.stock && v.stock > 0
                  ? v.stock
                  : product.stock && product.stock > 0
                  ? product.stock
                  : liquidFullBottles;
            } else {
              computedVariantStock = v.stock ?? 0;
            }

            return {
              id: v.id,
              ml: v.ml,
              type: v.type,
              regularPrice: Number(v.regularPrice ?? v.sellingPrice),
              sellingPrice: Number(v.sellingPrice),
              price: Number(v.sellingPrice),
              stock: computedVariantStock,
            };
          })
        : [],
      seasons: product.seasons,
      occasions: product.occasions,
      scentProfile: product.scentProfile,
      concentration: product.concentration,
      gender: product.gender,
      rating,
      reviewCount,
      reviews,
    };
  }

  // -------------------- Cart Logic -------------------- //

  /**
   * Adds an item to the logged-in user's cart
   */
  async addToCart(
    userId: string,
    options: {
      productId: string;
      variantId?: string;
      variantLabel?: string;
      quantity?: number;
    },
  ) {
    const qty = options.quantity ?? 1;

    // 1. Verify existence and status of the product
    const product = await this.prisma.product.findUnique({
      where: { id: options.productId },
    });
    if (!product || product.status === ProductStatus.DRAFT) {
      throw new NotFoundException(
        `Product with ID ${options.productId} not found`,
      );
    }

    // Check if product is already in user's cart
    const existingItem = await this.prisma.cartItem.findFirst({
      where: {
        userId,
        productId: options.productId,
        variantId: options.variantId || null,
      },
    });

    if (existingItem) {
      // If exists, increment quantity
      return this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + qty },
        include: { product: true, variant: true },
      });
    }

    // If not exists, create new cart item
    return this.prisma.cartItem.create({
      data: {
        userId,
        productId: options.productId,
        variantId: options.variantId,
        variantLabel: options.variantLabel,
        quantity: qty,
      },
      include: { product: true, variant: true },
    });
  }

  /**
   * Retrieves the logged-in user's cart
   */
  async getCart(userId: string) {
    // Fetch all cart items with product details and reviews
    const cartItems = await this.prisma.cartItem.findMany({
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

    // 2. Map items and calculate product rating/reviews safely
    return cartItems.map((item) => {
      const product = item.product;
      const reviews = product.reviews || [];
      const reviewCount = reviews.length;
      const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);
      const rating =
        reviewCount > 0 ? Number((ratingSum / reviewCount).toFixed(2)) : 0;

      return {
        id: item.id,
        quantity: item.quantity,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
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
   * Updates the quantity of a specific cart item
   */
  async updateCartItem(userId: string, cartItemId: string, quantity: number) {
    // Verify existence and ownership of the cart item
    const cartItem = await this.prisma.cartItem.findUnique({
      where: { id: cartItemId },
    });
    if (!cartItem || cartItem.userId !== userId) {
      throw new NotFoundException(`Cart item with ID ${cartItemId} not found`);
    }

    // Update quantity
    return this.prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
      include: { product: true },
    });
  }

  /**
   * Removes a specific cart item
   */
  async removeCartItem(userId: string, cartItemId: string) {
    // Verify existence and ownership of the cart item
    const cartItem = await this.prisma.cartItem.findUnique({
      where: { id: cartItemId },
    });
    if (!cartItem || cartItem.userId !== userId) {
      throw new NotFoundException(`Cart item with ID ${cartItemId} not found`);
    }

    // Delete the item
    await this.prisma.cartItem.delete({
      where: { id: cartItemId },
    });

    return { message: 'Cart item successfully removed' };
  }

  /**
   * Clears all items from the user's cart
   */
  async clearCart(userId: string) {
    // Delete all cart items belonging to the user
    await this.prisma.cartItem.deleteMany({
      where: { userId },
    });

    return { message: 'Cart cleared successfully' };
  }

  // -------------------- Checkout Logic -------------------- //

  /**
   * Checkout items and create a new order
   */
  async checkout(userId: string | null, dto: any) {
    let orderItemsData: {
      productId: string;
      quantity: number;
      variantId?: string;
      variantLabel?: string;
    }[] = [];

    // Determine items list to purchase
    if (dto.items && dto.items.length > 0) {
      orderItemsData = dto.items;
    } else if (userId) {
      // If logged-in user and no items supplied, checkout their database cart
      const cartItems = await this.prisma.cartItem.findMany({
        where: { userId },
      });
      if (cartItems.length === 0) {
        throw new BadRequestException(
          'Your cart is empty. Please add items to checkout.',
        );
      }
      orderItemsData = cartItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        variantId: item.variantId || undefined,
        variantLabel: item.variantLabel || undefined,
      }));
    } else {
      throw new BadRequestException('No items provided in checkout payload.');
    }

    // Query products details concurrently
    const productIds = orderItemsData.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        category: true,
        subcategory: true,
        variants: true,
      },
    });

    const productsMap = new Map(products.map((p) => [p.id, p]));

    // Validate products, status and stock levels
    const validatedItems: {
      product: any;
      quantity: number;
      price: number;
      buyingPrice: number;
      variantId: string | null;
      variantLabel: string | null;
    }[] = [];
    for (const item of orderItemsData) {
      const product = productsMap.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          `Product with ID ${item.productId} not found`,
        );
      }
      if (product.status === ProductStatus.DRAFT) {
        throw new BadRequestException(
          `Product "${product.name}" is currently unavailable`,
        );
      }

      let price = Number(product.sellingPrice);
      let buyingPrice = product.buyingPrice ? Number(product.buyingPrice) : 0;
      const variantId = item.variantId || null;
      let variantLabel = item.variantLabel || null;

      if (variantId) {
        const variant = product.variants.find((v) => v.id === variantId);
        if (!variant) {
          throw new NotFoundException(
            `Variant with ID ${variantId} not found on product "${product.name}"`,
          );
        }
        if (variant.type === 'DECANT') {
          const availableDecants = Math.floor(Number(product.remainingMl || 0) / variant.ml);
          if (availableDecants < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for "${variant.ml}ml Decant" of "${product.name}". Only ${availableDecants} available.`,
            );
          }
        } else {
          const bottleSize = variant.ml > 0 ? variant.ml : 100;
          const liquidFullBottles =
            bottleSize > 0 && product.remainingMl
              ? Math.floor(Number(product.remainingMl) / bottleSize)
              : 0;
          const availableStock =
            variant.stock && variant.stock > 0
              ? variant.stock
              : product.stock && product.stock > 0
              ? product.stock
              : liquidFullBottles;

          if (availableStock < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for variant "${variant.ml}ml ${variant.type}" of "${product.name}". Only ${availableStock} left in stock.`,
            );
          }
        }
        price = Number(variant.sellingPrice);
        buyingPrice = (variant as any).buyingPrice ? Number((variant as any).buyingPrice) : 0;
        variantLabel = variantLabel || `${variant.ml}ml ${variant.type}`;
      } else {
        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for "${product.name}". Only ${product.stock} items left in stock.`,
          );
        }
      }

      validatedItems.push({
        product,
        quantity: item.quantity,
        price,
        buyingPrice,
        variantId,
        variantLabel,
      });
    }

    // Calculate subtotal
    let subtotal = 0;
    validatedItems.forEach((item) => {
      subtotal += item.price * item.quantity;
    });

    // Coupon / discount calculation
    let discountApplied = 0;
    let validatedCoupon: any = null;

    if (dto.couponCode) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: dto.couponCode },
      });

      if (!coupon || !coupon.isActive) {
        throw new BadRequestException('Invalid coupon code.');
      }

      const now = new Date();
      if (now < coupon.startsAt || now > coupon.expiresAt) {
        throw new BadRequestException('Coupon code has expired.');
      }

      if (
        coupon.usageLimitTotal &&
        coupon.usedCount >= coupon.usageLimitTotal
      ) {
        throw new BadRequestException('Coupon usage limit reached.');
      }

      if (subtotal < Number(coupon.minOrderAmount)) {
        throw new BadRequestException(
          `Minimum order amount for this coupon is $${coupon.minOrderAmount}.`,
        );
      }

      if (coupon.discountType === CouponType.PERCENTAGE) {
        discountApplied = (subtotal * Number(coupon.discountValue)) / 100;
        if (coupon.maxDiscountAmount) {
          discountApplied = Math.min(
            discountApplied,
            Number(coupon.maxDiscountAmount),
          );
        }
      } else if (coupon.discountType === CouponType.FLAT) {
        discountApplied = Number(coupon.discountValue);
      }

      discountApplied = Math.min(discountApplied, subtotal);
      validatedCoupon = coupon;
    }

    // Delivery fee setup (sensible defaults: 60 inside, 120 outside Dhaka, or body value)
    const deliveryCharge =
      dto.deliveryCharge !== undefined ? dto.deliveryCharge : 60;
    const amountPayable = subtotal - discountApplied + deliveryCharge;
    const amountPaid = 0.0; // COD defaults to unpaid
    const dueAmount = amountPayable - amountPaid;

    // Perform transactional database updates
    const order = await this.prisma.$transaction(async (tx) => {
      // Deduct product inventory stock levels (non-decants)
      for (const item of validatedItems) {
        const variant = item.variantId ? item.product.variants?.find((v: any) => v.id === item.variantId) : null;
        if (variant) {
          if (variant.type !== 'DECANT') {
            await tx.productVariant.update({
              where: { id: variant.id },
              data: {
                stock: {
                  decrement: item.quantity,
                },
              },
            });
            await tx.product.update({
              where: { id: item.product.id },
              data: {
                stock: {
                  decrement: item.quantity,
                },
              },
            });
          }
        } else {
          // Decrement global product stock
          await tx.product.update({
            where: { id: item.product.id },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }
      }

      // Generate a unique short order ID (e.g., ORD-586A731C)
      let generatedId = '';
      let isUnique = false;
      let attempts = 0;

      while (!isUnique && attempts < 10) {
        attempts++;
        const candidateId = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const existing = await tx.order.findUnique({
          where: { id: candidateId },
        });
        if (!existing) {
          generatedId = candidateId;
          isUnique = true;
        }
      }

      if (!generatedId) {
        generatedId = `ORD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      }

      // Create the main Order record
      const newOrder = await tx.order.create({
        data: {
          id: generatedId,
          userId: userId || null,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail || null,
          shippingAddress: dto.shippingAddress,
          couponCode: dto.couponCode || null,
          paymentType: dto.paymentType || 'COD',
          paymentMethod: dto.paymentMethod || 'CASH',
          mfsTxid: dto.mfsTxid || null,
          bkashNumber: dto.bkashNumber || null,
          trxId: dto.trxId || null,
          subtotal: subtotal,
          discountApplied: discountApplied,
          deliveryCharge: deliveryCharge,
          amountPayable: amountPayable,
          amountPaid: amountPaid,
          dueAmount: dueAmount,
        },
      });

      // Create OrderItem records and deduct liquid stock prioritizing ACTIVE lot first
      for (const item of validatedItems) {
        const variant = item.variantId ? item.product.variants?.find((v: any) => v.id === item.variantId) : null;
        let mlPerUnit = 100;
        if (variant) {
          mlPerUnit = Number(variant.ml);
        } else {
          const fullVariant = item.product.variants?.find((v: any) => v.type === 'FULL');
          if (fullVariant?.ml) {
            mlPerUnit = Number(fullVariant.ml);
          } else {
            const activeLot = await tx.productLotItem.findFirst({
              where: { productId: item.product.id, status: LotStatus.ACTIVE },
              select: { bottleSizeMl: true },
            });
            mlPerUnit = activeLot?.bottleSizeMl ? Number(activeLot.bottleSizeMl) : 100;
          }
        }
        const totalMlToDeduct = mlPerUnit * item.quantity;

        const createdItem = await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: item.product.id,
            productName: item.variantLabel
              ? `${item.product.name} (${item.variantLabel})`
              : item.product.name,
            categoryName: item.product.category.name,
            subCategoryName: item.product.subcategory?.name || null,
            variantId: item.variantId || null,
            variantLabel: item.variantLabel || null,
            quantity: item.quantity,
            price: item.price,
            buyingPrice: item.buyingPrice,
            mlDeducted: totalMlToDeduct,
          },
        });

        // Deduct liquid ML prioritizing ACTIVE lot first
        await this.deductFifoStock(tx, item.product.id, totalMlToDeduct, createdItem.id);
      }

      // If logged-in user, clear their database cart
      if (userId) {
        await tx.cartItem.deleteMany({
          where: { userId },
        });
      }

      // Increment coupon usage count if applied
      if (validatedCoupon) {
        await tx.coupon.update({
          where: { id: validatedCoupon.id },
          data: {
            usedCount: {
              increment: 1,
            },
          },
        });
      }

      return newOrder;
    });

    // Fetch and return complete created order details
    const orderDetails = await this.prisma.order.findUnique({
      where: { id: order.id },
      include: {
        orderItems: true,
      },
    });

    if (!orderDetails) return null;

    // Map Decimal fields to Number to avoid serialization issues with ClassSerializerInterceptor
    return {
      ...orderDetails,
      subtotal: Number(orderDetails.subtotal),
      discountApplied: Number(orderDetails.discountApplied),
      deliveryCharge: Number(orderDetails.deliveryCharge),
      amountPayable: Number(orderDetails.amountPayable),
      amountPaid: Number(orderDetails.amountPaid),
      dueAmount: Number(orderDetails.dueAmount),
      orderItems: orderDetails.orderItems.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    };
  }

  /**
   * Validate a coupon code against a subtotal amount for storefront checkout
   */
  async validateCoupon(code: string, subtotal: number) {
    // Find the coupon in the database (case-insensitive code match)
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid coupon code.');
    }

    const now = new Date();
    if (now < coupon.startsAt || now > coupon.expiresAt) {
      throw new BadRequestException('Coupon code has expired.');
    }

    if (coupon.usageLimitTotal && coupon.usedCount >= coupon.usageLimitTotal) {
      throw new BadRequestException('Coupon usage limit reached.');
    }

    if (subtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestException(
        `Minimum order amount for this coupon is ৳${Number(coupon.minOrderAmount).toFixed(2)}.`,
      );
    }

    let discount = 0;
    const discountValue = Number(coupon.discountValue);
    const maxDiscountAmount = coupon.maxDiscountAmount
      ? Number(coupon.maxDiscountAmount)
      : null;

    if (coupon.discountType === 'PERCENTAGE') {
      discount = (subtotal * discountValue) / 100;
      if (maxDiscountAmount) {
        discount = Math.min(discount, maxDiscountAmount);
      }
    } else if (coupon.discountType === 'FLAT') {
      discount = discountValue;
    }

    // Discount cannot exceed the subtotal itself
    discount = Math.min(discount, subtotal);

    return {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue,
      discountAmount: discount,
      minOrderAmount: Number(coupon.minOrderAmount),
    };
  }

  /**
   * Create a review for a specific product
   */
  async createReview(
    productId: string,
    userId: string | null,
    dto: {
      reviewerName: string;
      reviewerEmail?: string;
      rating: number;
      comment?: string;
    },
  ) {
    // 1. Verify that the product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID "${productId}" not found`);
    }

    // 2. Create the review
    const review = await this.prisma.review.create({
      data: {
        productId,
        userId: userId || null,
        reviewerName: dto.reviewerName,
        reviewerEmail: dto.reviewerEmail || null,
        rating: Math.round(dto.rating),
        comment: dto.comment || null,
        status: ReviewStatus.PENDING, // By default, reviews are pending admin approval
      },
    });

    return review;
  }

  /**
   * Get all reviews for a specific product
   */
  async findProductReviews(productId: string) {
    // Verify that the product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID "${productId}" not found`);
    }

    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
        status: ReviewStatus.APPROVED,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return reviews;
  }

  /**
   * Get all approved reviews across all products for the storefront
   */
  async findAllReviews(limit: number = 10) {
    return this.prisma.review.findMany({
      where: {
        status: ReviewStatus.APPROVED,
      },
      include: {
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });
  }

  /**
   * Get all active brands for the storefront (Public API)
   */
  async getBrands() {
    return this.prisma.brand.findMany({
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  /**
   * Get public details of an order by ID (Public API)
   */
  async findOrderPublic(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: {
          include: {
            product: {
              select: {
                images: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }

    // Map Decimal fields to Number to avoid serialization issues
    return {
      ...order,
      subtotal: Number(order.subtotal),
      discountApplied: Number(order.discountApplied),
      deliveryCharge: Number(order.deliveryCharge),
      amountPayable: Number(order.amountPayable),
      amountPaid: Number(order.amountPaid),
      dueAmount: Number(order.dueAmount),
      orderItems: order.orderItems.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    };
  }
}
