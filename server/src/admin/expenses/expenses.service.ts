import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ExpenseType, LotStatus, Prisma } from '@prisma/client';
import { resolveUniqueLotNumber } from '../../common/utils/lot-number.util';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  private mapExpense(expense: any) {
    if (!expense) return expense;

    const mappedLotItems = expense.lotItems
      ? expense.lotItems
          .slice()
          .sort(
            (a: any, b: any) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
          )
          .map((li: any) => ({
            ...li,
            initialTotalMl: li.initialTotalMl ? Number(li.initialTotalMl) : 0,
            remainingMl: li.remainingMl ? Number(li.remainingMl) : 0,
            unitBuyingPrice: li.unitBuyingPrice ? Number(li.unitBuyingPrice) : 0,
            totalCost: li.totalCost ? Number(li.totalCost) : 0,
            costPerMl: li.costPerMl ? Number(li.costPerMl) : 0,
          }))
      : [];

    let aggregateStatus: LotStatus = LotStatus.PENDING;
    if (mappedLotItems.length > 0) {
      if (mappedLotItems.some((li: any) => li.status === LotStatus.PENDING)) {
        aggregateStatus = LotStatus.PENDING;
      } else if (mappedLotItems.some((li: any) => li.status === LotStatus.ACTIVE)) {
        aggregateStatus = LotStatus.ACTIVE;
      } else if (mappedLotItems.every((li: any) => li.status === LotStatus.QUEUED)) {
        aggregateStatus = LotStatus.QUEUED;
      } else {
        aggregateStatus = mappedLotItems[0].status;
      }
    }

    return {
      ...expense,
      logisticsCost: expense.logisticsCost ? Number(expense.logisticsCost) : 0,
      totalAmount: expense.totalAmount ? Number(expense.totalAmount) : 0,
      items: expense.items
        ? expense.items.map((item: any) => ({
            ...item,
            unitPrice: item.unitPrice ? Number(item.unitPrice) : 0,
            totalPrice: item.totalPrice ? Number(item.totalPrice) : 0,
          }))
        : undefined,
      lotItems: mappedLotItems,
      // Consolidated lot representation for admin expenses UI
      productLot:
        mappedLotItems.length > 0
          ? {
              id: mappedLotItems[0].id,
              lotNumber: mappedLotItems[0].lotNumber,
              title: mappedLotItems[0].title,
              supplier: mappedLotItems[0].supplier,
              status: aggregateStatus,
              items: mappedLotItems,
            }
          : null,
    };
  }

  async create(dto: CreateExpenseDto) {
    const logisticsCost = dto.logisticsCost ?? 0;
    
    // Calculate totals for each item
    const itemData = dto.items.map((item) => {
      const totalPrice = Number(item.unitPrice) * Number(item.quantity);
      return {
        name: item.name || null,
        size: item.size || null,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        source: item.source || null,
        totalPrice,
      };
    });

    const itemsSubtotal = itemData.reduce((acc, item) => acc + item.totalPrice, 0);
    const totalAmount = itemsSubtotal + Number(logisticsCost);
    const purchaseDate = dto.date ? new Date(dto.date) : new Date();

    // Save atomic transaction
    const expense = await this.prisma.$transaction(async (tx) => {
      const newExpense = await tx.expense.create({
        data: {
          type: dto.type,
          category: dto.category !== undefined ? dto.category : null,
          costType: dto.costType !== undefined ? dto.costType : 'Variable',
          paidBy: (dto as any).paidBy !== undefined ? (dto as any).paidBy : null,
          date: purchaseDate,
          logisticsCost,
          totalAmount,
          note: dto.note || null,
          items: {
            create: itemData,
          },
        },
        include: {
          items: true,
        },
      });

      // If PRODUCT type, automatically create pending ProductLotItem(s)
      if (dto.type === ExpenseType.PRODUCT) {
        // Resolve product IDs for items
        const lotItemCreates: any[] = [];
        for (const it of dto.items) {
          let resolvedProductId = it.productId;
          if (!resolvedProductId && it.name) {
            const found = await tx.product.findFirst({
              where: { name: { equals: it.name.trim(), mode: 'insensitive' } },
            });
            if (found) resolvedProductId = found.id;
          }

          if (resolvedProductId) {
            const bottleSizeMl = it.bottleSizeMl || 100;
            const qty = Number(it.quantity) || 1;
            const unitPrice = Number(it.unitPrice) || 0;
            const totalMl = bottleSizeMl * qty;
            const costPerMl = bottleSizeMl > 0 ? unitPrice / bottleSizeMl : 0;

            lotItemCreates.push({
              lotNumber: it.lotNumber,
              productId: resolvedProductId,
              bottleSizeMl,
              initialQuantity: qty,
              remainingQuantity: qty,
              initialTotalMl: totalMl,
              remainingMl: totalMl,
              unitBuyingPrice: unitPrice,
              totalCost: unitPrice * qty,
              costPerMl,
              status: LotStatus.PENDING,
            });
          }
        }

        if (lotItemCreates.length > 0) {
          for (let i = 0; i < lotItemCreates.length; i++) {
            const item = lotItemCreates[i];
            // The client generates the number so it matches what it displayed;
            // fall back to the same format for API callers that omit it.
            const lotNumber = await resolveUniqueLotNumber(
              (value) =>
                tx.productLotItem.findUnique({
                  where: { lotNumber: value },
                  select: { id: true },
                }),
              item.lotNumber,
              purchaseDate,
            );

            await tx.productLotItem.create({
              data: {
                lotNumber,
                title: dto.lotTitle || `Lot ${lotNumber}`,
                purchaseDate,
                supplier: dto.supplier || dto.items[0]?.source || null,
                note: dto.note || null,
                expenseId: newExpense.id,
                productId: item.productId,
                bottleSizeMl: item.bottleSizeMl,
                initialQuantity: item.initialQuantity,
                remainingQuantity: item.remainingQuantity,
                initialTotalMl: item.initialTotalMl,
                remainingMl: item.remainingMl,
                unitBuyingPrice: item.unitBuyingPrice,
                totalCost: item.totalCost,
                costPerMl: item.costPerMl,
                status: LotStatus.PENDING,
              },
            });
          }
        }
      }

      return tx.expense.findUnique({
        where: { id: newExpense.id },
        include: {
          items: true,
          lotItems: {
            include: { product: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    });

    const mapped = this.mapExpense(expense);

    // If this is a Decant loss or Marketing expense with perfume specified, deduct the specified ml from product inventory
    const isDeductibleCategory =
      dto.category === 'Decant loss' || dto.category === 'Marketing';
    const lossProductId = dto.productId || dto.items[0]?.productId;
    const lossMl =
      dto.lostMl ||
      dto.items[0]?.bottleSizeMl ||
      (dto.items[0]?.size ? parseFloat(dto.items[0].size) : 0);

    if (
      isDeductibleCategory &&
      lossProductId &&
      lossMl > 0
    ) {
      await this.deductPerfumeLossMl(lossProductId, lossMl);
    }

    return mapped;
  }

  async findAll(options: { type?: ExpenseType }) {
    const where: any = {};
    if (options.type) {
      where.type = options.type;
    }

    const expenses = await this.prisma.expense.findMany({
      where,
      include: {
        items: true,
        lotItems: {
          include: { product: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: {
        date: 'desc',
      },
    });

    return expenses.map((expense) => this.mapExpense(expense));
  }

  async findOne(id: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: {
        items: true,
        lotItems: {
          include: { product: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!expense) {
      throw new NotFoundException(`Expense record with ID "${id}" not found`);
    }

    return this.mapExpense(expense);
  }

  /**
   * Confirm ALL pending lot items for an expense consignment & credit inventory stock
   */
  async confirmExpenseLots(expenseId: string, confirmedBy: string = 'Admin') {
    const expense = await this.prisma.expense.findUnique({
      where: { id: expenseId },
      include: {
        lotItems: {
          include: { product: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${expenseId}" not found`);
    }

    const pendingLots = expense.lotItems.filter(
      (li) => li.status === LotStatus.PENDING,
    );

    if (pendingLots.length === 0) {
      throw new BadRequestException(
        `All lot items for this expense consignment are already confirmed.`,
      );
    }

    await this.prisma.$transaction(
      async (tx) => {
        for (const lotItem of pendingLots) {
          const product = await tx.product.findUnique({
            where: { id: lotItem.productId },
          });

          if (!product) continue;

          const additionalMl = Number(lotItem.initialTotalMl);
          const additionalQty = lotItem.initialQuantity;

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
          await tx.productLotItem.update({
            where: { id: lotItem.id },
            data: {
              status: newStatus,
              confirmedAt: new Date(),
              confirmedBy,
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
            productUpdateData.activeLotItemId = lotItem.id;
            productUpdateData.buyingPrice = lotItem.unitBuyingPrice;
            // NOTE: Selling price and regular price are NOT touched!
          }

          await tx.product.update({
            where: { id: product.id },
            data: productUpdateData,
          });

          // 3. If it became active, synchronize decants buying prices without touching selling price!
          if (shouldBecomeActive) {
            await this.syncProductDecantPrices(
              tx,
              product.id,
              Number(lotItem.costPerMl),
            );
          }
        }
      },
      {
        maxWait: 15000,
        timeout: 45000,
      },
    );

    return this.findOne(expenseId);
  }

  async remove(id: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: { lotItems: true },
    });

    if (!expense) {
      throw new NotFoundException(`Expense record with ID "${id}" not found`);
    }

    // If there are pending lot items associated with this expense, clean them up
    if (expense.lotItems && expense.lotItems.length > 0) {
      const pendingLotIds = expense.lotItems
        .filter((l) => l.status === LotStatus.PENDING)
        .map((l) => l.id);

      if (pendingLotIds.length > 0) {
        await this.prisma.productLotItem.deleteMany({
          where: { id: { in: pendingLotIds } },
        });
      }
    }

    await this.prisma.expense.delete({
      where: { id },
    });

    return { success: true, message: 'Expense record deleted successfully' };
  }

  private async deductPerfumeLossMl(productId: string, lostMl: number) {
    if (!productId || lostMl <= 0) return;

    try {
      // 1. Get product
      const product = await this.prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, activeLotItemId: true, remainingMl: true, profitMargin: true },
      });
      if (!product) return;

      // 2. Fetch eligible lots with remainingMl > 0
      const lotItems = await this.prisma.productLotItem.findMany({
        where: {
          productId,
          remainingMl: { gt: 0 },
          status: { in: [LotStatus.ACTIVE, LotStatus.QUEUED] },
        },
        orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
      });

      const activeLot = lotItems.find(
        (item) => item.id === product.activeLotItemId || item.status === LotStatus.ACTIVE,
      );
      const queuedLots = lotItems.filter((item) => item.id !== activeLot?.id);
      const prioritizedLots = activeLot ? [activeLot, ...queuedLots] : queuedLots;

      let mlStillNeeded = lostMl;

      for (const item of prioritizedLots) {
        if (mlStillNeeded <= 0) break;
        const currentMl = Number(item.remainingMl);
        const takeMl = Math.min(currentMl, mlStillNeeded);
        const remainingAfter = currentMl - takeMl;
        const isExhausted = remainingAfter <= 0;

        await this.prisma.productLotItem.update({
          where: { id: item.id },
          data: {
            remainingMl: remainingAfter,
            status: isExhausted ? LotStatus.CONSUMED : item.status,
          },
        });

        mlStillNeeded -= takeMl;

        // If active lot was exhausted, promote next lot to ACTIVE
        if (isExhausted && (item.status === LotStatus.ACTIVE || item.id === product.activeLotItemId)) {
          const nextActive = await this.prisma.productLotItem.findFirst({
            where: {
              productId,
              remainingMl: { gt: 0 },
              status: LotStatus.QUEUED,
              id: { not: item.id },
            },
            orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
          });

          if (nextActive) {
            await this.prisma.productLotItem.update({
              where: { id: nextActive.id },
              data: { status: LotStatus.ACTIVE },
            });

            const newBuyingPrice = Number(nextActive.unitBuyingPrice) || 0;
            const currentProfitMargin = product.profitMargin ? Number(product.profitMargin) : 0;
            const newSellingPrice = Math.round(newBuyingPrice * (1 + currentProfitMargin / 100));
            const newRegularPrice = newSellingPrice + 300;

            await this.prisma.product.update({
              where: { id: productId },
              data: {
                activeLotItemId: nextActive.id,
                buyingPrice: newBuyingPrice,
                sellingPrice: newSellingPrice,
                regularPrice: newRegularPrice,
              },
            });

            await this.syncProductDecantPrices(
              this.prisma,
              productId,
              Number(nextActive.costPerMl),
            );
          } else {
            await this.prisma.product.update({
              where: { id: productId },
              data: { activeLotItemId: null },
            });
          }
        }
      }

      // 3. Decrement master product remainingMl
      const newRemainingMl = Math.max(0, Number(product.remainingMl || 0) - lostMl);

      // 4. Update all variant stocks to match new remainingMl
      const allVariants = await this.prisma.productVariant.findMany({
        where: { productId },
      });
      let calculatedFullStock: number | null = null;
      for (const v of allVariants) {
        if (v.type === 'DECANT' && v.ml > 0) {
          const newStock = Math.floor(newRemainingMl / v.ml);
          await this.prisma.productVariant.update({
            where: { id: v.id },
            data: { stock: newStock },
          });
        } else if (v.type === 'FULL' && v.ml > 0) {
          calculatedFullStock = Math.floor(newRemainingMl / v.ml);
          await this.prisma.productVariant.update({
            where: { id: v.id },
            data: { stock: calculatedFullStock },
          });
        }
      }

      await this.prisma.product.update({
        where: { id: productId },
        data: {
          remainingMl: newRemainingMl,
          ...(calculatedFullStock !== null ? { stock: calculatedFullStock } : {}),
        },
      });
    } catch (err) {
      console.error('Failed to deduct perfume loss ML:', productId, err);
    }
  }

  private async syncProductDecantPrices(
    client: Prisma.TransactionClient | PrismaService,
    productId: string,
    costPerMl: number,
  ) {
    try {
      const variants = await client.productVariant.findMany({
        where: { productId, type: 'DECANT' },
      });
      if (variants.length === 0) return;

      const decantConfigs = await client.decantConfig.findMany({
        where: { isActive: true },
      });
      const configMap = new Map(decantConfigs.map((c) => [c.ml, c]));

      for (const v of variants) {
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
          await client.productVariant.update({
            where: { id: v.id },
            data: {
              buyingPrice: calculatedBuyingPrice,
              bottlePrice,
            },
          });
        } else {
          // Only if decant is uninitialized (selling price is 0) do we initialize it
          const sellingPrice = Math.ceil(
            juiceCost + (juiceCost * profitMargin) / 100 + bottlePrice,
          );
          const regularPrice = Math.ceil(sellingPrice * 1.15);

          await client.productVariant.update({
            where: { id: v.id },
            data: {
              buyingPrice: calculatedBuyingPrice,
              sellingPrice,
              regularPrice,
              bottlePrice,
              profitMargin,
            },
          });
        }
      }
    } catch (err) {
      console.error('Error syncing decant prices for product:', productId, err);
    }
  }

  async update(id: string, dto: UpdateExpenseDto) {
    const existing = await this.prisma.expense.findUnique({
      where: { id },
      include: {
        items: true,
        lotItems: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Expense with ID ${id} not found.`);
    }

    const logisticsCost = dto.logisticsCost !== undefined ? dto.logisticsCost : Number(existing.logisticsCost);
    let itemsToProcess = dto.items;
    
    // If no items provided in update, retain existing items for total calculation
    if (!itemsToProcess) {
       itemsToProcess = existing.items.map(i => ({
         id: i.id,
         name: i.name || undefined,
         size: i.size || undefined,
         unitPrice: Number(i.unitPrice),
         quantity: i.quantity,
         source: i.source || undefined,
       }));
    }

    const itemData = itemsToProcess.map((item) => {
      const unitPrice = Number(item.unitPrice);
      const quantity = Number(item.quantity);
      const totalPrice = unitPrice * quantity;
      return {
        id: item.id, // optional
        name: item.name || null,
        productId: item.productId || null,
        bottleSizeMl: item.bottleSizeMl ? Number(item.bottleSizeMl) : null,
        size: item.size || null,
        unitPrice,
        quantity,
        source: item.source || null,
        totalPrice,
        // Only used if this item turns out to need a brand-new stock lot.
        lotNumber: item.lotNumber || null,
      };
    });

    const itemsSubtotal = itemData.reduce((acc, item) => acc + item.totalPrice, 0);
    const totalAmount = itemsSubtotal + Number(logisticsCost);

    // Pre-resolve product IDs for all items in a single query
    const namesToResolve = itemData
      .filter((i) => !i.productId && i.name)
      .map((i) => i.name!.trim());

    if (namesToResolve.length > 0) {
      const matchedProducts = await this.prisma.product.findMany({
        where: {
          OR: namesToResolve.map((n) => ({
            name: { equals: n, mode: 'insensitive' },
          })),
        },
        select: { id: true, name: true },
      });
      const productMapByName = new Map<string, string>();
      matchedProducts.forEach((p) => {
        productMapByName.set(p.name.toLowerCase().trim(), p.id);
      });

      itemData.forEach((item) => {
        if (!item.productId && item.name) {
          item.productId = productMapByName.get(item.name.toLowerCase().trim()) || null;
        }
      });
    }

    // Also match with existing lot items if still missing productId
    if (existing.lotItems && existing.lotItems.length > 0) {
      itemData.forEach((item) => {
        if (!item.productId && item.name) {
          const matchedLi = existing.lotItems.find(
            (li) => li.product?.name?.toLowerCase().trim() === item.name?.toLowerCase().trim(),
          );
          if (matchedLi) {
            item.productId = matchedLi.productId;
          }
        }
      });
    }

    // 1. Delete removed expense items
    const incomingIds = itemData.filter((i) => i.id).map((i) => i.id);
    const itemsToDelete = existing.items.filter((i) => !incomingIds.includes(i.id));

    if (itemsToDelete.length > 0) {
      await this.prisma.expenseItem.deleteMany({
        where: { id: { in: itemsToDelete.map((i) => i.id) } },
      });
    }

    // 2. Upsert expense items
    const existingItemIds = new Set(existing.items.map((i) => i.id));
    const itemsToCreate: any[] = [];
    for (const item of itemData) {
      if (item.id && existingItemIds.has(item.id)) {
        await this.prisma.expenseItem.update({
          where: { id: item.id },
          data: {
            name: item.name,
            size: item.size,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            source: item.source,
            totalPrice: item.totalPrice,
          },
        });
      } else {
        itemsToCreate.push({
          expenseId: id,
          name: item.name,
          size: item.size,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          source: item.source,
          totalPrice: item.totalPrice,
        });
      }
    }

    if (itemsToCreate.length > 0) {
      await this.prisma.expenseItem.createMany({
        data: itemsToCreate,
      });
    }

    // 3. If linked lot items exist, update lot header metadata
    if (existing.lotItems && existing.lotItems.length > 0) {
      const lotHeaderUpdate: any = {};
      if (dto.lotTitle !== undefined) {
        lotHeaderUpdate.title = dto.lotTitle.trim() || `Lot ${existing.lotItems[0].lotNumber}`;
      }
      if (dto.supplier !== undefined) {
        lotHeaderUpdate.supplier = dto.supplier;
      }
      if (dto.date) {
        lotHeaderUpdate.purchaseDate = new Date(dto.date);
      }
      if (dto.note !== undefined) {
        lotHeaderUpdate.note = dto.note;
      }

      if (Object.keys(lotHeaderUpdate).length > 0) {
        await this.prisma.productLotItem.updateMany({
          where: { expenseId: id },
          data: lotHeaderUpdate,
        });
      }

      // 4. Update individual lot items
      const activeProductsToSync: { productId: string; unitPrice: number; costPerMl: number }[] = [];

      if (dto.items && dto.items.length > 0) {
        for (const item of itemData) {
          const resolvedProductId = item.productId;

          if (resolvedProductId) {
            const lotItem = existing.lotItems.find(
              (li) => li.productId === resolvedProductId,
            );

            const bottleSizeMl = item.bottleSizeMl || lotItem?.bottleSizeMl || 100;
            const qty = Number(item.quantity) || 1;
            const unitPrice = Number(item.unitPrice) || 0;
            const costPerMl = bottleSizeMl > 0 ? unitPrice / bottleSizeMl : 0;
            const totalCost = unitPrice * qty;

            if (lotItem) {
              const isPending = lotItem.status === LotStatus.PENDING;
              const updateData: any = {
                bottleSizeMl,
                unitBuyingPrice: unitPrice,
                totalCost,
                costPerMl,
              };

              if (isPending) {
                const totalMl = bottleSizeMl * qty;
                updateData.initialQuantity = qty;
                updateData.remainingQuantity = qty;
                updateData.initialTotalMl = totalMl;
                updateData.remainingMl = totalMl;
              }

              await this.prisma.productLotItem.update({
                where: { id: lotItem.id },
                data: updateData,
              });

              if (lotItem.status === LotStatus.ACTIVE) {
                activeProductsToSync.push({
                  productId: resolvedProductId,
                  unitPrice,
                  costPerMl,
                });
              }
            } else {
              const totalMl = bottleSizeMl * qty;
              const lotPurchaseDate = dto.date ? new Date(dto.date) : new Date();
              const lotNumber = await resolveUniqueLotNumber(
                (value) =>
                  this.prisma.productLotItem.findUnique({
                    where: { lotNumber: value },
                    select: { id: true },
                  }),
                item.lotNumber,
                lotPurchaseDate,
              );

              await this.prisma.productLotItem.create({
                data: {
                  lotNumber,
                  title: dto.lotTitle || `Lot ${lotNumber}`,
                  purchaseDate: dto.date ? new Date(dto.date) : new Date(),
                  supplier: dto.supplier || item.source || null,
                  note: dto.note || null,
                  expenseId: id,
                  productId: resolvedProductId,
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
              });
            }
          }
        }
      }

      // Safe, non-blocking decant price sync for active lots
      for (const sync of activeProductsToSync) {
        try {
          await this.prisma.product.update({
            where: { id: sync.productId },
            data: { buyingPrice: sync.unitPrice },
          });
          await this.syncProductDecantPrices(
            this.prisma,
            sync.productId,
            sync.costPerMl,
          );
        } catch (e) {
          console.error('Failed to sync decant prices for product:', sync.productId, e);
        }
      }
    }

    // 5. Update parent expense
    const updated = await this.prisma.expense.update({
      where: { id },
      data: {
        type: dto.type !== undefined ? dto.type : existing.type,
        category: dto.category !== undefined ? dto.category : existing.category,
        costType: dto.costType !== undefined ? dto.costType : existing.costType,
        paidBy: (dto as any).paidBy !== undefined ? (dto as any).paidBy : existing.paidBy,
        date: dto.date ? new Date(dto.date) : existing.date,
        logisticsCost,
        totalAmount,
        note: dto.note !== undefined ? dto.note : existing.note,
      },
      include: {
        items: true,
        lotItems: {
          include: { product: true },
        },
      },
    });

    // If Decant loss or Marketing, check if additional stock deduction is needed
    const isNowDeductible =
      (dto.category ?? existing.category) === 'Decant loss' ||
      (dto.category ?? existing.category) === 'Marketing';
    const wasDeductible =
      existing.category === 'Decant loss' ||
      existing.category === 'Marketing';

    const perfumeMatch = existing.note?.match(/\[PerfumeId:\s*([^\]]+)\]/i);
    const mlMatch = existing.note?.match(/\[LostMl:\s*([^\]]+)\]/i);

    const lossProductId =
      dto.productId ||
      (dto.items?.[0] as any)?.productId ||
      (perfumeMatch ? perfumeMatch[1].trim() : undefined);

    const oldLostMl = mlMatch
      ? parseFloat(mlMatch[1])
      : existing.items?.[0]?.size
      ? parseFloat(existing.items[0].size) || 0
      : 0;

    const newLostMl =
      dto.lostMl !== undefined
        ? Number(dto.lostMl)
        : (dto.items?.[0] as any)?.bottleSizeMl !== undefined
        ? Number((dto.items?.[0] as any).bottleSizeMl)
        : oldLostMl;

    if (lossProductId && isNowDeductible) {
      if (!wasDeductible && newLostMl > 0) {
        await this.deductPerfumeLossMl(lossProductId, newLostMl);
      } else if (wasDeductible) {
        const diff = newLostMl - oldLostMl;
        if (diff > 0) {
          await this.deductPerfumeLossMl(lossProductId, diff);
        }
      }
    }

    return this.mapExpense(updated);
  }
}
