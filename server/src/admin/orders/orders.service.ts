import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CouponType, LotStatus, OrderStatus, PaymentMethod, PaymentStatus, Prisma, ProductStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAdminOrderDto } from './dto/create-admin-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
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
   * Helper: Restock liquid and unit inventory when an order is cancelled
   */
  private async restockCancelledOrder(tx: Prisma.TransactionClient, order: any) {
    for (const item of order.orderItems) {
      // 1. Restock liquid ML to the exact lot(s) from which it was consumed
      if (item.lotDeductions && item.lotDeductions.length > 0) {
        for (const deduction of item.lotDeductions) {
          const returnMl = Number(deduction.mlDeducted);
          if (returnMl <= 0) continue;

          const lotItem = await tx.productLotItem.findUnique({
            where: { id: deduction.lotItemId },
            include: { product: true },
          });

          if (lotItem) {
            let newStatus = lotItem.status;
            if (lotItem.status === LotStatus.CONSUMED) {
              // If product currently has no active lot, make this restored lot ACTIVE again
              if (!lotItem.product?.activeLotItemId) {
                newStatus = LotStatus.ACTIVE;
                await tx.product.update({
                  where: { id: lotItem.productId },
                  data: {
                    activeLotItemId: lotItem.id,
                    buyingPrice: lotItem.unitBuyingPrice,
                  },
                });
              } else {
                newStatus = LotStatus.QUEUED;
              }
            }

            await tx.productLotItem.update({
              where: { id: lotItem.id },
              data: {
                remainingMl: { increment: returnMl },
                status: newStatus,
              },
            });
          }

          // Restore master product liquid totals
          if (item.productId) {
            const prod = await tx.product.findUnique({
              where: { id: item.productId },
              select: { totalMlSold: true },
            });
            const newTotalSold = Math.max(0, Number(prod?.totalMlSold || 0) - returnMl);
            await tx.product.update({
              where: { id: item.productId },
              data: {
                remainingMl: { increment: returnMl },
                totalMlSold: newTotalSold,
              },
            });
          }
        }
      } else {
        // Fallback: order item did not have individual lot deductions recorded
        let returnMl = Number(item.mlDeducted || 0);

        if (returnMl <= 0 && item.productId) {
          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
            });
            if (variant?.ml) {
              returnMl = Number(variant.ml) * Number(item.quantity || 1);
            }
          }

          if (returnMl <= 0 && item.variantLabel) {
            const m = String(item.variantLabel).match(/(\d+)\s*ml/i);
            if (m) {
              returnMl = Number(m[1]) * Number(item.quantity || 1);
            }
          }

          if (returnMl <= 0) {
            const prod = await tx.product.findUnique({
              where: { id: item.productId },
              include: { lotItems: true },
            });
            if (prod?.lotItems && prod.lotItems.length > 0) {
              const bSize =
                prod.lotItems.find((l) => l.id === prod.activeLotItemId)?.bottleSizeMl ||
                prod.lotItems[0]?.bottleSizeMl ||
                100;
              returnMl = bSize * Number(item.quantity || 1);
            }
          }
        }

        if (returnMl > 0 && item.productId) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
            include: {
              lotItems: {
                orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
              },
            },
          });

          // Find the best lot to return ML into
          let targetLot = product?.lotItems.find((l) => l.id === product.activeLotItemId);
          if (!targetLot) {
            targetLot =
              product?.lotItems.find((l) => l.status === LotStatus.ACTIVE) ||
              product?.lotItems.find((l) => l.status === LotStatus.QUEUED) ||
              product?.lotItems.find((l) => l.status === LotStatus.CONSUMED) ||
              product?.lotItems[0];
          }

          if (targetLot) {
            let newStatus = targetLot.status;
            if (targetLot.status === LotStatus.CONSUMED) {
              if (product && !product.activeLotItemId) {
                newStatus = LotStatus.ACTIVE;
                await tx.product.update({
                  where: { id: product.id },
                  data: {
                    activeLotItemId: targetLot.id,
                    buyingPrice: targetLot.unitBuyingPrice,
                  },
                });
              } else {
                newStatus = LotStatus.QUEUED;
              }
            }

            await tx.productLotItem.update({
              where: { id: targetLot.id },
              data: {
                remainingMl: { increment: returnMl },
                status: newStatus,
              },
            });
          }

          const newTotalSold = Math.max(0, Number(product?.totalMlSold || 0) - returnMl);
          await tx.product.update({
            where: { id: item.productId },
            data: {
              remainingMl: { increment: returnMl },
              totalMlSold: newTotalSold,
            },
          });
        }
      }

      // 2. For non-decant items (or full bottle items), restore unit stock count
      if (item.productId) {
        if (item.variantId) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });
          if (variant && variant.type !== 'DECANT') {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }
  }

  private mapOrder(order: any) {
    if (!order) return order;
    return {
      ...order,
      subtotal: order.subtotal ? Number(order.subtotal) : 0,
      discountApplied: order.discountApplied ? Number(order.discountApplied) : 0,
      deliveryCharge: order.deliveryCharge ? Number(order.deliveryCharge) : 0,
      amountPayable: order.amountPayable ? Number(order.amountPayable) : 0,
      amountPaid: order.amountPaid ? Number(order.amountPaid) : 0,
      dueAmount: order.dueAmount ? Number(order.dueAmount) : 0,
      orderItems: order.orderItems
        ? order.orderItems.map((item: any) => ({
            ...item,
            price: item.price ? Number(item.price) : 0,
            buyingPrice: item.buyingPrice ? Number(item.buyingPrice) : 0,
            mlDeducted: item.mlDeducted ? Number(item.mlDeducted) : 0,
            lotDeductions: item.lotDeductions
              ? item.lotDeductions.map((d: any) => ({
                  ...d,
                  mlDeducted: d.mlDeducted ? Number(d.mlDeducted) : 0,
                  costPerMl: d.costPerMl ? Number(d.costPerMl) : 0,
                  totalCost: d.totalCost ? Number(d.totalCost) : 0,
                  lotItem: d.lotItem
                    ? {
                        ...d.lotItem,
                        remainingMl: d.lotItem.remainingMl ? Number(d.lotItem.remainingMl) : 0,
                        costPerMl: d.lotItem.costPerMl ? Number(d.lotItem.costPerMl) : 0,
                        unitBuyingPrice: d.lotItem.unitBuyingPrice ? Number(d.lotItem.unitBuyingPrice) : 0,
                        totalCost: d.lotItem.totalCost ? Number(d.lotItem.totalCost) : 0,
                      }
                    : undefined,
                }))
              : [],
          }))
        : undefined,
    };
  }

  /**
   * Get all orders with search, status filters, date range, and pagination
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: OrderStatus;
    startDate?: string;
    endDate?: string;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Filter by order status if provided
    if (options.status) {
      where.status = options.status;
    }

    // Filter by search query (checks name, phone, email, and ID)
    if (options.search) {
      where.OR = [
        { customerName: { contains: options.search, mode: 'insensitive' } },
        { customerPhone: { contains: options.search, mode: 'insensitive' } },
        { customerEmail: { contains: options.search, mode: 'insensitive' } },
        { id: { contains: options.search, mode: 'insensitive' } },
      ];
    }

    // Filter by date range (createdAt)
    if (options.startDate || options.endDate) {
      where.createdAt = {};
      if (options.startDate) {
        const startStr = options.startDate.includes('T')
          ? options.startDate
          : `${options.startDate}T00:00:00.000Z`;
        where.createdAt.gte = new Date(startStr);
      }
      if (options.endDate) {
        const endStr = options.endDate.includes('T')
          ? options.endDate
          : `${options.endDate}T23:59:59.999Z`;
        where.createdAt.lte = new Date(endStr);
      }
      if (where.createdAt.gte && where.createdAt.lte && where.createdAt.gte > where.createdAt.lte) {
        const tmp = where.createdAt.gte;
        where.createdAt.gte = where.createdAt.lte;
        where.createdAt.lte = tmp;
      }
    }

    // countsWhere includes date filter & search query, but excludes status filter
    // so cards show the status distribution for the active date range!
    const countsWhere: any = {};
    if (where.createdAt) {
      countsWhere.createdAt = where.createdAt;
    }
    if (where.OR) {
      countsWhere.OR = where.OR;
    }

    // Query total count, paginated orders, and status breakdown concurrently
    const [orders, total, statusGroups, totalAllStatus] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: {
            select: { orderItems: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
      this.prisma.order.groupBy({
        by: ['status'],
        where: countsWhere,
        _count: { id: true },
      }),
      this.prisma.order.count({ where: countsWhere }),
    ]);

    const statusCounts: Record<string, number> = {
      TOTAL: totalAllStatus,
      PENDING: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      ON_THE_WAY: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    for (const group of statusGroups) {
      statusCounts[group.status] = group._count.id;
    }

    const totalPages = Math.ceil(total / limit);

    return {
      orders: orders.map((o) => this.mapOrder(o)),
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
   * Get complete details of a single order by ID
   */
  async findOne(id: string) {
    // Retrieve the order details with associated items and user
    const order = await this.prisma.order.findUnique({
      where: { id },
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
            lotDeductions: {
              include: {
                lotItem: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found.`);
    }

    return this.mapOrder(order);
  }

  /**
   * Update the status of an order and handle inventory corrections
   */
  async updateStatus(id: string, status: OrderStatus) {
    // Fetch current order to check current status and details
    const order = await this.findOne(id);

    // Cancelled orders cannot change to any other status
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('This order is cancelled and its status cannot be changed.');
    }

    // If order status is unchanged, just return it
    if (order.status === status) {
      return order;
    }

    // Process database modifications inside a secure transaction
    const updated = await this.prisma.$transaction(async (tx) => {
      // If order is being cancelled, restock liquid ML back to the specific lot(s) and units
      if (status === OrderStatus.CANCELLED) {
        await this.restockCancelledOrder(tx, order);
      }

      // Initialize update values
      let amountPaid = Number(order.amountPaid);
      let paymentType = order.paymentType;

      // If the order is marked as delivered, settle payment defaults if Cash on Delivery
      if (status === OrderStatus.DELIVERED && paymentType === PaymentStatus.COD) {
        paymentType = PaymentStatus.PAID;
        amountPaid = Number(order.amountPayable);
      }

      const dueAmount = Number(order.amountPayable) - amountPaid;

      // Persist the status updates in the database
      return tx.order.update({
        where: { id },
        data: {
          status,
          paymentType,
          amountPaid,
          dueAmount,
        },
        include: {
          orderItems: true,
        },
      });
    }, {
      maxWait: 10000,
      timeout: 30000,
    });
    return this.mapOrder(updated);
  }

  /**
   * Resolve how many ml one unit of a product/variant represents, matching the
   * same resolution order used when an item is first added to an order.
   */
  private async resolveMlPerUnit(
    tx: Prisma.TransactionClient,
    productId: string,
    variantId?: string | null,
  ): Promise<number> {
    if (variantId) {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId } });
      if (!variant) throw new NotFoundException('Variant not found.');
      return Number(variant.ml);
    }

    const product = await tx.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
    if (product?.fullBottleMl) return Number(product.fullBottleMl);

    const fullVariant = product?.variants.find((v) => v.type === 'FULL');
    if (fullVariant?.ml) return Number(fullVariant.ml);

    const activeLot = await tx.productLotItem.findFirst({
      where: { productId, status: LotStatus.ACTIVE },
      select: { bottleSizeMl: true },
    });
    return activeLot?.bottleSizeMl ? Number(activeLot.bottleSizeMl) : 100;
  }

  /**
   * Return `returnMl` of liquid back into the exact lots an order item's ml was
   * originally deducted from (draining recorded deductions in order until satisfied),
   * mirroring the reactivation behavior used when a whole order is cancelled.
   */
  private async restockItemMl(
    tx: Prisma.TransactionClient,
    productId: string,
    lotDeductions: Array<{ id: string; lotItemId: string; mlDeducted: number; costPerMl: number }>,
    returnMl: number,
  ) {
    let remaining = returnMl;

    for (const deduction of lotDeductions) {
      if (remaining <= 0) break;
      const deductedMl = Number(deduction.mlDeducted);
      const takeBack = Math.min(deductedMl, remaining);
      if (takeBack <= 0) continue;

      const lotItem = await tx.productLotItem.findUnique({
        where: { id: deduction.lotItemId },
        include: { product: true },
      });

      if (lotItem) {
        let newStatus = lotItem.status;
        if (lotItem.status === LotStatus.CONSUMED) {
          if (!lotItem.product?.activeLotItemId) {
            newStatus = LotStatus.ACTIVE;
            await tx.product.update({
              where: { id: lotItem.productId },
              data: { activeLotItemId: lotItem.id, buyingPrice: lotItem.unitBuyingPrice },
            });
          } else {
            newStatus = LotStatus.QUEUED;
          }
        }
        await tx.productLotItem.update({
          where: { id: lotItem.id },
          data: { remainingMl: { increment: takeBack }, status: newStatus },
        });
      }

      const remainingDeductedMl = deductedMl - takeBack;
      if (remainingDeductedMl <= 0) {
        await tx.orderItemLotDeduction.delete({ where: { id: deduction.id } });
      } else {
        await tx.orderItemLotDeduction.update({
          where: { id: deduction.id },
          data: {
            mlDeducted: remainingDeductedMl,
            totalCost: remainingDeductedMl * Number(deduction.costPerMl || 0),
          },
        });
      }

      remaining -= takeBack;
    }

    const prod = await tx.product.findUnique({ where: { id: productId }, select: { totalMlSold: true } });
    const newTotalSold = Math.max(0, Number(prod?.totalMlSold || 0) - returnMl);
    await tx.product.update({
      where: { id: productId },
      data: {
        remainingMl: { increment: returnMl },
        totalMlSold: newTotalSold,
      },
    });
  }

  /**
   * Update all fields of an order including details, payments, and optional item list.
   */
  async update(id: string, dto: UpdateOrderDto) {
    const order = await this.findOne(id);

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('This order is cancelled and cannot be modified or updated.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // 1. If items are provided, handle items update and recalculation logic inside transaction
      let subtotal = Number(order.subtotal);
      
      if (dto.items) {
        // Derives a stable matching key for an order item across both the persisted shape
        // (variantId + mlDeducted/quantity) and the incoming DTO shape (variantId + customMl),
        // so a custom-ml line item survives round-tripping and distinct custom-ml amounts for
        // the same product are never conflated with each other.
        const itemMatchKey = (
          productId: string,
          variantId: string | null | undefined,
          customMl: number | null | undefined,
        ) => {
          if (variantId) return `${productId}_${variantId}`;
          if (customMl) return `${productId}_custom_${Math.round(Number(customMl))}`;
          return `${productId}_null`;
        };
        const currentItemKey = (item: (typeof order.orderItems)[number]) =>
          itemMatchKey(
            item.productId!,
            item.variantId,
            !item.variantId && Number(item.mlDeducted) > 0
              ? Number(item.mlDeducted) / item.quantity
              : undefined,
          );

        const currentItemsMap = new Map(order.orderItems.map((item) => [currentItemKey(item), item]));
        const newItemsMap = new Map(
          dto.items.map((item) => [itemMatchKey(item.productId, item.variantId, item.customMl), item]),
        );

        const itemsToDelete: any[] = [];
        const itemsToAdd: any[] = [];
        const itemsToUpdate: any[] = [];

        for (const currentItem of order.orderItems) {
          if (!currentItem.productId) continue;
          const key = currentItemKey(currentItem);
          const newItem = newItemsMap.get(key);

          if (!newItem) {
            itemsToDelete.push(currentItem);
          } else {
            const quantityChanged = newItem.quantity !== currentItem.quantity;
            const priceChanged =
              newItem.price !== undefined &&
              newItem.price !== null &&
              Number(newItem.price) !== Number(currentItem.price);
            if (quantityChanged || priceChanged) {
              itemsToUpdate.push({
                currentItem,
                newQuantity: newItem.quantity,
                newPrice: priceChanged ? Number(newItem.price) : undefined,
              });
            }
          }
        }

        for (const newItem of dto.items) {
          const key = itemMatchKey(newItem.productId, newItem.variantId, newItem.customMl);
          if (!currentItemsMap.has(key)) {
            itemsToAdd.push(newItem);
          }
        }

        // Restore inventory stock levels for deleted items
        for (const item of itemsToDelete) {
          if (item.productId) {
            // 1. Restock liquid ML for deleted items
            if (item.lotDeductions && item.lotDeductions.length > 0) {
              for (const d of item.lotDeductions) {
                const returnMl = Number(d.mlDeducted);
                if (returnMl > 0) {
                  await tx.productLotItem.update({
                    where: { id: d.lotItemId },
                    data: { remainingMl: { increment: returnMl } },
                  });
                  const prod = await tx.product.findUnique({
                    where: { id: item.productId },
                    select: { totalMlSold: true },
                  });
                  const newTotalSold = Math.max(0, Number(prod?.totalMlSold || 0) - returnMl);
                  await tx.product.update({
                    where: { id: item.productId },
                    data: {
                      remainingMl: { increment: returnMl },
                      totalMlSold: newTotalSold,
                    },
                  });
                }
              }
            } else if (Number(item.mlDeducted || 0) > 0) {
              const returnMl = Number(item.mlDeducted);
              const prod = await tx.product.findUnique({
                where: { id: item.productId },
                select: { activeLotItemId: true, totalMlSold: true },
              });
              if (prod?.activeLotItemId) {
                await tx.productLotItem.update({
                  where: { id: prod.activeLotItemId },
                  data: { remainingMl: { increment: returnMl } },
                });
              }
              const newTotalSold = Math.max(0, Number(prod?.totalMlSold || 0) - returnMl);
              await tx.product.update({
                where: { id: item.productId },
                data: {
                  remainingMl: { increment: returnMl },
                  totalMlSold: newTotalSold,
                },
              });
            }

            // 2. Restore unit stock (a custom-ml decant never decremented unit stock, so it
            // must not increment it back either — only its liquid ml, handled above, changed)
            const isCustomMlItem = !item.variantId && Number(item.mlDeducted || 0) > 0;
            if (item.variantId) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { increment: item.quantity } },
              });
            } else if (!isCustomMlItem) {
              await tx.product.update({
                where: { id: item.productId },
                data: { stock: { increment: item.quantity } },
              });
            }
            await tx.orderItem.delete({
              where: { id: item.id },
            });
          }
        }

        // Adjust inventory stock levels (unit count + liquid ml/lots) for updated item quantities,
        // and apply per-item price overrides.
        for (const item of itemsToUpdate) {
          const diff = item.newQuantity - item.currentItem.quantity;
          let mlDeductedDelta = 0;

          // A custom-ml item has no variantId to resolve from — its true per-unit ml
          // is whatever was actually deducted for it originally, not a fresh lookup.
          // It also never touched unit stock, so unit stock must not be touched here either.
          const isCustomMlItem = !item.currentItem.variantId && Number(item.currentItem.mlDeducted) > 0;

          if (diff !== 0) {
            const mlPerUnit = isCustomMlItem
              ? Number(item.currentItem.mlDeducted) / item.currentItem.quantity
              : await this.resolveMlPerUnit(
                  tx,
                  item.currentItem.productId!,
                  item.currentItem.variantId,
                );
            mlDeductedDelta = mlPerUnit * diff;
          }

          if (diff > 0) {
            if (item.currentItem.variantId) {
              const variant = await tx.productVariant.findUnique({
                where: { id: item.currentItem.variantId },
              });
              if (!variant) throw new NotFoundException(`Variant not found.`);
              if (variant.type !== 'DECANT' && variant.stock < diff) {
                throw new BadRequestException(`Insufficient stock for variant. Only ${variant.stock} items left.`);
              }
              if (variant.stock > 0) {
                await tx.productVariant.update({
                  where: { id: item.currentItem.variantId },
                  data: { stock: { decrement: Math.min(variant.stock, diff) } },
                });
              }
            } else if (!isCustomMlItem) {
              const product = await tx.product.findUnique({
                where: { id: item.currentItem.productId! },
              });
              if (!product) throw new NotFoundException(`Product not found.`);
              if (product.stock < diff) {
                throw new BadRequestException(`Insufficient stock. Only ${product.stock} items left.`);
              }
              await tx.product.update({
                where: { id: item.currentItem.productId! },
                data: { stock: { decrement: diff } },
              });
            }

            // Guard against silently under-fulfilling the ml deduction: verify enough
            // liquid actually exists across active/queued lots before committing to it.
            if (mlDeductedDelta > 0) {
              const eligibleLots = await tx.productLotItem.findMany({
                where: {
                  productId: item.currentItem.productId!,
                  remainingMl: { gt: 0 },
                  status: { in: [LotStatus.ACTIVE, LotStatus.QUEUED] },
                },
                select: { remainingMl: true },
              });
              const availableMl = eligibleLots.reduce((sum, l) => sum + Number(l.remainingMl), 0);
              if (availableMl < mlDeductedDelta) {
                throw new BadRequestException(
                  `Insufficient liquid stock for "${item.currentItem.productName}". Need ${mlDeductedDelta}ml more, only ${availableMl}ml available across lots.`,
                );
              }
            }

            // Deduct the additional liquid ml from lots via FIFO, same as a brand-new item.
            await this.deductFifoStock(tx, item.currentItem.productId!, mlDeductedDelta, item.currentItem.id);
          } else if (diff < 0) {
            if (item.currentItem.variantId) {
              await tx.productVariant.update({
                where: { id: item.currentItem.variantId },
                data: { stock: { increment: Math.abs(diff) } },
              });
            } else if (!isCustomMlItem) {
              await tx.product.update({
                where: { id: item.currentItem.productId! },
                data: { stock: { increment: Math.abs(diff) } },
              });
            }

            // Restock the removed liquid ml back into the exact lots it came from.
            await this.restockItemMl(
              tx,
              item.currentItem.productId!,
              item.currentItem.lotDeductions || [],
              Math.abs(mlDeductedDelta),
            );
          }

          await tx.orderItem.update({
            where: { id: item.currentItem.id },
            data: {
              quantity: item.newQuantity,
              ...(diff !== 0 ? { mlDeducted: { increment: mlDeductedDelta } } : {}),
              ...(item.newPrice !== undefined ? { price: item.newPrice } : {}),
            },
          });
        }

        // Validate and add new items
        for (const item of itemsToAdd) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
            include: { category: true, subcategory: true, variants: true },
          });

          if (!product || product.status === ProductStatus.DRAFT) {
            throw new NotFoundException(`Product with ID "${item.productId}" not found or unavailable.`);
          }

          const priceOverride =
            item.price !== undefined && item.price !== null ? Number(item.price) : undefined;

          let variantLabel: string | null = null;
          let price: number = priceOverride !== undefined ? priceOverride : Number(product.sellingPrice);
          let buyingPrice: number = product.buyingPrice ? Number(product.buyingPrice) : 0;
          let mlPerUnit = 100;

          if (item.variantId) {
            const variant = product.variants.find((v: any) => v.id === item.variantId);
            if (!variant) throw new NotFoundException(`Variant not found.`);
            if (variant.type !== 'DECANT' && variant.stock < item.quantity) {
              throw new BadRequestException(`Insufficient stock. Only ${variant.stock} items left.`);
            }
            if (variant.stock > 0) {
              await tx.productVariant.update({
                where: { id: variant.id },
                data: { stock: { decrement: Math.min(variant.stock, item.quantity) } },
              });
            }
            variantLabel = `${variant.ml}ml ${variant.type === 'DECANT' ? 'Decant' : 'Full Bottle'}`;
            price = priceOverride !== undefined ? priceOverride : Number(variant.sellingPrice);
            buyingPrice = variant.buyingPrice ? Number(variant.buyingPrice) : 0;
            mlPerUnit = Number(variant.ml);
          } else if (item.customMl) {
            if (priceOverride === undefined || priceOverride <= 0) {
              throw new BadRequestException(
                `A selling price is required for a custom ml decant of "${product.name}".`,
              );
            }
            variantLabel = `${item.customMl}ml Custom Decant`;
            price = priceOverride;
            mlPerUnit = Number(item.customMl);
            // No unit stock decrement — a custom decant consumes liquid only.
          } else {
            if (product.stock < item.quantity) {
              throw new BadRequestException(
                `Insufficient stock for "${product.name}". Only ${product.stock} items left in stock.`,
              );
            }
            await tx.product.update({
              where: { id: product.id },
              data: { stock: { decrement: item.quantity } },
            });
            if (product.fullBottleMl) {
              mlPerUnit = Number(product.fullBottleMl);
            } else {
              const fullVariant = product.variants.find((v: any) => v.type === 'FULL');
              if (fullVariant?.ml) {
                mlPerUnit = Number(fullVariant.ml);
              } else {
                const activeLot = await tx.productLotItem.findFirst({
                  where: { productId: product.id, status: LotStatus.ACTIVE },
                  select: { bottleSizeMl: true },
                });
                mlPerUnit = activeLot?.bottleSizeMl ? Number(activeLot.bottleSizeMl) : 100;
              }
            }
          }

          const totalMlToDeduct = mlPerUnit * item.quantity;

          // Guard against silently under-fulfilling a brand-new item's ml deduction —
          // verify enough liquid actually exists across active/queued lots first.
          if (item.customMl) {
            const eligibleLots = await tx.productLotItem.findMany({
              where: {
                productId: product.id,
                remainingMl: { gt: 0 },
                status: { in: [LotStatus.ACTIVE, LotStatus.QUEUED] },
              },
              select: { remainingMl: true },
            });
            const availableMl = eligibleLots.reduce((sum, l) => sum + Number(l.remainingMl), 0);
            if (availableMl < totalMlToDeduct) {
              throw new BadRequestException(
                `Insufficient liquid stock for "${product.name}" custom ${item.customMl}ml decant. Required: ${totalMlToDeduct}ml, available: ${availableMl}ml.`,
              );
            }
          }

          const createdItem = await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: product.id,
              productName: product.name,
              categoryName: product.category.name,
              subCategoryName: product.subcategory?.name || null,
              variantId: item.variantId || null,
              variantLabel: variantLabel,
              quantity: item.quantity,
              price: price,
              buyingPrice: buyingPrice,
              mlDeducted: totalMlToDeduct,
            },
          });

          // Deduct liquid ML from lot(s) via FIFO prioritizing ACTIVE lot first
          await this.deductFifoStock(tx, product.id, totalMlToDeduct, createdItem.id);

          // For custom decants, replace the estimated buyingPrice with the exact
          // per-unit cost actually drawn from the lots FIFO just consumed.
          if (item.customMl) {
            const deductions = await tx.orderItemLotDeduction.findMany({
              where: { orderItemId: createdItem.id },
            });
            const realTotalCost = deductions.reduce((sum, d) => sum + Number(d.totalCost), 0);
            await tx.orderItem.update({
              where: { id: createdItem.id },
              data: { buyingPrice: realTotalCost / item.quantity },
            });
          }
        }

        // Calculate new subtotal
        const updatedOrderItems = await tx.orderItem.findMany({
          where: { orderId: order.id },
        });

        subtotal = 0;
        updatedOrderItems.forEach((item) => {
          subtotal += Number(item.price) * item.quantity;
        });
      }

      // 2. Resolve Coupon / Manual discount
      let discountApplied = Number(order.discountApplied);
      if (dto.discountValue !== undefined || dto.discountType !== undefined) {
        const type = dto.discountType !== undefined ? dto.discountType : 'FLAT';
        const value = dto.discountValue !== undefined ? dto.discountValue : 0;
        if (type === 'PERCENTAGE') {
          discountApplied = Math.min((subtotal * value) / 100, subtotal);
        } else {
          discountApplied = Math.min(value, subtotal);
        }
      } else if (dto.items && order.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: order.couponCode },
        });

        if (coupon && coupon.isActive && subtotal >= Number(coupon.minOrderAmount)) {
          if (coupon.discountType === CouponType.PERCENTAGE) {
            discountApplied = (subtotal * Number(coupon.discountValue)) / 100;
            if (coupon.maxDiscountAmount) {
              discountApplied = Math.min(discountApplied, Number(coupon.maxDiscountAmount));
            }
          } else if (coupon.discountType === CouponType.FLAT) {
            discountApplied = Number(coupon.discountValue);
          }
          discountApplied = Math.min(discountApplied, subtotal);
        } else {
          // If subtotal is lower than minOrderAmount now, remove discount
          discountApplied = 0;
        }
      } else if (dto.items) {
        // Clamp existing discount to the new subtotal if items changed
        discountApplied = Math.min(discountApplied, subtotal);
      }

      // 3. Resolve financials
      const deliveryCharge = dto.deliveryCharge !== undefined ? dto.deliveryCharge : Number(order.deliveryCharge);
      const amountPayable = Math.max(0, subtotal - discountApplied + deliveryCharge);
      const amountPaid = dto.amountPaid !== undefined ? dto.amountPaid : Number(order.amountPaid);
      const dueAmount = Math.max(0, amountPayable - amountPaid);

      // 4. Update the order
      return tx.order.update({
        where: { id },
        data: {
          customerName: dto.customerName !== undefined ? dto.customerName : order.customerName,
          customerPhone: dto.customerPhone !== undefined ? dto.customerPhone : order.customerPhone,
          customerEmail: dto.customerEmail !== undefined ? dto.customerEmail : order.customerEmail,
          shippingAddress: dto.shippingAddress !== undefined ? dto.shippingAddress : order.shippingAddress,
          source: dto.source !== undefined ? dto.source : order.source,
          notes: dto.notes !== undefined ? dto.notes : order.notes,
          paymentType: dto.paymentType !== undefined ? dto.paymentType : order.paymentType,
          paymentMethod: dto.paymentMethod !== undefined ? dto.paymentMethod : order.paymentMethod,
          bkashNumber: dto.bkashNumber !== undefined ? dto.bkashNumber : order.bkashNumber,
          mfsTxid: dto.mfsTxid !== undefined ? dto.mfsTxid : order.mfsTxid,
          trxId: dto.mfsTxid !== undefined ? dto.mfsTxid : order.trxId,
          createdAt: dto.createdAt !== undefined ? new Date(dto.createdAt) : order.createdAt,
          subtotal,
          discountApplied,
          deliveryCharge,
          amountPayable,
          amountPaid,
          dueAmount,
        },
        include: {
          orderItems: true,
        },
      });
    }, {
      maxWait: 10000,
      timeout: 30000,
    });

    return this.mapOrder(updated);
  }

  /**
   * Remove an order completely
   */
  async remove(id: string) {
    // Verify that the order exists
    await this.findOne(id);

    // Delete the order record from the database
    await this.prisma.order.delete({
      where: { id },
    });

    return { message: 'Order successfully deleted' };
  }



  /**
   * Create a new order manually (created by admin)
   */
  async create(dto: CreateAdminOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('No items provided for the order.');
    }

    // 1. Fetch product details
    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        category: true,
        subcategory: true,
        variants: true,
      },
    });

    const productsMap = new Map(products.map((p) => [p.id, p]));

    // 2. Validate products and stock levels
    const validatedItems = dto.items.map((item) => {
      const product = productsMap.get(item.productId);
      if (!product) {
        throw new NotFoundException(`Product with ID "${item.productId}" not found.`);
      }
      if (product.status === ProductStatus.DRAFT) {
        throw new BadRequestException(`Product "${product.name}" is currently unavailable.`);
      }

      if (item.variantId) {
        const variant = product.variants.find((v: any) => v.id === item.variantId);
        if (!variant) {
          throw new NotFoundException(`Variant not found for product "${product.name}".`);
        }
        if (variant.type === 'DECANT') {
          const remainingMl = Number(product.remainingMl || 0);
          const requiredMl = Number(variant.ml) * item.quantity;
          const hasEnoughLiquid = remainingMl >= requiredMl;
          const hasVariantStock = (variant.stock || 0) >= item.quantity;
          const hasMasterStock = (product.stock || 0) >= item.quantity;

          if (!hasEnoughLiquid && !hasVariantStock && !hasMasterStock) {
            throw new BadRequestException(
              `Insufficient liquid stock for "${product.name} ${variant.ml}ml". Required: ${requiredMl}ml, available: ${remainingMl}ml.`,
            );
          }
        } else {
          const availableStock = Math.max(variant.stock || 0, product.stock || 0);
          if (availableStock < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for "${product.name} ${variant.ml}ml". Only ${availableStock} items left in stock.`,
            );
          }
        }
        const defaultPrice = Number(variant.sellingPrice);
        const itemPrice = item.price !== undefined && item.price !== null ? Number(item.price) : defaultPrice;
        return { product, variant, customMl: undefined, quantity: item.quantity, price: itemPrice };
      }

      if (item.customMl) {
        if (item.price === undefined || item.price === null || item.price <= 0) {
          throw new BadRequestException(
            `A selling price is required for a custom ml decant of "${product.name}".`,
          );
        }
        const remainingMl = Number(product.remainingMl || 0);
        const requiredMl = Number(item.customMl) * item.quantity;
        if (remainingMl < requiredMl) {
          throw new BadRequestException(
            `Insufficient liquid stock for "${product.name}" custom ${item.customMl}ml decant. Required: ${requiredMl}ml, available: ${remainingMl}ml.`,
          );
        }
        return {
          product,
          variant: null,
          customMl: Number(item.customMl),
          quantity: item.quantity,
          price: Number(item.price),
        };
      }

      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${product.name}". Only ${product.stock} items left in stock.`,
        );
      }
      const defaultProductPrice = Number(product.sellingPrice);
      const itemProductPrice = item.price !== undefined && item.price !== null ? Number(item.price) : defaultProductPrice;
      return {
        product,
        variant: null,
        customMl: undefined,
        quantity: item.quantity,
        price: itemProductPrice,
      };
    });

    // 3. Financial calculations
    let subtotal = 0;
    validatedItems.forEach((item) => {
      subtotal += item.price * item.quantity;
    });

    const discountApplied = (() => {
      if (!dto.discountValue || dto.discountValue <= 0) return 0;
      if (dto.discountType === 'PERCENTAGE') {
        return Math.min((subtotal * dto.discountValue) / 100, subtotal);
      }
      return Math.min(dto.discountValue, subtotal); // FLAT
    })();

    const deliveryCharge = dto.deliveryCharge !== undefined ? dto.deliveryCharge : 60;
    const amountPayable = Math.max(0, subtotal - discountApplied + deliveryCharge);
    const paymentType = dto.paymentType || PaymentStatus.COD;
    const paymentMethod = dto.paymentMethod || PaymentMethod.CASH;

    let amountPaid: number;
    if (paymentType === PaymentStatus.PAID) {
      amountPaid = amountPayable; // fully settled
    } else if (paymentType === PaymentStatus.PARTIAL_PAID) {
      amountPaid = Math.min(dto.amountPaid ?? 0, amountPayable); // clamped
    } else {
      amountPaid = 0; // COD — nothing paid yet
    }

    const dueAmount = Math.max(0, amountPayable - amountPaid);

    // 4. Prisma transaction to write database records and decrement stocks
    const order = await this.prisma.$transaction(async (tx) => {
      // Deduct inventory stock levels
      for (const item of validatedItems) {
        if (item.variant) {
          if (item.variant.stock > 0) {
            await tx.productVariant.update({
              where: { id: item.variant.id },
              data: {
                stock: {
                  decrement: Math.min(item.variant.stock, item.quantity),
                },
              },
            });
          }
        } else if (item.customMl) {
          // Custom decant sales consume liquid only, not a physical unit — no stock change here.
        } else {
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

      // Generate unique ORD-ID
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

      // Create main Order record
      const newOrder = await tx.order.create({
        data: {
          id: generatedId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail || null,
          shippingAddress: dto.shippingAddress,
          status: OrderStatus.PENDING,
          paymentType,
          paymentMethod,
          source: dto.source,
          notes: dto.notes || null,
          bkashNumber: dto.bkashNumber || null,
          mfsTxid: dto.mfsTxid || null,
          trxId: dto.mfsTxid || null,
          subtotal,
          discountApplied,
          deliveryCharge,
          amountPayable,
          amountPaid,
          dueAmount,
          createdAt: dto.createdAt ? new Date(dto.createdAt) : undefined,
        },
      });

      // Create OrderItem records and deduct liquid stock via FIFO
      for (const item of validatedItems) {
        const price = item.price;
        const buyingPrice = item.variant ? (item.variant.buyingPrice ?? 0) : (item.product.buyingPrice ?? 0);
        const variantLabel = item.variant
          ? `${item.variant.ml}ml ${item.variant.type === 'DECANT' ? 'Decant' : 'Full Bottle'}`
          : item.customMl
          ? `${item.customMl}ml Custom Decant`
          : null;

        let mlPerUnit = 100;
        if (item.variant) {
          mlPerUnit = Number(item.variant.ml);
        } else if (item.customMl) {
          mlPerUnit = Number(item.customMl);
        } else if (item.product.fullBottleMl) {
          mlPerUnit = Number(item.product.fullBottleMl);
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
            productName: item.product.name,
            categoryName: item.product.category.name,
            subCategoryName: item.product.subcategory?.name || null,
            variantId: item.variant?.id || null,
            variantLabel: variantLabel,
            quantity: item.quantity,
            price: price,
            buyingPrice: buyingPrice,
            mlDeducted: totalMlToDeduct,
          },
        });

        // Deduct liquid from lots via FIFO
        await this.deductFifoStock(tx, item.product.id, totalMlToDeduct, createdItem.id);

        // For custom decants, replace the estimated buyingPrice with the exact
        // per-unit cost actually drawn from the lots FIFO just consumed.
        if (item.customMl) {
          const deductions = await tx.orderItemLotDeduction.findMany({
            where: { orderItemId: createdItem.id },
          });
          const realTotalCost = deductions.reduce((sum, d) => sum + Number(d.totalCost), 0);
          await tx.orderItem.update({
            where: { id: createdItem.id },
            data: { buyingPrice: realTotalCost / item.quantity },
          });
        }
      }

      return newOrder;
    }, {
      maxWait: 10000,
      timeout: 30000,
    });

    // 5. Fetch complete created order details
    const orderDetails = await this.prisma.order.findUnique({
      where: { id: order.id },
      include: {
        orderItems: true,
      },
    });

    return this.mapOrder(orderDetails);
  }
}
