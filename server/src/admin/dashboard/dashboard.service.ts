import { Injectable } from '@nestjs/common';
import { LotStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    // Run all queries in parallel for maximum performance
    const [
      totalOrders,
      totalRevenue,
      totalProducts,
      totalCustomers,
      recentOrders,
      lowStockItems,
      reviewCount,
      faqCount,
      brandCount,
      categoryCount,
    ] = await Promise.all([
      // Total orders
      this.prisma.order.count(),

      // Total revenue (sum of subtotal - discountApplied for non-cancelled orders)
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { subtotal: true, discountApplied: true },
      }),

      // Total products (non-draft)
      this.prisma.product.count(),

      // Total customers
      this.prisma.user.count({
        where: { role: 'CUSTOMER' },
      }),

      // Recent 5 orders sorted by newest first
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          customerName: true,
          amountPayable: true,
          status: true,
          createdAt: true,
        },
      }),

      // Low stock: products where stock <= 5, sorted by lowest stock first
      this.prisma.product.findMany({
        where: {
          stock: { lte: 5 },
        },
        orderBy: { stock: 'asc' },
        take: 8,
        select: {
          id: true,
          name: true,
          stock: true,
          unit: true,
          variants: {
            select: { ml: true },
            orderBy: { ml: 'asc' },
            take: 1,
          },
        },
      }),

      // Reviews count
      this.prisma.review.count(),

      // FAQs count
      this.prisma.faq.count(),

      // Brands count
      this.prisma.brand.count(),

      // Parent categories count (no parentId = top-level)
      this.prisma.category.count({ where: { parentId: null } }),
    ]);

    return {
      stats: {
        totalOrders,
        totalRevenue:
          Number(totalRevenue._sum.subtotal ?? 0) -
          Number(totalRevenue._sum.discountApplied ?? 0),
        totalProducts,
        totalCustomers,
      },
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        customerName: o.customerName,
        total: Number(o.amountPayable),
        status: o.status,
        createdAt: o.createdAt,
      })),
      lowStock: lowStockItems.map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        unit: p.unit,
        firstVariantMl: p.variants[0]?.ml ?? null,
      })),
      contentCounts: {
        reviews: reviewCount,
        faqs: faqCount,
        brands: brandCount,
        categories: categoryCount,
      },
    };
  }

  async getFinancialStats(
    optionsOrPeriod?:
      | 'daily'
      | 'weekly'
      | 'monthly'
      | 'yearly'
      | 'all'
      | 'custom'
      | {
          period?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom';
          startDate?: string;
          endDate?: string;
        },
  ) {
    const options =
      typeof optionsOrPeriod === 'string'
        ? { period: optionsOrPeriod }
        : optionsOrPeriod || { period: 'monthly' };

    const period = options.period || 'monthly';
    const now = new Date();
    let periodStart: Date;
    let periodEnd: Date | undefined = undefined;
    let priorPeriodStart: Date;
    let chartWindowStart: Date;
    let buckets: Array<{ name: string; dateKey: string; start: Date; end: Date }> = [];

    if (options.startDate || options.endDate || period === 'custom') {
      const startStr = options.startDate
        ? (options.startDate.includes('T') ? options.startDate : `${options.startDate}T00:00:00.000Z`)
        : null;
      const endStr = options.endDate
        ? (options.endDate.includes('T') ? options.endDate : `${options.endDate}T23:59:59.999Z`)
        : null;

      let parsedStart: Date;
      let parsedEnd: Date | undefined;

      if (startStr && endStr) {
        parsedStart = new Date(startStr);
        parsedEnd = new Date(endStr);
      } else if (startStr && !endStr) {
        parsedStart = new Date(startStr);
        parsedEnd = new Date(`${now.toISOString().split('T')[0]}T23:59:59.999Z`);
      } else if (!startStr && endStr) {
        parsedStart = new Date(0);
        parsedEnd = new Date(endStr);
      } else {
        // period === 'custom' with no dates provided -> fall back to all time
        parsedStart = new Date(0);
        parsedEnd = undefined;
      }

      if (isNaN(parsedStart.getTime())) parsedStart = new Date(0);
      if (parsedEnd && isNaN(parsedEnd.getTime())) parsedEnd = new Date();

      if (parsedEnd && parsedStart > parsedEnd) {
        const temp = parsedStart;
        parsedStart = parsedEnd;
        parsedEnd = temp;
      }

      periodStart = parsedStart;
      periodEnd = parsedEnd;

      const durationMs = periodEnd
        ? periodEnd.getTime() - periodStart.getTime()
        : now.getTime() - periodStart.getTime();
      const durationDays = Math.max(1, Math.round(durationMs / (24 * 60 * 60 * 1000)));
      priorPeriodStart = new Date(periodStart.getTime() - durationMs);
      chartWindowStart = periodStart;

      const effectiveEnd = periodEnd || new Date();
      if (durationDays <= 14) {
        buckets = [];
        const cur = new Date(periodStart);
        while (cur <= effectiveEnd) {
          const bStart = new Date(cur);
          bStart.setHours(0, 0, 0, 0);
          const bEnd = new Date(cur);
          bEnd.setHours(23, 59, 59, 999);
          buckets.push({
            name: bStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            dateKey: bStart.toISOString().split('T')[0],
            start: bStart,
            end: bEnd > effectiveEnd ? effectiveEnd : bEnd,
          });
          cur.setDate(cur.getDate() + 1);
        }
      } else {
        const bucketCount = Math.min(12, Math.max(4, durationDays));
        const stepMs = durationMs / bucketCount;
        buckets = [];
        for (let i = 0; i < bucketCount; i++) {
          const bStart = new Date(periodStart.getTime() + i * stepMs);
          const bEnd = new Date(periodStart.getTime() + (i + 1) * stepMs);
          buckets.push({
            name: bStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            dateKey: bStart.toISOString().split('T')[0],
            start: bStart,
            end: bEnd > effectiveEnd ? effectiveEnd : bEnd,
          });
        }
      }
    } else if (period === 'daily') {
      // Snapshot: Today
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      priorPeriodStart = new Date(periodStart.getTime() - 24 * 60 * 60 * 1000);
      chartWindowStart = new Date(periodStart.getTime() - 6 * 24 * 60 * 60 * 1000);

      buckets = [];
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(periodStart.getTime() - i * 24 * 60 * 60 * 1000);
        const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
        buckets.push({
          name: dayNames[d.getDay()],
          dateKey: d.toISOString().split('T')[0],
          start: d,
          end: dayEnd,
        });
      }
    } else if (period === 'weekly') {
      // Snapshot: This week (last 7 days)
      periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      priorPeriodStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      chartWindowStart = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);

      buckets = [];
      for (let i = 3; i >= 0; i--) {
        const wStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
        const wEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
        buckets.push({
          name: `Week ${4 - i}`,
          dateKey: wStart.toISOString().split('T')[0],
          start: wStart,
          end: wEnd,
        });
      }
    } else if (period === 'yearly') {
      // Snapshot: This year (Jan 1)
      periodStart = new Date(now.getFullYear(), 0, 1);
      priorPeriodStart = new Date(now.getFullYear() - 1, 0, 1);
      chartWindowStart = new Date(now.getFullYear() - 4, 0, 1);

      buckets = [];
      const currentYear = now.getFullYear();
      for (let y = currentYear - 4; y <= currentYear; y++) {
        const yStart = new Date(y, 0, 1);
        const yEnd = new Date(y, 11, 31, 23, 59, 59, 999);
        buckets.push({
          name: `${y}`,
          dateKey: `${y}`,
          start: yStart,
          end: yEnd,
        });
      }
    } else if (period === 'all') {
      periodStart = new Date(0);
      priorPeriodStart = new Date(0);
      chartWindowStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

      buckets = [];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      for (let i = 11; i >= 0; i--) {
        const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mEnd = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0, 23, 59, 59, 999);
        buckets.push({
          name: monthNames[mDate.getMonth()],
          dateKey: `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, '0')}`,
          start: mDate,
          end: mEnd,
        });
      }
    } else {
      // monthly (default)
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      priorPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      chartWindowStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

      buckets = [];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      for (let i = 11; i >= 0; i--) {
        const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mEnd = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0, 23, 59, 59, 999);
        buckets.push({
          name: monthNames[mDate.getMonth()],
          dateKey: `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, '0')}`,
          start: mDate,
          end: mEnd,
        });
      }
    }

    const periodDateFilter: any = periodEnd
      ? { gte: periodStart, lte: periodEnd }
      : { gte: periodStart };

    const periodExpenseDateFilter: any = periodEnd
      ? { gte: periodStart, lte: periodEnd }
      : { gte: periodStart };

    const chartDateFilter: any = periodEnd
      ? { gte: chartWindowStart, lte: periodEnd }
      : { gte: chartWindowStart };

    const [
      periodRevenueResult,
      periodOrders,
      periodOperatingExpensesResult,
      periodOneTimeExpensesResult,
      periodConfirmedLogisticsResult,
      lifetimeRevenueResult,
      lifetimeOperatingExpensesResult,
      priorRevenueResult,
      historicalOrders,
      currentPeriodItems,
      priorPeriodItems,
      lotItems,
      variantsWithStock,
      paidOrders,
      partnerCapitalResult,
      loansResult,
      loanRepaymentsResult,
      lifetimeProductExpenses,
      lifetimeStandaloneLots,
      courierChargesResult,
    ] = await Promise.all([
      // 1. Period revenue
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' }, createdAt: periodDateFilter },
        _sum: { subtotal: true, discountApplied: true },
      }),

      // 2. Period orders with items (for accurate net profit calculation)
      this.prisma.order.findMany({
        where: { status: { not: 'CANCELLED' }, createdAt: periodDateFilter },
        select: {
          subtotal: true,
          discountApplied: true,
          orderItems: {
            select: { buyingPrice: true, quantity: true },
          },
        },
      }),

      // 3. Period operating expenses (non-product)
      this.prisma.expense.aggregate({
        where: { type: { not: 'PRODUCT' }, date: periodExpenseDateFilter },
        _sum: { totalAmount: true },
      }),

      // 3a. Period one-time operating expenses (non-product)
      this.prisma.expense.aggregate({
        where: {
          type: { not: 'PRODUCT' },
          costType: 'One-time',
          date: periodExpenseDateFilter,
        },
        _sum: { totalAmount: true },
      }),

      // 3b. Period confirmed product logistics expenses
      this.prisma.expense.findMany({
        where: {
          type: 'PRODUCT',
          date: periodExpenseDateFilter,
          lotItems: {
            some: {
              status: { not: 'PENDING' },
            },
          },
        },
        select: { logisticsCost: true },
      }),

      // 4. Lifetime revenue
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { subtotal: true, discountApplied: true },
      }),

      // 5. Lifetime operating expenses (non-product)
      this.prisma.expense.aggregate({
        where: { type: { not: 'PRODUCT' } },
        _sum: { totalAmount: true },
      }),

      // 6. Prior period revenue (for insights)
      this.prisma.order.aggregate({
        where: {
          status: { not: 'CANCELLED' },
          createdAt: { gte: priorPeriodStart, lt: periodStart },
        },
        _sum: { subtotal: true, discountApplied: true },
      }),

      // 7. Historical orders for time-series chartData
      this.prisma.order.findMany({
        where: { status: { not: 'CANCELLED' }, createdAt: chartDateFilter },
        select: {
          createdAt: true,
          subtotal: true,
          discountApplied: true,
          orderItems: {
            select: { buyingPrice: true, quantity: true },
          },
        },
      }),

      // 8. Current period items (for top products & top category)
      this.prisma.orderItem.findMany({
        where: { order: { status: { not: 'CANCELLED' }, createdAt: periodDateFilter } },
        select: {
          productId: true,
          productName: true,
          price: true,
          quantity: true,
          product: {
            select: {
              category: { select: { name: true } },
            },
          },
          order: {
            select: {
              subtotal: true,
              discountApplied: true,
            },
          },
        },
      }),
      // 9. Prior period items (for product growth calculation)
      this.prisma.orderItem.findMany({
        where: {
          order: {
            status: { not: 'CANCELLED' },
            createdAt: { gte: priorPeriodStart, lt: periodStart },
          },
        },
        select: { productId: true, quantity: true },
      }),
      // 10. Remaining liquid lots for inventory valuation (confirmed lots only)
      this.prisma.productLotItem.findMany({
        where: { status: { not: LotStatus.PENDING } },
        select: { remainingMl: true, costPerMl: true },
      }),
      // 11. Variant bottle stock for inventory valuation
      this.prisma.productVariant.findMany({
        where: { stock: { gt: 0 } },
        select: { stock: true, buyingPrice: true },
      }),
      // 12. Lifetime paid orders for cash-on-hand calculation
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { amountPaid: true },
      }),
      // 13. Partner capital
      this.prisma.partnerContribution.aggregate({
        _sum: { amount: true },
      }),
      // 14. Loans borrowed
      this.prisma.loan.aggregate({
        _sum: { principal: true },
      }),
      // 15. Loan repayments
      this.prisma.loanRepayment.aggregate({
        _sum: { amount: true },
      }),
      // 16. Lifetime product expenses with lot statuses
      this.prisma.expense.findMany({
        where: { type: 'PRODUCT' },
        include: {
          lotItems: {
            select: { status: true, totalCost: true },
          },
        },
      }),
      // 17. Lifetime standalone lots (confirmed only)
      this.prisma.productLotItem.aggregate({
        where: { expenseId: null, status: { not: 'PENDING' } },
        _sum: { totalCost: true },
      }),
      // 18. Lifetime delivery charges on active orders (courier charges outflow for Option A)
      this.prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { deliveryCharge: true },
      }),
    ]);

    // Calculate COGS and profits
    const cogs = periodOrders.reduce((sum, order) => {
      const itemCost = order.orderItems.reduce((itemSum, item) => {
        const buying = Number(item.buyingPrice ?? 0);
        return itemSum + buying * item.quantity;
      }, 0);
      return sum + itemCost;
    }, 0);

    const totalRevenue =
      Number(periodRevenueResult._sum.subtotal ?? 0) -
      Number(periodRevenueResult._sum.discountApplied ?? 0);

    const periodLogistics = periodConfirmedLogisticsResult.reduce(
      (sum, e) => sum + Number(e.logisticsCost || 0),
      0,
    );
    const expenses =
      Math.round(
        (Number(periodOperatingExpensesResult._sum.totalAmount ?? 0) + periodLogistics) * 100,
      ) / 100;
    const oneTimeExpenses =
      Math.round(Number(periodOneTimeExpensesResult._sum.totalAmount ?? 0) * 100) / 100;
    const variableExpenses = Math.max(0, Math.round((expenses - oneTimeExpenses) * 100) / 100);
    const lifetimeExpenses = Number(lifetimeOperatingExpensesResult._sum.totalAmount ?? 0);
    const lifetimeRevenue =
      Number(lifetimeRevenueResult._sum.subtotal ?? 0) -
      Number(lifetimeRevenueResult._sum.discountApplied ?? 0);
    const overallProfit = lifetimeRevenue - lifetimeExpenses;

    const grossProfit = Math.round((totalRevenue - cogs) * 100) / 100;
    const netProfit = Math.round((grossProfit - expenses) * 100) / 100;
    const netMargin =
      totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0;

    // Inventory value at cost: liquid lots + bottle variant stock
    const liquidVal = lotItems.reduce(
      (acc, l) => acc + Number(l.remainingMl || 0) * Number(l.costPerMl || 0),
      0,
    );
    const variantVal = variantsWithStock.reduce(
      (acc, v) => acc + (v.stock || 0) * Number(v.buyingPrice || 0),
      0,
    );
    const inventoryValueAtCost = Math.round((liquidVal + variantVal) * 100) / 100;

    // Compute True Cash on Hand: Cash In - Cash Out
    let lifetimeProductExpensesTotal = 0;
    for (const exp of lifetimeProductExpenses) {
      if (exp.lotItems.length === 0) {
        lifetimeProductExpensesTotal += Number(exp.totalAmount || 0);
      } else {
        const confirmedLots = exp.lotItems.filter((l) => l.status !== 'PENDING');
        if (confirmedLots.length > 0) {
          if (confirmedLots.length === exp.lotItems.length) {
            lifetimeProductExpensesTotal += Number(exp.totalAmount || 0);
          } else {
            const confirmedCost = confirmedLots.reduce(
              (sum, l) => sum + Number(l.totalCost || 0),
              0,
            );
            lifetimeProductExpensesTotal += confirmedCost + Number(exp.logisticsCost || 0);
          }
        }
      }
    }

    const lifetimeInventoryPurchased =
      lifetimeProductExpensesTotal + Number(lifetimeStandaloneLots._sum.totalCost || 0);
    const partnerCapital = Number(partnerCapitalResult._sum.amount || 0);
    const borrowed = Number(loansResult._sum.principal || 0);
    const salesCollected = Number(paidOrders._sum.amountPaid || 0);
    const loanRepayments = Number(loanRepaymentsResult._sum.amount || 0);
    const lifetimeOperating = Number(lifetimeOperatingExpensesResult._sum.totalAmount || 0);
    const courierCharges = Number(courierChargesResult._sum.deliveryCharge || 0);

    const totalCashIn = partnerCapital + borrowed + salesCollected;
    const totalCashOut =
      lifetimeInventoryPurchased + lifetimeOperating + loanRepayments + courierCharges;
    const cashOnHand = Math.round((totalCashIn - totalCashOut) * 100) / 100;

    const priorRevenue =
      Number(priorRevenueResult._sum.subtotal ?? 0) -
      Number(priorRevenueResult._sum.discountApplied ?? 0);

    // Build Chart Data (Time-series zero-filled)
    const chartData = buckets.map((bucket) => {
      let sales = 0;
      let revenue = 0;
      let profitVal = 0;

      for (const order of historicalOrders) {
        const oDate = new Date(order.createdAt);
        if (oDate >= bucket.start && oDate <= bucket.end) {
          sales += 1;
          const subtotal = Number(order.subtotal ?? 0);
          const discount = Number(order.discountApplied ?? 0);
          const netRev = subtotal - discount;
          revenue += netRev;

          const itemCost = order.orderItems.reduce((sum, item) => {
            return sum + Number(item.buyingPrice ?? 0) * item.quantity;
          }, 0);
          profitVal += netRev - itemCost;
        }
      }

      return {
        name: bucket.name,
        dateKey: bucket.dateKey,
        sales,
        revenue: Math.round(revenue),
        profit: Math.round(profitVal),
      };
    });

    // Build Top Products & Category insights
    const categoryRevenueMap: Record<string, number> = {};
    const productMap: Record<
      string,
      {
        id: string;
        name: string;
        categoryName: string;
        salesCount: number;
        revenue: number;
      }
    > = {};

    for (const item of currentPeriodItems) {
      const cat = item.product?.category?.name ?? 'Perfumes';

      // Compute net revenue per item taking order-level discounts into account
      const orderSubtotal = Number(item.order?.subtotal ?? 0);
      const orderDiscount = Number(item.order?.discountApplied ?? 0);
      const netRatio =
        orderSubtotal > 0 ? Math.max(0, (orderSubtotal - orderDiscount) / orderSubtotal) : 1;

      const itemGross = Number(item.price) * item.quantity;
      const itemNetRevenue = itemGross * netRatio;

      categoryRevenueMap[cat] = (categoryRevenueMap[cat] || 0) + itemNetRevenue;

      const pId = item.productId || item.productName || 'unknown';

      if (!productMap[pId]) {
        productMap[pId] = {
          id: pId,
          name: item.productName,
          categoryName: cat,
          salesCount: 0,
          revenue: 0,
        };
      }
      productMap[pId].salesCount += item.quantity;
      productMap[pId].revenue += itemNetRevenue;
    }

    // Determine top category
    let topCategory = 'Perfumes';
    let maxCatRev = -1;
    for (const [cat, rev] of Object.entries(categoryRevenueMap)) {
      if (rev > maxCatRev) {
        maxCatRev = rev;
        topCategory = cat;
      }
    }

    // Revenue growth rate & insight text
    let revenueGrowthRate = 0;
    if (priorRevenue > 0) {
      revenueGrowthRate = Math.round(((totalRevenue - priorRevenue) / priorRevenue) * 100);
    } else if (totalRevenue > 0) {
      revenueGrowthRate = 100;
    }

    const trend: 'up' | 'down' | 'neutral' =
      revenueGrowthRate > 0 ? 'up' : revenueGrowthRate < 0 ? 'down' : 'neutral';

    let insightMessage = '';
    if (revenueGrowthRate >= 0) {
      insightMessage = `Your revenue has increased by ${revenueGrowthRate}% compared to the previous period. High performance in ${topCategory} is driving this growth.`;
    } else {
      insightMessage = `Your revenue is down by ${Math.abs(revenueGrowthRate)}% compared to the previous period. ${topCategory} remains your top performing category.`;
    }

    // Map top products with growth percentage
    const priorProductMap: Record<string, number> = {};
    for (const item of priorPeriodItems) {
      const pId = item.productId || 'unknown';
      priorProductMap[pId] = (priorProductMap[pId] || 0) + item.quantity;
    }

    const topProducts = Object.values(productMap)
      .map((prod) => {
        const priorQty = priorProductMap[prod.id] ?? 0;
        let growthPercentage: number | null = null;
        if (priorQty > 0) {
          growthPercentage = Math.round(((prod.salesCount - priorQty) / priorQty) * 100);
        }
        return {
          ...prod,
          revenue: Math.round(prod.revenue),
          growthPercentage,
        };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalRevenue,
      cogs: Math.round(cogs * 100) / 100,
      grossProfit,
      profit: grossProfit, // backwards compatibility
      expenses,
      oneTimeExpenses,
      variableExpenses,
      lifetimeExpenses,
      overallProfit,
      netProfit,
      netMargin,
      inventoryValueAtCost,
      cashOnHand,
      chartData,
      topProducts,
      insights: {
        revenueGrowthRate,
        trend,
        topCategory,
        insightMessage,
      },
    };
  }

  /**
   * Profit by Perfume: Grouped product-level analysis of ML sold, revenue, COGS, profit, and margin %
   */
  async getPerfumeProfitability(options: {
    period?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom';
    startDate?: string;
    endDate?: string;
    search?: string;
    sortBy?: 'profit' | 'margin' | 'revenue' | 'mlSold' | 'cost';
    sortOrder?: 'asc' | 'desc';
  }) {
    const period = options.period || 'monthly';
    const search = (options.search || '').trim().toLowerCase();
    const sortBy = options.sortBy || 'profit';
    const sortOrder = options.sortOrder || 'desc';

    const now = new Date();
    let periodStart: Date | undefined;
    let periodEnd: Date | undefined;

    if (options.startDate || options.endDate || period === 'custom') {
      const startStr = options.startDate
        ? (options.startDate.includes('T') ? options.startDate : `${options.startDate}T00:00:00.000Z`)
        : null;
      const endStr = options.endDate
        ? (options.endDate.includes('T') ? options.endDate : `${options.endDate}T23:59:59.999Z`)
        : null;

      let parsedStart: Date;
      let parsedEnd: Date | undefined;

      if (startStr && endStr) {
        parsedStart = new Date(startStr);
        parsedEnd = new Date(endStr);
      } else if (startStr && !endStr) {
        parsedStart = new Date(startStr);
        parsedEnd = new Date(`${now.toISOString().split('T')[0]}T23:59:59.999Z`);
      } else if (!startStr && endStr) {
        parsedStart = new Date(0);
        parsedEnd = new Date(endStr);
      } else {
        parsedStart = new Date(0);
        parsedEnd = undefined;
      }

      if (isNaN(parsedStart.getTime())) parsedStart = new Date(0);
      if (parsedEnd && isNaN(parsedEnd.getTime())) parsedEnd = new Date();

      if (parsedEnd && parsedStart > parsedEnd) {
        const temp = parsedStart;
        parsedStart = parsedEnd;
        parsedEnd = temp;
      }

      periodStart = parsedStart;
      periodEnd = parsedEnd;
    } else if (period === 'daily') {
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'weekly') {
      const day = now.getDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
    } else if (period === 'yearly') {
      periodStart = new Date(now.getFullYear(), 0, 1);
    } else if (period === 'monthly') {
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      // 'all'
      periodStart = undefined;
    }

    const dateFilter: any = {};
    if (periodStart) dateFilter.gte = periodStart;
    if (periodEnd) dateFilter.lte = periodEnd;

    const orderItems = await this.prisma.orderItem.findMany({
      where: {
        order: {
          status: { not: 'CANCELLED' },
          ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
        },
      },
      include: {
        order: {
          select: {
            subtotal: true,
            discountApplied: true,
            createdAt: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            images: true,
            brand: {
              select: { name: true },
            },
            category: {
              select: { name: true },
            },
          },
        },
      },
    });

    const perfumeMap: Record<
      string,
      {
        id: string;
        name: string;
        brand: string | null;
        category: string | null;
        image: string | null;
        mlSold: number;
        revenue: number;
        cost: number;
        salesCount: number;
      }
    > = {};

    for (const item of orderItems) {
      const pId = item.productId || item.productName || 'unknown';
      const pName = item.product?.name || item.productName || 'Unknown Perfume';
      const pBrand = item.product?.brand?.name || null;
      const pCat = item.product?.category?.name || item.categoryName || 'Perfumes';
      const pImage = item.product?.images?.[0] || null;

      if (!perfumeMap[pId]) {
        perfumeMap[pId] = {
          id: pId,
          name: pName,
          brand: pBrand,
          category: pCat,
          image: pImage,
          mlSold: 0,
          revenue: 0,
          cost: 0,
          salesCount: 0,
        };
      }

      const orderSubtotal = Number(item.order?.subtotal ?? 0);
      const orderDiscount = Number(item.order?.discountApplied ?? 0);
      const netRatio =
        orderSubtotal > 0 ? Math.max(0, (orderSubtotal - orderDiscount) / orderSubtotal) : 1;

      const itemGross = Number(item.price) * item.quantity;
      const itemNetRevenue = itemGross * netRatio;
      const itemCost = Number(item.buyingPrice ?? 0) * item.quantity;
      const mlDeducted = Number(item.mlDeducted ?? 0);

      perfumeMap[pId].salesCount += item.quantity;
      perfumeMap[pId].mlSold += mlDeducted;
      perfumeMap[pId].revenue += itemNetRevenue;
      perfumeMap[pId].cost += itemCost;
    }

    let list = Object.values(perfumeMap).map((p) => {
      const profit = Math.round((p.revenue - p.cost) * 100) / 100;
      const margin =
        p.revenue > 0 ? Math.round(((p.revenue - p.cost) / p.revenue) * 1000) / 10 : 0;
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        image: p.image,
        mlSold: Math.round(p.mlSold * 100) / 100,
        revenue: Math.round(p.revenue * 100) / 100,
        cost: Math.round(p.cost * 100) / 100,
        profit,
        margin,
        salesCount: p.salesCount,
      };
    });

    // Filter by search (case-insensitive across name, brand, and category)
    if (search) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          (item.brand && item.brand.toLowerCase().includes(search)) ||
          (item.category && item.category.toLowerCase().includes(search)),
      );
    }

    // Multi-column sorting
    list.sort((a, b) => {
      let diff = 0;
      if (sortBy === 'margin') {
        diff = a.margin - b.margin;
      } else if (sortBy === 'revenue') {
        diff = a.revenue - b.revenue;
      } else if (sortBy === 'mlSold') {
        diff = a.mlSold - b.mlSold;
      } else if (sortBy === 'cost') {
        diff = a.cost - b.cost;
      } else {
        // 'profit' default
        diff = a.profit - b.profit;
      }
      return sortOrder === 'asc' ? diff : -diff;
    });

    // Calculate summary highlights across the list
    let topProfitItem: { name: string; profit: number } | null = null;
    let highestMarginItem: { name: string; margin: number } | null = null;
    let topVolumeItem: { name: string; mlSold: number } | null = null;
    let totalMlSold = 0;

    for (const item of list) {
      totalMlSold += item.mlSold;
      if (!topProfitItem || item.profit > topProfitItem.profit) {
        topProfitItem = { name: item.name, profit: item.profit };
      }
      if (
        item.revenue > 0 &&
        (!highestMarginItem || item.margin > highestMarginItem.margin)
      ) {
        highestMarginItem = { name: item.name, margin: item.margin };
      }
      if (!topVolumeItem || item.mlSold > topVolumeItem.mlSold) {
        topVolumeItem = { name: item.name, mlSold: item.mlSold };
      }
    }

    return {
      items: list,
      summary: {
        topProfitItem,
        highestMarginItem,
        topVolumeItem,
        totalMlSold: Math.round(totalMlSold * 100) / 100,
        totalPerfumesCount: list.length,
      },
    };
  }
}
