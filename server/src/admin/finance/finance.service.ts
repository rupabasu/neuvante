import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePartnerContributionDto,
  UpdatePartnerContributionDto,
  SetPartnerSharesDto,
  CreateLoanDto,
  UpdateLoanDto,
  CreateLoanRepaymentDto,
} from './dto/finance.dto';
import { LoanStatus, PaymentSource } from '@prisma/client';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. CASH FLOW STATEMENT & CASH ON HAND
  // ─────────────────────────────────────────────────────────────────────────────

  async getCashFlow(period: 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly' = 'all') {
    const now = new Date();
    let periodStart: Date | undefined;

    if (period === 'daily') {
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'weekly') {
      const day = now.getDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
    } else if (period === 'monthly') {
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'yearly') {
      periodStart = new Date(now.getFullYear(), 0, 1);
    } else {
      periodStart = undefined;
    }

    const dateFilter = periodStart ? { createdAt: { gte: periodStart } } : {};
    const dateFieldFilter = periodStart ? { date: { gte: periodStart } } : {};

    const [
      contributionsResult,
      loansResult,
      ordersResult,
      operatingExpensesResult,
      productExpensesResult,
      lotPurchasesResult,
      repaymentsResult,
      courierChargesResult,
    ] = await Promise.all([
      // Cash In 1: Partner Capital
      this.prisma.partnerContribution.aggregate({
        where: dateFieldFilter,
        _sum: { amount: true },
      }),
      // Cash In 2: Borrowed (Loans taken)
      this.prisma.loan.aggregate({
        where: dateFieldFilter,
        _sum: { principal: true },
      }),
      // Cash In 3: Sales Collected (Only paid orders)
      this.prisma.order.aggregate({
        where: {
          status: { not: 'CANCELLED' },
          ...dateFilter,
        },
        _sum: { amountPaid: true },
      }),
      // Cash Out 1: Operating Expenses (bottles, stickers, boxes, overhead)
      this.prisma.expense.aggregate({
        where: {
          type: { not: 'PRODUCT' },
          ...dateFieldFilter,
        },
        _sum: { totalAmount: true },
      }),
      // Cash Out 2a: Product Expenses (Inventory logged via Expense with type PRODUCT)
      this.prisma.expense.findMany({
        where: {
          type: 'PRODUCT',
          ...dateFieldFilter,
        },
        include: {
          lotItems: {
            select: {
              id: true,
              status: true,
              totalCost: true,
            },
          },
        },
      }),
      // Cash Out 2b: Direct Lot purchases not linked to an expense (must be confirmed)
      this.prisma.productLotItem.aggregate({
        where: {
          expenseId: null,
          status: { not: 'PENDING' },
          ...(periodStart ? { purchaseDate: { gte: periodStart } } : {}),
        },
        _sum: { totalCost: true },
      }),
      // Cash Out 3: Loan Repayments
      this.prisma.loanRepayment.aggregate({
        where: dateFieldFilter,
        _sum: { amount: true },
      }),
      // Cash Out 4: Courier Delivery Charges (Option A: Outflow)
      this.prisma.order.aggregate({
        where: {
          status: { not: 'CANCELLED' },
          ...dateFilter,
        },
        _sum: { deliveryCharge: true },
      }),
    ]);

    const partnerCapital = Number(contributionsResult._sum.amount || 0);
    const borrowed = Number(loansResult._sum.principal || 0);
    const salesCollected = Number(ordersResult._sum.amountPaid || 0);
    const totalIn = Math.round((partnerCapital + borrowed + salesCollected) * 100) / 100;

    const operatingExpenses = Number(operatingExpensesResult._sum.totalAmount || 0);

    let productExpensesTotal = 0;
    for (const exp of productExpensesResult) {
      if (exp.lotItems.length === 0) {
        // Direct manual expense with no attached lot items
        productExpensesTotal += Number(exp.totalAmount || 0);
      } else {
        // Must only deduct after confirmation! A pending lot must NEVER deduct money from cash
        const confirmedLots = exp.lotItems.filter((l) => l.status !== 'PENDING');
        if (confirmedLots.length > 0) {
          if (confirmedLots.length === exp.lotItems.length) {
            // All lot items confirmed -> deduct full totalAmount (which includes logisticsCost)
            productExpensesTotal += Number(exp.totalAmount || 0);
          } else {
            // Partial items confirmed -> deduct confirmed item costs + logisticsCost paid during confirmation
            const confirmedCost = confirmedLots.reduce(
              (sum, l) => sum + Number(l.totalCost || 0),
              0,
            );
            productExpensesTotal += confirmedCost + Number(exp.logisticsCost || 0);
          }
        }
      }
    }

    const inventoryPurchased =
      Math.round(
        (productExpensesTotal + Number(lotPurchasesResult._sum.totalCost || 0)) * 100,
      ) / 100;
    const loanRepayments = Number(repaymentsResult._sum.amount || 0);
    const courierCharges = Number(courierChargesResult._sum.deliveryCharge || 0);
    const totalOut =
      Math.round(
        (inventoryPurchased + operatingExpenses + loanRepayments + courierCharges) * 100,
      ) / 100;

    const cashOnHand = Math.round((totalIn - totalOut) * 100) / 100;

    return {
      cashIn: {
        partnerCapital,
        borrowed,
        salesCollected,
        totalIn,
      },
      cashOut: {
        inventoryPurchased,
        expenses: operatingExpenses,
        loanRepayments,
        courierCharges,
        totalOut,
      },
      cashOnHand,
      period,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. PARTNER CONTRIBUTIONS (CAPITAL)
  // ─────────────────────────────────────────────────────────────────────────────

  async getPartnerContributions(partnerName?: string) {
    const where = partnerName ? { partnerName: { equals: partnerName, mode: 'insensitive' as const } } : {};
    const contributions = await this.prisma.partnerContribution.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    const totalCapital = contributions.reduce((acc, c) => acc + Number(c.amount), 0);

    return {
      totalCapital: Math.round(totalCapital * 100) / 100,
      contributions: contributions.map((c) => ({
        id: c.id,
        partnerName: c.partnerName,
        amount: Number(c.amount),
        date: c.date,
        note: c.note,
        createdAt: c.createdAt,
      })),
    };
  }

  async createPartnerContribution(dto: CreatePartnerContributionDto) {
    const trimmedName = dto.partnerName.trim();

    // Find or create Partner profile
    let partner = await this.prisma.partner.findUnique({
      where: { name: trimmedName },
    });

    if (!partner) {
      partner = await this.prisma.partner.create({
        data: {
          name: trimmedName,
          profitSharePercentage:
            dto.profitSharePercentage !== undefined ? dto.profitSharePercentage : null,
        },
      });
    } else if (dto.profitSharePercentage !== undefined) {
      partner = await this.prisma.partner.update({
        where: { id: partner.id },
        data: { profitSharePercentage: dto.profitSharePercentage },
      });
    }

    const record = await this.prisma.partnerContribution.create({
      data: {
        partnerId: partner.id,
        partnerName: trimmedName,
        amount: dto.amount,
        date: dto.date ? new Date(dto.date) : new Date(),
        note: dto.note?.trim() || null,
      },
    });

    return {
      id: record.id,
      partnerId: record.partnerId,
      partnerName: record.partnerName,
      amount: Number(record.amount),
      date: record.date,
      note: record.note,
      profitSharePercentage: partner.profitSharePercentage
        ? Number(partner.profitSharePercentage)
        : null,
      createdAt: record.createdAt,
    };
  }

  async updatePartnerContribution(id: string, dto: UpdatePartnerContributionDto) {
    const exists = await this.prisma.partnerContribution.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException(`Partner contribution #${id} not found`);

    const trimmedName = dto.partnerName ? dto.partnerName.trim() : exists.partnerName;

    let partner = await this.prisma.partner.findUnique({
      where: { name: trimmedName },
    });

    if (!partner && dto.partnerName) {
      partner = await this.prisma.partner.create({
        data: {
          name: trimmedName,
          profitSharePercentage:
            dto.profitSharePercentage !== undefined ? dto.profitSharePercentage : null,
        },
      });
    } else if (partner && dto.profitSharePercentage !== undefined) {
      partner = await this.prisma.partner.update({
        where: { id: partner.id },
        data: { profitSharePercentage: dto.profitSharePercentage },
      });
    }

    const updated = await this.prisma.partnerContribution.update({
      where: { id },
      data: {
        ...(dto.partnerName ? { partnerName: trimmedName, partnerId: partner?.id } : {}),
        ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
        ...(dto.date ? { date: new Date(dto.date) } : {}),
        ...(dto.note !== undefined ? { note: dto.note?.trim() || null } : {}),
      },
    });

    return {
      id: updated.id,
      partnerId: updated.partnerId,
      partnerName: updated.partnerName,
      amount: Number(updated.amount),
      date: updated.date,
      note: updated.note,
      createdAt: updated.createdAt,
    };
  }

  async deletePartnerContribution(id: string) {
    const exists = await this.prisma.partnerContribution.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException(`Partner contribution #${id} not found`);
    await this.prisma.partnerContribution.delete({ where: { id } });
    return { success: true, message: 'Contribution deleted successfully' };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. PROFIT SPLIT (DYNAMIC OR CONFIGURED SHARE)
  // ─────────────────────────────────────────────────────────────────────────────

  async getProfitSplit(period: 'all' | 'monthly' | 'yearly' = 'all') {
    // 1. Fetch all contributions and partner profiles
    const [contributions, partnerProfiles] = await Promise.all([
      this.prisma.partnerContribution.findMany(),
      this.prisma.partner.findMany(),
    ]);

    const totalCapital = contributions.reduce((acc, c) => acc + Number(c.amount), 0);

    // Group invested by partner
    const partnerInvestedMap: Record<string, number> = {};
    for (const c of contributions) {
      const p = c.partnerName.trim();
      partnerInvestedMap[p] = (partnerInvestedMap[p] || 0) + Number(c.amount);
    }

    // Profile lookup map
    const partnerProfileMap = new Map<string, (typeof partnerProfiles)[0]>();
    for (const p of partnerProfiles) {
      partnerProfileMap.set(p.name.trim().toLowerCase(), p);
    }

    // 2. Fetch company net profit to date
    const now = new Date();
    let periodStart: Date | undefined;
    if (period === 'monthly') {
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'yearly') {
      periodStart = new Date(now.getFullYear(), 0, 1);
    } else {
      periodStart = undefined;
    }

    const [orders, operatingExpensesResult, confirmedProductExpenses] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          status: { not: 'CANCELLED' },
          ...(periodStart ? { createdAt: { gte: periodStart } } : {}),
        },
        select: {
          subtotal: true,
          discountApplied: true,
          orderItems: {
            select: { buyingPrice: true, quantity: true },
          },
        },
      }),
      this.prisma.expense.aggregate({
        where: {
          type: { not: 'PRODUCT' },
          ...(periodStart ? { date: { gte: periodStart } } : {}),
        },
        _sum: { totalAmount: true },
      }),
      this.prisma.expense.findMany({
        where: {
          type: 'PRODUCT',
          lotItems: {
            some: {
              status: { not: 'PENDING' },
            },
          },
          ...(periodStart ? { date: { gte: periodStart } } : {}),
        },
        select: {
          logisticsCost: true,
        },
      }),
    ]);

    let totalRevenue = 0;
    let totalCogs = 0;
    for (const o of orders) {
      const subtotal = Number(o.subtotal ?? 0);
      const discount = Number(o.discountApplied ?? 0);
      totalRevenue += subtotal - discount;

      for (const item of o.orderItems) {
        totalCogs += Number(item.buyingPrice ?? 0) * item.quantity;
      }
    }

    const confirmedLogistics = confirmedProductExpenses.reduce(
      (sum, e) => sum + Number(e.logisticsCost || 0),
      0,
    );

    const grossProfit = totalRevenue - totalCogs;
    const totalExpenses =
      Number(operatingExpensesResult._sum.totalAmount || 0) + confirmedLogistics;
    const netProfitToDate = Math.round((grossProfit - totalExpenses) * 100) / 100;

    // 3. Collect all distinct partners
    const allPartnerNames = new Set<string>([
      ...Object.keys(partnerInvestedMap),
      ...partnerProfiles.map((p) => p.name.trim()),
    ]);

    const partners = Array.from(allPartnerNames).map((partnerName) => {
      const invested = partnerInvestedMap[partnerName] || 0;
      const profile = partnerProfileMap.get(partnerName.toLowerCase());

      const isCustomShare =
        profile?.profitSharePercentage !== null && profile?.profitSharePercentage !== undefined;

      // Profit share is always custom set by admin; never fall back to capital ratio
      const sharePercentage = isCustomShare
        ? Number(profile.profitSharePercentage)
        : 0;

      const profitShare = Math.round(((sharePercentage / 100) * netProfitToDate) * 100) / 100;

      return {
        partnerName,
        invested: Math.round(invested * 100) / 100,
        sharePercentage,
        isCustomShare,
        profitShare,
      };
    });

    // Sort by invested descending, then by share percentage
    partners.sort((a, b) => b.invested - a.invested || b.sharePercentage - a.sharePercentage);

    return {
      totalCapital: Math.round(totalCapital * 100) / 100,
      netProfitToDate,
      period,
      partners,
    };
  }

  /**
   * Save configured profit share percentages for partners
   */
  async setPartnerShares(dto: SetPartnerSharesDto) {
    await this.prisma.$transaction(async (tx) => {
      for (const item of dto.shares) {
        const trimmedName = item.partnerName.trim();
        await tx.partner.upsert({
          where: { name: trimmedName },
          create: {
            name: trimmedName,
            profitSharePercentage: item.profitSharePercentage,
          },
          update: {
            profitSharePercentage: item.profitSharePercentage,
          },
        });
      }
    });

    return this.getProfitSplit();
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. LOANS (DEBT & LIABILITIES)
  // ─────────────────────────────────────────────────────────────────────────────

  async getLoans(statusFilter?: LoanStatus) {
    const loans = await this.prisma.loan.findMany({
      include: {
        repayments: {
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { date: 'desc' },
    });

    const mapped = loans.map((loan) => {
      const principal = Number(loan.principal);
      const repaid = loan.repayments.reduce((acc, r) => acc + Number(r.amount), 0);
      const outstanding = Math.max(0, Math.round((principal - repaid) * 100) / 100);

      // Compute dynamic status
      let status: LoanStatus = LoanStatus.ACTIVE;
      if (outstanding <= 0.01) {
        status = LoanStatus.SETTLED;
      } else if (repaid > 0) {
        status = LoanStatus.PARTIALLY_PAID;
      }

      return {
        id: loan.id,
        lenderName: loan.lenderName,
        principal,
        repaid: Math.round(repaid * 100) / 100,
        outstanding,
        status,
        date: loan.date,
        note: loan.note,
        createdAt: loan.createdAt,
        repaymentCount: loan.repayments.length,
      };
    });

    const filtered = statusFilter ? mapped.filter((l) => l.status === statusFilter) : mapped;

    const totalPrincipal = mapped.reduce((acc, l) => acc + l.principal, 0);
    const totalRepaid = mapped.reduce((acc, l) => acc + l.repaid, 0);
    const totalOutstanding = mapped.reduce((acc, l) => acc + l.outstanding, 0);

    return {
      totalPrincipal: Math.round(totalPrincipal * 100) / 100,
      totalRepaid: Math.round(totalRepaid * 100) / 100,
      totalOutstanding: Math.round(totalOutstanding * 100) / 100,
      loans: filtered,
    };
  }

  async createLoan(dto: CreateLoanDto) {
    const loan = await this.prisma.loan.create({
      data: {
        lenderName: dto.lenderName.trim(),
        principal: dto.principal,
        date: dto.date ? new Date(dto.date) : new Date(),
        status: LoanStatus.ACTIVE,
        note: dto.note?.trim() || null,
      },
    });

    return {
      id: loan.id,
      lenderName: loan.lenderName,
      principal: Number(loan.principal),
      repaid: 0,
      outstanding: Number(loan.principal),
      status: loan.status,
      date: loan.date,
      note: loan.note,
      createdAt: loan.createdAt,
    };
  }

  async updateLoan(id: string, dto: UpdateLoanDto) {
    const exists = await this.prisma.loan.findUnique({
      where: { id },
      include: { repayments: true },
    });
    if (!exists) throw new NotFoundException(`Loan #${id} not found`);

    const updated = await this.prisma.loan.update({
      where: { id },
      data: {
        ...(dto.lenderName ? { lenderName: dto.lenderName.trim() } : {}),
        ...(dto.principal !== undefined ? { principal: dto.principal } : {}),
        ...(dto.date ? { date: new Date(dto.date) } : {}),
        ...(dto.note !== undefined ? { note: dto.note?.trim() || null } : {}),
      },
      include: { repayments: true },
    });

    const principal = Number(updated.principal);
    const repaid = updated.repayments.reduce((acc, r) => acc + Number(r.amount), 0);
    const outstanding = Math.max(0, principal - repaid);

    return {
      id: updated.id,
      lenderName: updated.lenderName,
      principal,
      repaid: Math.round(repaid * 100) / 100,
      outstanding: Math.round(outstanding * 100) / 100,
      status: updated.status,
      date: updated.date,
      note: updated.note,
      createdAt: updated.createdAt,
    };
  }

  async deleteLoan(id: string) {
    const exists = await this.prisma.loan.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException(`Loan #${id} not found`);
    await this.prisma.loan.delete({ where: { id } });
    return { success: true, message: 'Loan deleted successfully' };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. LOAN REPAYMENTS & TRANSACTION HISTORY
  // ─────────────────────────────────────────────────────────────────────────────

  async getLoanRepayments(loanId?: string) {
    const where = loanId ? { loanId } : {};
    const repayments = await this.prisma.loanRepayment.findMany({
      where,
      include: {
        loan: {
          select: {
            id: true,
            lenderName: true,
            principal: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    const totalRepayments = repayments.reduce((acc, r) => acc + Number(r.amount), 0);

    return {
      totalRepayments: Math.round(totalRepayments * 100) / 100,
      repayments: repayments.map((r) => ({
        id: r.id,
        loanId: r.loanId,
        lenderName: r.loan?.lenderName || 'Unknown Lender',
        loanPrincipal: r.loan ? Number(r.loan.principal) : 0,
        amount: Number(r.amount),
        date: r.date,
        paymentSource: r.paymentSource,
        note: r.note,
        createdAt: r.createdAt,
      })),
    };
  }

  /**
   * Get detailed chronological payment ledger for a specific loan with running balances
   */
  async getLoanHistory(loanId: string) {
    const loan = await this.prisma.loan.findUnique({
      where: { id: loanId },
      include: {
        repayments: {
          orderBy: { date: 'asc' },
        },
      },
    });

    if (!loan) throw new NotFoundException(`Loan #${loanId} not found`);

    const principal = Number(loan.principal);
    let runningBalance = principal;

    const ledger = loan.repayments.map((r) => {
      const pAmount = Number(r.amount);
      runningBalance = Math.max(0, Math.round((runningBalance - pAmount) * 100) / 100);
      return {
        id: r.id,
        date: r.date,
        amount: pAmount,
        paymentSource: r.paymentSource,
        note: r.note,
        remainingBalance: runningBalance,
        createdAt: r.createdAt,
      };
    });

    const totalRepaid = loan.repayments.reduce((acc, r) => acc + Number(r.amount), 0);
    const outstanding = Math.max(0, Math.round((principal - totalRepaid) * 100) / 100);

    return {
      loan: {
        id: loan.id,
        lenderName: loan.lenderName,
        principal,
        repaid: Math.round(totalRepaid * 100) / 100,
        outstanding,
        status: loan.status,
        date: loan.date,
        note: loan.note,
      },
      ledger,
    };
  }

  /**
   * Record a full or partial loan repayment in a single transaction with validation
   */
  async createLoanRepayment(dto: CreateLoanRepaymentDto) {
    return this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({
        where: { id: dto.loanId },
        include: { repayments: true },
      });

      if (!loan) throw new NotFoundException(`Loan #${dto.loanId} not found`);

      const principal = Number(loan.principal);
      const currentRepaid = loan.repayments.reduce((acc, r) => acc + Number(r.amount), 0);
      const currentOutstanding = Math.max(0, Math.round((principal - currentRepaid) * 100) / 100);

      if (currentOutstanding <= 0) {
        throw new BadRequestException('This loan is already fully settled.');
      }

      // Allow a 0.01 tolerance for floating rounding
      if (dto.amount > currentOutstanding + 0.01) {
        throw new BadRequestException(
          `Repayment amount (৳${dto.amount}) exceeds remaining outstanding balance (৳${currentOutstanding}).`,
        );
      }

      const repayment = await tx.loanRepayment.create({
        data: {
          loanId: dto.loanId,
          amount: dto.amount,
          date: dto.date ? new Date(dto.date) : new Date(),
          paymentSource: dto.paymentSource || PaymentSource.CASH,
          note: dto.note?.trim() || null,
        },
      });

      const newRepaid = currentRepaid + dto.amount;
      const newOutstanding = Math.max(0, principal - newRepaid);

      let newStatus: LoanStatus = LoanStatus.ACTIVE;
      if (newOutstanding <= 0.01) {
        newStatus = LoanStatus.SETTLED;
      } else if (newRepaid > 0) {
        newStatus = LoanStatus.PARTIALLY_PAID;
      }

      await tx.loan.update({
        where: { id: dto.loanId },
        data: { status: newStatus },
      });

      return {
        id: repayment.id,
        loanId: repayment.loanId,
        amount: Number(repayment.amount),
        date: repayment.date,
        paymentSource: repayment.paymentSource,
        note: repayment.note,
        newOutstanding: Math.round(newOutstanding * 100) / 100,
        loanStatus: newStatus,
      };
    });
  }

  async deleteLoanRepayment(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const repayment = await tx.loanRepayment.findUnique({
        where: { id },
        include: { loan: { include: { repayments: true } } },
      });

      if (!repayment) throw new NotFoundException(`Loan repayment #${id} not found`);

      const loanId = repayment.loanId;
      await tx.loanRepayment.delete({ where: { id } });

      // Recalculate loan status
      const remainingRepayments = await tx.loanRepayment.findMany({ where: { loanId } });
      const loan = await tx.loan.findUnique({ where: { id: loanId } });

      if (loan) {
        const principal = Number(loan.principal);
        const repaid = remainingRepayments.reduce((acc, r) => acc + Number(r.amount), 0);
        const outstanding = Math.max(0, principal - repaid);

        let status: LoanStatus = LoanStatus.ACTIVE;
        if (outstanding <= 0.01) {
          status = LoanStatus.SETTLED;
        } else if (repaid > 0) {
          status = LoanStatus.PARTIALLY_PAID;
        }

        await tx.loan.update({
          where: { id: loanId },
          data: { status },
        });
      }

      return { success: true, message: 'Repayment reversed and balance restored successfully.' };
    });
  }
}
