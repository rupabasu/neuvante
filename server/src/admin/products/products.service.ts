import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProductStatus, ProductBadge, ReviewStatus } from '@prisma/client';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Adds a new product to the database
   */
  async create(createProductDto: CreateProductDto) {
    const cleanData = JSON.parse(JSON.stringify(createProductDto));
    const { categoryId, subCategoryId, brandId, name, slug, variants, ...rest } = cleanData;

    const finalSlug = slug
      ? this.slugify(slug)
      : `${this.slugify(name)}-${Math.random().toString(36).substring(2, 6)}`;

    const regularPrice =
      rest.regularPrice && Number(rest.regularPrice) > 0
        ? rest.regularPrice
        : Number(rest.sellingPrice) + 300;

    const profitMargin =
      rest.profitMargin !== undefined && Number(rest.profitMargin) >= 0
        ? rest.profitMargin
        : rest.buyingPrice && Number(rest.buyingPrice) > 0 && rest.sellingPrice
          ? Math.round(((Number(rest.sellingPrice) - Number(rest.buyingPrice)) / Number(rest.buyingPrice)) * 10000) / 100
          : 0;

    const processedVariants =
      variants && variants.length > 0
        ? variants.map((v: any) => {
            const decantStock =
              v.type === 'DECANT' && v.ml > 0 && rest.remainingMl
                ? Math.floor(Number(rest.remainingMl) / v.ml)
                : v.stock;
            return {
              ...v,
              stock: v.stock !== undefined && v.stock > 0 ? v.stock : (decantStock ?? 0),
              regularPrice:
                v.regularPrice && Number(v.regularPrice) > 0
                  ? v.regularPrice
                  : v.sellingPrice,
            };
          })
        : undefined;

    const created = await this.prisma.product.create({
      data: {
        ...rest,
        regularPrice,
        profitMargin,
        name,
        slug: finalSlug,
        category: { connect: { id: categoryId } },
        ...(subCategoryId && {
          subcategory: { connect: { id: subCategoryId } },
        }),
        ...(brandId && {
          brand: { connect: { id: brandId } },
        }),
        ...(processedVariants && {
          variants: { create: processedVariants },
        }),
      },
      include: {
        category: true,
        subcategory: true,
      },
    });
    await this.cacheManager.clear();
    return created;
  }

  /**
   * Get all products with pagination, search, filters, and complete details for Admin/Staff overview.
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    subCategoryId?: string;
    status?: ProductStatus;
    badge?: ProductBadge;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = Math.min(
      options.limit && options.limit > 0 ? options.limit : 10,
      100,
    );
    const skip = (page - 1) * limit;

    const andConditions: any[] = [];

    // Search filter (by name, description, or tags)
    if (options.search) {
      andConditions.push({
        OR: [
          { name: { contains: options.search, mode: 'insensitive' } },
          { description: { contains: options.search, mode: 'insensitive' } },
          { tags: { has: options.search } },
        ],
      });
    }

    // Category filter
    if (options.categoryId) {
      andConditions.push({ categoryId: options.categoryId });
    }

    // Subcategory filter
    if (options.subCategoryId) {
      andConditions.push({ subCategoryId: options.subCategoryId });
    }

    // Status filter
    if (options.status) {
      if (options.status === ('STOCK_OUT' as any)) {
        andConditions.push({
          OR: [
            { status: 'STOCK_OUT' },
            { stock: { lte: 0 }, remainingMl: { lte: 0 } },
          ],
        });
      } else {
        andConditions.push({ status: options.status });
      }
    }

    // Badge filter (e.g. BEST_SELLING, NEW_ARRIVAL)
    if (options.badge) {
      andConditions.push({ badge: options.badge });
    }

    const where: any = andConditions.length > 0 ? { AND: andConditions } : {};

    // Fetch counts for the 6 top metric cards and paginated products concurrently
    const [
      activeCount,
      draftCount,
      bestSellingCount,
      newArrivalCount,
      popularCount,
      stockOutCount,
      products,
      total,
    ] = await Promise.all([
      this.prisma.product.count({ where: { status: 'ACTIVE' } }),
      this.prisma.product.count({ where: { status: 'DRAFT' } }),
      this.prisma.product.count({ where: { badge: 'BEST_SELLING' } }),
      this.prisma.product.count({ where: { badge: 'NEW_ARRIVAL' } }),
      this.prisma.product.count({ where: { status: 'POPULAR' } }),
      this.prisma.product.count({
        where: {
          OR: [
            { status: 'STOCK_OUT' },
            { stock: { lte: 0 }, remainingMl: { lte: 0 } },
          ],
        },
      }),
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
          lotItems: {
            orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const statusCounts = {
      ACTIVE: activeCount,
      DRAFT: draftCount,
      BEST_SELLING: bestSellingCount,
      NEW_ARRIVAL: newArrivalCount,
      POPULAR: popularCount,
      STOCK_OUT: stockOutCount,
    };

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

    const mappedProducts = products.map((product) => {
      const ratingInfo = ratingByProductId.get(product.id);
      const reviewCount = ratingInfo?.count ?? 0;
      const rating = ratingInfo?.avg ? Number(ratingInfo.avg.toFixed(2)) : 0;

      const lotItems = (product as any).lotItems || [];
      const activeOrQueued = lotItems.filter(
        (l: any) =>
          (l.status === 'ACTIVE' || l.status === 'QUEUED') &&
          Number(l.remainingMl) > 0,
      );

      let remainingMl = product.remainingMl ? Number(product.remainingMl) : 0;
      let stock = product.stock ?? 0;
      let buyingPrice = product.buyingPrice ? Number(product.buyingPrice) : 0;
      let activeLotNumber: string | null = null;
      let activeLotItemId: string | null = product.activeLotItemId || null;

      if (lotItems.length > 0) {
        const activeLot =
          lotItems.find(
            (l: any) => l.status === 'ACTIVE' && Number(l.remainingMl) > 0,
          ) ||
          activeOrQueued[0] ||
          null;

        if (activeOrQueued.length > 0) {
          remainingMl = activeOrQueued.reduce(
            (sum: number, l: any) => sum + Number(l.remainingMl),
            0,
          );
          const fullBottleSize =
            product.fullBottleMl ||
            product.variants?.find((v: any) => v.type === 'FULL')?.ml ||
            activeLot?.bottleSizeMl ||
            100;
          stock = activeOrQueued.reduce(
            (sum: number, l: any) =>
              sum +
              Math.floor(
                Number(l.remainingMl) / (l.bottleSizeMl || fullBottleSize),
              ),
            0,
          );
        } else {
          remainingMl = 0;
          stock = 0;
        }

        if (activeLot) {
          buyingPrice = Number(activeLot.unitBuyingPrice);
          activeLotNumber = activeLot.lotNumber;
          activeLotItemId = activeLot.id;
        }
      }

      // Omit raw lotItems array from payload
      const { lotItems: __, ...rest } = product as any;

      return {
        ...rest,
        regularPrice: Number(product.regularPrice),
        sellingPrice: Number(product.sellingPrice),
        buyingPrice,
        profitMargin: product.profitMargin ? Number(product.profitMargin) : 0,
        discountRate: Number(product.discountRate || 0),
        remainingMl,
        stock,
        activeLotItemId,
        activeLotNumber,
        totalLotsCount: lotItems.length,
        totalMlPurchased: product.totalMlPurchased ? Number(product.totalMlPurchased) : 0,
        totalMlSold: product.totalMlSold ? Number(product.totalMlSold) : 0,
        rating,
        reviewCount,
        variants: product.variants?.map((v) => ({
          ...v,
          regularPrice: Number(v.regularPrice),
          sellingPrice: Number(v.sellingPrice),
          buyingPrice: v.buyingPrice ? Number(v.buyingPrice) : 0,
          bottlePrice: v.bottlePrice ? Number(v.bottlePrice) : 0,
          profitMargin: v.profitMargin ? Number(v.profitMargin) : 0,
          stock:
            v.type === 'DECANT' && v.ml > 0 && remainingMl
              ? Math.floor(remainingMl / v.ml)
              : (v.stock ?? 0),
        })),
      };
    });

    const totalPages = Math.ceil(total / limit);

    return {
      products: mappedProducts,
      statusCounts,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Get a single product details for Admin/Staff overview.
   */
  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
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
          orderBy: [{ type: 'asc' }, { ml: 'asc' }]
        },
        lotItems: {
          orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const ratingAggregate = await this.prisma.review.aggregate({
      where: { productId: id, status: ReviewStatus.APPROVED },
      _avg: { rating: true },
      _count: { rating: true },
    });
    const reviewCount = ratingAggregate._count.rating;
    const rating = ratingAggregate._avg.rating
      ? Number(ratingAggregate._avg.rating.toFixed(2))
      : 0;

    const lotItems = (product as any).lotItems || [];
    const activeOrQueued = lotItems.filter(
      (l: any) =>
        (l.status === 'ACTIVE' || l.status === 'QUEUED') &&
        Number(l.remainingMl) > 0,
    );

    let remainingMl = product.remainingMl ? Number(product.remainingMl) : 0;
    let stock = product.stock ?? 0;
    let buyingPrice = product.buyingPrice ? Number(product.buyingPrice) : 0;
    let activeLotNumber: string | null = null;
    let activeLotItemId: string | null = product.activeLotItemId || null;

    if (lotItems.length > 0) {
      const activeLot =
        lotItems.find(
          (l: any) => l.status === 'ACTIVE' && Number(l.remainingMl) > 0,
        ) ||
        activeOrQueued[0] ||
        null;

      if (activeOrQueued.length > 0) {
        remainingMl = activeOrQueued.reduce(
          (sum: number, l: any) => sum + Number(l.remainingMl),
          0,
        );
        const fullBottleSize =
          product.fullBottleMl ||
          product.variants?.find((v: any) => v.type === 'FULL')?.ml ||
          activeLot?.bottleSizeMl ||
          100;
        stock = activeOrQueued.reduce(
          (sum: number, l: any) =>
            sum +
            Math.floor(
              Number(l.remainingMl) / (l.bottleSizeMl || fullBottleSize),
            ),
          0,
        );
      } else {
        remainingMl = 0;
        stock = 0;
      }

      if (activeLot) {
        buyingPrice = Number(activeLot.unitBuyingPrice);
        activeLotNumber = activeLot.lotNumber;
        activeLotItemId = activeLot.id;
      }
    }

    // Omit raw lotItems array from payload
    const { lotItems: __, ...rest } = product as any;

    return {
      ...rest,
      regularPrice: Number(product.regularPrice),
      sellingPrice: Number(product.sellingPrice),
      buyingPrice,
      profitMargin: product.profitMargin ? Number(product.profitMargin) : 0,
      discountRate: Number(product.discountRate || 0),
      remainingMl,
      stock,
      activeLotItemId,
      activeLotNumber,
      totalLotsCount: lotItems.length,
      totalMlPurchased: product.totalMlPurchased ? Number(product.totalMlPurchased) : 0,
      totalMlSold: product.totalMlSold ? Number(product.totalMlSold) : 0,
      rating,
      reviewCount,
      variants: product.variants?.map((v) => ({
        ...v,
        regularPrice: Number(v.regularPrice),
        sellingPrice: Number(v.sellingPrice),
        buyingPrice: v.buyingPrice ? Number(v.buyingPrice) : 0,
        bottlePrice: v.bottlePrice ? Number(v.bottlePrice) : 0,
        profitMargin: v.profitMargin ? Number(v.profitMargin) : 0,
        stock:
          v.type === 'DECANT' && v.ml > 0 && remainingMl
            ? Math.floor(remainingMl / v.ml)
            : (v.stock ?? 0),
      })),
    };
  }

  /**
   * Updates an existing product details
   */
  async update(id: string, updateProductDto: UpdateProductDto) {
    // 1. Verify existence of the product with minimal fields
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        sellingPrice: true,
        remainingMl: true,
      },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const cleanData = JSON.parse(JSON.stringify(updateProductDto));
    const { categoryId, subCategoryId, brandId, name, slug, variants, ...rest } = cleanData;

    // 2. Generate slug if name is updated and no custom slug is specified,
    // or if a new custom slug is specified, clean it.
    let finalSlug = product.slug;
    if (name && !slug) {
      finalSlug = `${this.slugify(name)}-${Math.random().toString(36).substring(2, 6)}`;
    } else if (slug) {
      finalSlug = this.slugify(slug);
    }

    const processedRegularPrice =
      rest.regularPrice !== undefined
        ? Number(rest.regularPrice) > 0
          ? rest.regularPrice
          : rest.sellingPrice
            ? Number(rest.sellingPrice) + 300
            : product.sellingPrice
        : undefined;

    const processedProfitMargin =
      rest.profitMargin !== undefined && Number(rest.profitMargin) >= 0
        ? rest.profitMargin
        : rest.buyingPrice && Number(rest.buyingPrice) > 0 && (rest.sellingPrice || product.sellingPrice)
          ? Math.round(((Number(rest.sellingPrice ?? product.sellingPrice) - Number(rest.buyingPrice)) / Number(rest.buyingPrice)) * 10000) / 100
          : undefined;

    const effectiveRemainingMl =
      rest.remainingMl !== undefined ? rest.remainingMl : product.remainingMl;
    const processedVariants =
      variants !== undefined
        ? variants.map((v: any) => {
            const decantStock =
              v.type === 'DECANT' && v.ml > 0 && effectiveRemainingMl
                ? Math.floor(Number(effectiveRemainingMl) / v.ml)
                : v.stock;
            return {
              ...v,
              stock: v.stock !== undefined && v.stock > 0 ? v.stock : (decantStock ?? 0),
              regularPrice:
                v.regularPrice && Number(v.regularPrice) > 0
                  ? v.regularPrice
                  : v.sellingPrice,
            };
          })
        : undefined;

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...rest,
        ...(processedRegularPrice !== undefined && {
          regularPrice: processedRegularPrice,
        }),
        ...(processedProfitMargin !== undefined && {
          profitMargin: processedProfitMargin,
        }),
        ...(name && { name }),
        slug: finalSlug,
        ...(categoryId && { category: { connect: { id: categoryId } } }),
        ...(subCategoryId !== undefined && {
          subcategory: subCategoryId
            ? { connect: { id: subCategoryId } }
            : { disconnect: true },
        }),
        ...(brandId !== undefined && {
          brand: brandId
            ? { connect: { id: brandId } }
            : { disconnect: true },
        }),
        ...(processedVariants !== undefined && {
          variants: {
            deleteMany: {},
            createMany: {
              data: processedVariants,
            },
          },
        }),
      },
    });

    try {
      await this.cacheManager.clear();
    } catch {
      // Non-blocking cache clear failure fallback
    }

    return updated;
  }

  /**
   * Removes a product from the database
   */
  async remove(id: string) {
    await this.findOne(id);

    const removed = await this.prisma.$transaction(async (tx) => {
      // Find all lots of this product
      const lots = await tx.productLotItem.findMany({
        where: { productId: id },
        select: { id: true },
      });
      const lotIds = lots.map((l) => l.id);

      if (lotIds.length > 0) {
        // Remove deductions
        await tx.orderItemLotDeduction.deleteMany({
          where: { lotItemId: { in: lotIds } },
        });
        // Remove lots
        await tx.productLotItem.deleteMany({
          where: { productId: id },
        });
      }

      // Unlink any order items to preserve order history
      await tx.orderItem.updateMany({
        where: { productId: id },
        data: { productId: null },
      });

      return tx.product.delete({
        where: { id },
      });
    });

    await this.cacheManager.clear();
    return removed;
  }

  /**
   * Generates a URL-friendly slug
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
