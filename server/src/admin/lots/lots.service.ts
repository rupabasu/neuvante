import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LotStatus, Prisma } from '@prisma/client';
import { resolveUniqueLotNumber } from '../../common/utils/lot-number.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateLotDto } from './dto/create-lot.dto';
import { MergeLotDto } from './dto/merge-lot.dto';
import { RepriceLotDto } from './dto/reprice-lot.dto';

@Injectable()
export class LotsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper: Map Prisma Decimal fields to numbers on a lot item
   */
  private mapLotItem(item: any) {
    if (!item) return item;
    const bottleSizeMl = item.bottleSizeMl || 100;
    const remainingMl = item.remainingMl ? Number(item.remainingMl) : 0;
    const bottlesLeft = bottleSizeMl > 0 ? Math.floor(remainingMl / bottleSizeMl) : 0;

    return {
      ...item,
      bottleSizeMl,
      initialQuantity: item.initialQuantity || 0,
      remainingQuantity: item.remainingQuantity || 0,
      bottlesLeft,
      initialTotalMl: item.initialTotalMl ? Number(item.initialTotalMl) : 0,
      remainingMl,
      unitBuyingPrice: item.unitBuyingPrice ? Number(item.unitBuyingPrice) : 0,
      totalCost: item.totalCost ? Number(item.totalCost) : 0,
      costPerMl: item.costPerMl ? Number(item.costPerMl) : 0,
      expense: item.expense
        ? {
            ...item.expense,
            totalAmount: item.expense.totalAmount
              ? Number(item.expense.totalAmount)
              : 0,
            logisticsCost: item.expense.logisticsCost
              ? Number(item.expense.logisticsCost)
              : 0,
          }
        : null,
    };
  }

  /**
   * Recalculate decant variant prices for a product based on juice cost per ML
   */
  async syncProductDecantPrices(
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
        const existingSellingPrice = v.sellingPrice ? Number(v.sellingPrice) : 0;

        // If decant already exists, ONLY update buying price! Do NOT touch selling price, regular price, or profit margin.
        if (existingSellingPrice > 0) {
          return tx.productVariant.update({
            where: { id: v.id },
            data: {
              buyingPrice: calculatedBuyingPrice,
              bottlePrice,
            },
          });
        }

        // Only if decant is uninitialized (selling price is 0) do we initialize it
        const sellingPrice = Math.ceil(
          juiceCost + (juiceCost * profitMargin) / 100 + bottlePrice,
        );
        const regularPrice = Math.ceil(sellingPrice * 1.15);

        return tx.productVariant.update({
          where: { id: v.id },
          data: {
            buyingPrice: calculatedBuyingPrice,
            sellingPrice,
            regularPrice,
            bottlePrice,
            profitMargin,
          },
        });
      }),
    );
  }

  /**
   * Inventory summary list: Product-centric view for the Inventory Batches page
   */
  async getInventorySummary(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 50;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (options.search) {
      const term = options.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { brand: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    // Fetch all products matching search to compute global KPI cards and sort prioritised
    const allProducts = await this.prisma.product.findMany({
      where,
      include: {
        brand: true,
        variants: {
          where: { type: 'FULL' },
        },
        lotItems: {
          orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    let totalBottlesAvailable = 0;
    let totalLiquidMl = 0;
    let totalValuation = 0;

    for (const p of allProducts) {
      for (const item of p.lotItems) {
        if (
          (item.status === LotStatus.ACTIVE || item.status === LotStatus.QUEUED) &&
          Number(item.remainingMl) > 0
        ) {
          const rem = Number(item.remainingMl);
          const size = item.bottleSizeMl || 100;
          totalBottlesAvailable += Math.floor(rem / size);
          totalLiquidMl += rem;
          totalValuation += rem * Number(item.costPerMl || 0);
        }
      }
    }

    const allItems = allProducts.map((p) => {
      const fullVariant = p.variants && p.variants.length > 0 ? p.variants[0] : null;
      const activeLotItem = p.lotItems.find((i) => i.status === LotStatus.ACTIVE && Number(i.remainingMl) > 0);
      const firstLotItem = p.lotItems[0];
      const fullBottleSizeMl =
        (fullVariant?.ml ? Number(fullVariant.ml) : null) ||
        activeLotItem?.bottleSizeMl ||
        firstLotItem?.bottleSizeMl ||
        100;

      const activeOrQueued = p.lotItems.filter(
        (i) =>
          (i.status === LotStatus.ACTIVE || i.status === LotStatus.QUEUED) &&
          Number(i.remainingMl) > 0,
      );

      // Count full bottles left across confirmed batches
      let bottlesLeft = activeOrQueued.reduce((acc, it) => {
        const rem = Number(it.remainingMl);
        const size = it.bottleSizeMl || fullBottleSizeMl;
        return acc + Math.floor(rem / size);
      }, 0);

      let remainingMl = activeOrQueued.reduce(
        (acc, it) => acc + Number(it.remainingMl),
        0,
      );

      let totalValueLeft = activeOrQueued.reduce(
        (acc, it) => acc + Number(it.remainingMl) * Number(it.costPerMl || 0),
        0,
      );

      // If product has master stock but no lots yet, reflect master stock
      if (p.lotItems.length === 0 && Number(p.remainingMl || 0) > 0) {
        remainingMl = Number(p.remainingMl || 0);
        bottlesLeft = Math.floor(remainingMl / fullBottleSizeMl);
        totalValueLeft = bottlesLeft * Number(p.buyingPrice || 0);
      }

      let status = 'IN_STOCK';
      if (remainingMl <= 0) {
        status = 'OUT_OF_STOCK';
      } else if (remainingMl < fullBottleSizeMl || bottlesLeft === 0) {
        status = 'LOW_STOCK';
      }

      return {
        id: p.id,
        name: p.name,
        brand: p.brand?.name || 'Unknown',
        brandLogo: p.brand?.logoUrl || null,
        slug: p.slug,
        images: p.images || [],
        fullBottleSizeMl,
        bottlesLeft,
        remainingMl: Math.round(remainingMl * 100) / 100,
        totalValueLeft: Math.round(totalValueLeft),
        status,
        activeLotsCount: activeOrQueued.length,
        totalLotsCount: p.lotItems.length,
        activeLotNumber: activeLotItem?.lotNumber || null,
      };
    });

    // Prioritize products that have lots or available stock at the top!
    allItems.sort((a, b) => {
      // 1. Products with batches/lots recorded come first
      if (a.totalLotsCount > 0 && b.totalLotsCount === 0) return -1;
      if (a.totalLotsCount === 0 && b.totalLotsCount > 0) return 1;
      // 2. Products with remaining liquid come next
      if (a.remainingMl > 0 && b.remainingMl === 0) return -1;
      if (a.remainingMl === 0 && b.remainingMl > 0) return 1;
      // 3. Higher remaining liquid first
      if (b.remainingMl !== a.remainingMl) return b.remainingMl - a.remainingMl;
      // 4. Alphabetical by name
      return a.name.localeCompare(b.name);
    });

    const total = allItems.length;
    const paginatedItems = allItems.slice(skip, skip + limit);

    return {
      items: paginatedItems,
      summary: {
        totalPerfumes: total,
        totalBottlesAvailable,
        totalLiquidMl: Math.round(totalLiquidMl),
        totalValuation: Math.round(totalValuation),
      },
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Find all lot items for a specific product
   */
  async findProductLots(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, images: true, activeLotItemId: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${productId}" not found.`);
    }

    const lotItems = await this.prisma.productLotItem.findMany({
      where: { productId },
      include: {
        expense: {
          select: {
            id: true,
            totalAmount: true,
            date: true,
            logisticsCost: true,
          },
        },
      },
      orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
    });

    return {
      product: {
        id: product.id,
        name: product.name,
        images: product.images,
        activeLotItemId: product.activeLotItemId,
      },
      lots: lotItems.map((item) => this.mapLotItem(item)),
    };
  }

  /**
   * Create a new lot (starts in PENDING status)
   */
  async create(dto: CreateLotDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Lot must contain at least one product.');
    }

    const purchaseDate = dto.purchaseDate
      ? new Date(dto.purchaseDate)
      : new Date();

    const createdItems = await this.prisma.$transaction(
      async (tx) => {
        // Validate all products exist
        const productIds = dto.items.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
        });
        const productMap = new Map(products.map((p) => [p.id, p]));

        for (const item of dto.items) {
          if (!productMap.has(item.productId)) {
            throw new NotFoundException(
              `Product ID "${item.productId}" not found.`,
            );
          }
        }

        const results: any[] = [];

        for (let idx = 0; idx < dto.items.length; idx++) {
          const item = dto.items[idx];
          const bottleSizeMl = item.bottleSizeMl;
          const qty = item.quantity;
          const unitPrice = item.unitBuyingPrice;
          const totalMl = bottleSizeMl * qty;
          const totalCost = unitPrice * qty;
          const costPerMl = bottleSizeMl > 0 ? unitPrice / bottleSizeMl : 0;
          // Every lot gets its own full number — the random tail is what makes
          // it unique, so there's no shared base with a -1/-2 suffix.
          const lotNumber = await resolveUniqueLotNumber(
            (value) =>
              tx.productLotItem.findUnique({
                where: { lotNumber: value },
                select: { id: true },
              }),
            item.lotNumber,
            purchaseDate,
          );

          const created = await tx.productLotItem.create({
            data: {
              lotNumber,
              title: dto.title || `Lot ${lotNumber}`,
              purchaseDate,
              supplier: dto.supplier || null,
              note: dto.note || null,
              expenseId: dto.expenseId || null,
              productId: item.productId,
              bottleSizeMl,
              initialQuantity: qty,
              remainingQuantity: qty,
              initialTotalMl: totalMl,
              remainingMl: totalMl,
              unitBuyingPrice: unitPrice,
              totalCost,
              costPerMl,
              status: LotStatus.PENDING,
            },
            include: {
              product: {
                select: { id: true, name: true, images: true, slug: true },
              },
            },
          });

          results.push(created);
        }

        return results;
      },
      {
        maxWait: 10000,
        timeout: 30000,
      },
    );

    return createdItems.map((item) => this.mapLotItem(item));
  }

  /**
   * Confirm a pending lot & credit inventory liquid stock
   */
  async confirm(lotItemId: string, confirmedBy: string = 'Admin') {
    const existing = await this.prisma.productLotItem.findUnique({
      where: { id: lotItemId },
      include: { product: true },
    });

    if (!existing) {
      throw new NotFoundException(`Lot item with ID "${lotItemId}" not found.`);
    }

    if (existing.status !== LotStatus.PENDING) {
      throw new BadRequestException(
        `Lot "${existing.lotNumber}" is already confirmed (${existing.status}).`,
      );
    }

    const updated = await this.prisma.$transaction(
      async (tx) => {
        const product = await tx.product.findUnique({
          where: { id: existing.productId },
        });

        if (!product) {
          throw new NotFoundException('Product not found.');
        }

        const additionalMl = Number(existing.initialTotalMl);
        const additionalQty = existing.initialQuantity;

        // Check if product currently has an active lot item with remaining stock
        const currentActiveLotItem = product.activeLotItemId
          ? await tx.productLotItem.findUnique({
              where: { id: product.activeLotItemId },
            })
          : null;

        const hasActiveStock =
          currentActiveLotItem &&
          currentActiveLotItem.status === LotStatus.ACTIVE &&
          Number(currentActiveLotItem.remainingMl) > 0;

        const shouldBecomeActive = !hasActiveStock;
        const newStatus = shouldBecomeActive ? LotStatus.ACTIVE : LotStatus.QUEUED;

        // 1. Update lot item status
        const confirmedLotItem = await tx.productLotItem.update({
          where: { id: existing.id },
          data: {
            status: newStatus,
            confirmedAt: new Date(),
            confirmedBy,
          },
          include: {
            product: {
              select: { id: true, name: true, images: true, slug: true },
            },
          },
        });

        // 2. Update product master stock
        const currentRemainingMl = Number(product.remainingMl || 0);
        const currentTotalPurchased = Number(product.totalMlPurchased || 0);
        const currentStock = product.stock || 0;

        const productUpdateData: any = {
          remainingMl: currentRemainingMl + additionalMl,
          totalMlPurchased: currentTotalPurchased + additionalMl,
          stock: currentStock + additionalQty,
        };

        if (shouldBecomeActive) {
          productUpdateData.activeLotItemId = existing.id;
          productUpdateData.buyingPrice = existing.unitBuyingPrice;
        }

        await tx.product.update({
          where: { id: product.id },
          data: productUpdateData,
        });

        // 3. If it became active, synchronize decants!
        if (shouldBecomeActive) {
          await this.syncProductDecantPrices(
            tx,
            product.id,
            Number(existing.costPerMl),
          );
        }

        return confirmedLotItem;
      },
      {
        maxWait: 10000,
        timeout: 30000,
      },
    );

    return this.mapLotItem(updated);
  }

  /**
   * Find all lots with pagination, search, and status filters
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: LotStatus;
    productId?: string;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 15;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductLotItemWhereInput = {};

    if (options.status) {
      where.status = options.status;
    }

    if (options.productId) {
      where.productId = options.productId;
    }

    if (options.search) {
      const term = options.search.trim();
      where.OR = [
        { lotNumber: { contains: term, mode: 'insensitive' } },
        { title: { contains: term, mode: 'insensitive' } },
        { supplier: { contains: term, mode: 'insensitive' } },
        { note: { contains: term, mode: 'insensitive' } },
        {
          product: {
            name: { contains: term, mode: 'insensitive' },
          },
        },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.productLotItem.findMany({
        where,
        skip,
        take: limit,
        include: {
          product: {
            select: { id: true, name: true, images: true, slug: true },
          },
          expense: {
            select: {
              id: true,
              totalAmount: true,
              date: true,
              logisticsCost: true,
            },
          },
        },
        orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.productLotItem.count({ where }),
    ]);

    return {
      lots: items.map((i) => this.mapLotItem(i)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Find a single lot item by ID
   */
  async findOne(id: string) {
    const item = await this.prisma.productLotItem.findUnique({
      where: { id },
      include: {
        product: true,
        expense: true,
        orderItemDeductions: {
          include: { orderItem: true },
          take: 20,
        },
      },
    });

    if (!item) {
      throw new NotFoundException(`Lot item with ID "${id}" not found.`);
    }

    return this.mapLotItem(item);
  }

  /**
   * Manually set a lot item as the active lot for a product
   */
  async setActiveLotItem(productId: string, lotItemId: string) {
    const lotItem = await this.prisma.productLotItem.findUnique({
      where: { id: lotItemId },
    });

    if (!lotItem || lotItem.productId !== productId) {
      throw new NotFoundException('Lot item not found for this product.');
    }

    if (lotItem.status === LotStatus.PENDING) {
      throw new BadRequestException(
        'Cannot activate a pending lot. Please confirm the lot first.',
      );
    }

    if (Number(lotItem.remainingMl) <= 0) {
      throw new BadRequestException('Cannot activate an empty/consumed lot.');
    }

    const updated = await this.prisma.$transaction(
      async (tx) => {
        // 1. Demote any current active lot items for this product to QUEUED (if remainingMl > 0)
        const currentActives = await tx.productLotItem.findMany({
          where: { productId, status: LotStatus.ACTIVE, id: { not: lotItemId } },
        });

        for (const cur of currentActives) {
          const newCurStatus =
            Number(cur.remainingMl) > 0 ? LotStatus.QUEUED : LotStatus.CONSUMED;
          await tx.productLotItem.update({
            where: { id: cur.id },
            data: { status: newCurStatus },
          });
        }

        // 2. Set chosen lot item as ACTIVE
        await tx.productLotItem.update({
          where: { id: lotItemId },
          data: { status: LotStatus.ACTIVE },
        });

        // 3. Update product master with new buying price, selling price based on profit margin, and regular price (+300)
        const prod = await tx.product.findUnique({
          where: { id: productId },
          select: { profitMargin: true },
        });

        const newBuyingPrice = Number(lotItem.unitBuyingPrice) || 0;
        const currentProfitMargin = prod?.profitMargin ? Number(prod.profitMargin) : 0;
        const newSellingPrice = Math.round(newBuyingPrice * (1 + currentProfitMargin / 100));
        const newRegularPrice = newSellingPrice + 300;

        await tx.product.update({
          where: { id: productId },
          data: {
            activeLotItemId: lotItemId,
            buyingPrice: newBuyingPrice,
            sellingPrice: newSellingPrice,
            regularPrice: newRegularPrice,
          },
        });

        // 4. Recalculate decants from this lot's cost
        await this.syncProductDecantPrices(
          tx,
          productId,
          Number(lotItem.costPerMl),
        );

        return lotItem;
      },
      {
        maxWait: 10000,
        timeout: 30000,
      },
    );

    return this.mapLotItem(updated);
  }

  /**
   * Merge remaining ML from source lot item into target lot item
   */
  async mergeLotItem(sourceLotItemId: string, dto: MergeLotDto) {
    const source = await this.prisma.productLotItem.findUnique({
      where: { id: sourceLotItemId },
    });
    const target = await this.prisma.productLotItem.findUnique({
      where: { id: dto.targetLotItemId },
    });

    if (!source || !target) {
      throw new NotFoundException('Source or target lot item not found.');
    }

    if (source.productId !== target.productId) {
      throw new BadRequestException('Can only merge lots of the same product.');
    }

    if (source.id === target.id) {
      throw new BadRequestException('Cannot merge a lot into itself.');
    }

    const sourceRemaining = Number(source.remainingMl);
    if (sourceRemaining <= 0) {
      throw new BadRequestException(
        'Source lot has no remaining liquid to merge.',
      );
    }

    await this.prisma.$transaction(
      async (tx) => {
        // 1. Add liquid to target
        await tx.productLotItem.update({
          where: { id: target.id },
          data: {
            remainingMl: { increment: sourceRemaining },
            initialTotalMl: { increment: sourceRemaining },
          },
        });

        // 2. Empty source & mark CONSUMED
        await tx.productLotItem.update({
          where: { id: source.id },
          data: {
            remainingMl: 0,
            status: LotStatus.CONSUMED,
          },
        });

        // 3. If source was the active lot item for this product, promote target to ACTIVE
        const product = await tx.product.findUnique({
          where: { id: source.productId },
        });

        if (
          product &&
          (product.activeLotItemId === source.id ||
            source.status === LotStatus.ACTIVE)
        ) {
          await tx.productLotItem.update({
            where: { id: target.id },
            data: { status: LotStatus.ACTIVE },
          });

          await tx.product.update({
            where: { id: product.id },
            data: {
              activeLotItemId: target.id,
              buyingPrice: target.unitBuyingPrice,
            },
          });

          await this.syncProductDecantPrices(
            tx,
            product.id,
            Number(target.costPerMl),
          );
        }
      },
      {
        maxWait: 10000,
        timeout: 30000,
      },
    );

    return {
      success: true,
      message: `Successfully merged ${sourceRemaining}ml into target lot. Source lot is now consumed.`,
    };
  }

  /**
   * Match Selling Price to Next Lot
   */
  async repriceLotItem(lotItemId: string, dto: RepriceLotDto) {
    const lotItem = await this.prisma.productLotItem.findUnique({
      where: { id: lotItemId },
    });

    if (!lotItem) {
      throw new NotFoundException('Lot item not found.');
    }

    await this.prisma.product.update({
      where: { id: lotItem.productId },
      data: {
        ...(dto.targetSellingPrice !== undefined && {
          sellingPrice: dto.targetSellingPrice,
        }),
        ...(dto.targetRegularPrice !== undefined && {
          regularPrice: dto.targetRegularPrice,
        }),
      },
    });

    return {
      success: true,
      message: 'Product selling price updated to match target lot.',
    };
  }
}
