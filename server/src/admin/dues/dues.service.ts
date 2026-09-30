import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CollectPaymentDto, DuesFilterDto } from './dto/dues.dto';
import { OrderStatus, PaymentStatus, PaymentMethod, Prisma } from '@prisma/client';

@Injectable()
export class DuesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get Dues overview: 3 KPI stats, Owed by Customer list, and Unpaid Sales list
   */
  async getDuesOverview(filter?: DuesFilterDto) {
    // 1. Fetch all non-cancelled orders with dueAmount > 0
    const baseWhere: Prisma.OrderWhereInput = {
      status: { not: OrderStatus.CANCELLED },
      dueAmount: { gt: 0 },
    };

    // Calculate overall KPIs across all active dues
    const allActiveDueOrders = await this.prisma.order.findMany({
      where: baseWhere,
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        dueAmount: true,
      },
    });

    const totalOutstanding = allActiveDueOrders.reduce(
      (acc, o) => acc + Number(o.dueAmount),
      0
    );
    const unpaidSalesCount = allActiveDueOrders.length;

    // Distinct customer count (by phone or normalized name)
    const uniqueCustomerKeys = new Set(
      allActiveDueOrders.map(
        (o) => o.customerPhone?.trim() || o.customerName.trim().toLowerCase()
      )
    );
    const customersOwingCount = uniqueCustomerKeys.size;

    // 2. Fetch detailed orders with relations for display, applying search/customer filter
    const queryWhere: Prisma.OrderWhereInput = {
      ...baseWhere,
      ...(filter?.customer
        ? {
            OR: [
              { customerName: { equals: filter.customer.trim(), mode: 'insensitive' } },
              { customerPhone: { equals: filter.customer.trim() } },
            ],
          }
        : {}),
      ...(filter?.search
        ? {
            OR: [
              { customerName: { contains: filter.search.trim(), mode: 'insensitive' } },
              { customerPhone: { contains: filter.search.trim() } },
              {
                orderItems: {
                  some: {
                    productName: { contains: filter.search.trim(), mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const orders = await this.prisma.order.findMany({
      where: queryWhere,
      include: {
        orderItems: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                brand: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 3. Aggregate "Owed by Customer"
    // We group by customerPhone (if present) or customerName
    const customerMap = new Map<
      string,
      {
        customerName: string;
        customerPhone: string | null;
        unpaidSales: number;
        totalOwed: number;
      }
    >();

    // We build the customer summary from allActiveDueOrders so the customer list
    // is comprehensive, or from orders if filtered
    const sourceForCustomerAggregation = filter?.search || filter?.customer ? orders : allActiveDueOrders;

    for (const ord of sourceForCustomerAggregation) {
      const key = ord.customerPhone?.trim() || ord.customerName.trim().toLowerCase();
      const existing = customerMap.get(key);
      const due = Number(ord.dueAmount);

      if (existing) {
        existing.unpaidSales += 1;
        existing.totalOwed = Math.round((existing.totalOwed + due) * 100) / 100;
      } else {
        customerMap.set(key, {
          customerName: ord.customerName.trim(),
          customerPhone: ord.customerPhone?.trim() || null,
          unpaidSales: 1,
          totalOwed: Math.round(due * 100) / 100,
        });
      }
    }

    const owedByCustomer = Array.from(customerMap.values()).sort(
      (a, b) => b.totalOwed - a.totalOwed
    );

    // 4. Map "Unpaid Sales"
    const unpaidSales = orders.map((order) => {
      // Primary perfume display (first item or summary)
      const primaryItem = order.orderItems[0];
      const perfumeName = primaryItem ? primaryItem.productName : 'General Order';
      const brandName = primaryItem?.product?.brand?.name || null;
      const additionalItemsCount = Math.max(0, order.orderItems.length - 1);

      return {
        id: order.id,
        date: order.createdAt,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        perfumeName,
        brandName,
        additionalItemsCount,
        items: order.orderItems.map((item) => ({
          id: item.id,
          productName: item.productName,
          brandName: item.product?.brand?.name || null,
          variantLabel: item.variantLabel,
          quantity: item.quantity,
          price: Number(item.price),
        })),
        amountPayable: Number(order.amountPayable),
        amountPaid: Number(order.amountPaid),
        dueAmount: Number(order.dueAmount),
        paymentType: order.paymentType,
        paymentMethod: order.paymentMethod,
        notes: order.notes,
      };
    });

    return {
      kpi: {
        totalOutstanding: Math.round(totalOutstanding * 100) / 100,
        unpaidSalesCount,
        customersOwingCount,
      },
      owedByCustomer,
      unpaidSales,
    };
  }

  /**
   * Collect full or partial payment against an order due
   */
  async collectDuePayment(dto: CollectPaymentDto) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: dto.orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order #${dto.orderId} not found`);
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Cannot collect payment on a cancelled order');
      }

      const currentDue = Number(order.dueAmount);
      if (currentDue <= 0.01) {
        throw new BadRequestException('This order is already fully paid');
      }

      const paymentAmount = Math.round(dto.amount * 100) / 100;
      if (paymentAmount > currentDue + 0.01) {
        throw new BadRequestException(
          `Payment amount (৳${paymentAmount}) exceeds outstanding due (৳${currentDue})`
        );
      }

      const newAmountPaid = Math.round((Number(order.amountPaid) + paymentAmount) * 100) / 100;
      const newDueAmount = Math.max(0, Math.round((currentDue - paymentAmount) * 100) / 100);

      // Determine updated payment status
      let newPaymentStatus: PaymentStatus = PaymentStatus.PARTIAL_PAID;
      if (newDueAmount <= 0.01) {
        newPaymentStatus = PaymentStatus.PAID;
      }

      // Format audit note
      const methodLabel = dto.paymentMethod || PaymentMethod.CASH;
      const dateStr = new Date().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      const noteAppend = `\n[Payment Collected: ৳${paymentAmount.toFixed(2)} via ${methodLabel} on ${dateStr}${
        dto.notes ? ` - Note: ${dto.notes.trim()}` : ''
      }]`;
      const updatedNotes = order.notes ? `${order.notes}${noteAppend}` : noteAppend.trim();

      const updated = await tx.order.update({
        where: { id: dto.orderId },
        data: {
          amountPaid: newAmountPaid,
          dueAmount: newDueAmount,
          paymentType: newPaymentStatus,
          ...(dto.paymentMethod ? { paymentMethod: dto.paymentMethod } : {}),
          notes: updatedNotes,
        },
      });

      return {
        success: true,
        orderId: updated.id,
        customerName: updated.customerName,
        amountCollected: paymentAmount,
        remainingDue: Number(updated.dueAmount),
        amountPaid: Number(updated.amountPaid),
        paymentType: updated.paymentType,
        message:
          newDueAmount <= 0.01
            ? `Order #${updated.id.slice(0, 8)} has been fully settled!`
            : `Collected ৳${paymentAmount.toFixed(2)}. Remaining due: ৳${newDueAmount.toFixed(2)}`,
      };
    });
  }
}
