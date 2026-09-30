"use server";

import { apiClient, ApiError } from "@/lib/api-client";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export type LoanStatus = "ACTIVE" | "PARTIALLY_PAID" | "SETTLED";
export type PaymentSource =
  | "CASH"
  | "BANK_TRANSFER"
  | "BKASH"
  | "NAGAD"
  | "STEADFAST_PAYOUT"
  | "OTHER";

export interface CashFlowData {
  cashIn: {
    partnerCapital: number;
    borrowed: number;
    salesCollected: number;
    totalIn: number;
  };
  cashOut: {
    inventoryPurchased: number;
    expenses: number;
    loanRepayments: number;
    courierCharges?: number;
    totalOut: number;
  };
  cashOnHand: number;
  period: string;
}

export interface PartnerContributionItem {
  id: string;
  partnerName: string;
  amount: number;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface PartnerContributionsResponse {
  totalCapital: number;
  contributions: PartnerContributionItem[];
}

export interface ProfitSplitPartner {
  partnerName: string;
  invested: number;
  sharePercentage: number;
  isCustomShare?: boolean;
  profitShare: number;
}

export interface ProfitSplitData {
  totalCapital: number;
  netProfitToDate: number;
  period: string;
  partners: ProfitSplitPartner[];
}

export interface LoanItem {
  id: string;
  lenderName: string;
  principal: number;
  repaid: number;
  outstanding: number;
  status: LoanStatus;
  date: string;
  note: string | null;
  createdAt: string;
  repaymentCount: number;
}

export interface LoansResponse {
  totalPrincipal: number;
  totalRepaid: number;
  totalOutstanding: number;
  loans: LoanItem[];
}

export interface LoanRepaymentItem {
  id: string;
  loanId: string;
  lenderName: string;
  loanPrincipal: number;
  amount: number;
  date: string;
  paymentSource: PaymentSource;
  note: string | null;
  createdAt: string;
}

export interface LoanRepaymentsResponse {
  totalRepayments: number;
  repayments: LoanRepaymentItem[];
}

export interface LoanLedgerEntry {
  id: string;
  date: string;
  amount: number;
  paymentSource: PaymentSource;
  note: string | null;
  remainingBalance: number;
  createdAt: string;
}

export interface LoanHistoryData {
  loan: {
    id: string;
    lenderName: string;
    principal: number;
    repaid: number;
    outstanding: number;
    status: LoanStatus;
    date: string;
    note: string | null;
  };
  ledger: LoanLedgerEntry[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Cash Flow
// ─────────────────────────────────────────────────────────────────────────────

export async function getCashFlowAction(period: string = "all") {
  try {
    const res = await apiClient.get<ApiResponse<CashFlowData>>(
      `admin/finance/cash-flow?period=${period}`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to retrieve cash flow statement", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getCashFlowAction error:", error);
    return { success: false, error: "Unable to retrieve cash flow statement.", data: null };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Partner Contributions (Capital)
// ─────────────────────────────────────────────────────────────────────────────

export async function getPartnerContributionsAction(partnerName?: string) {
  try {
    const query = partnerName ? `?partnerName=${encodeURIComponent(partnerName)}` : "";
    const res = await apiClient.get<ApiResponse<PartnerContributionsResponse>>(
      `admin/finance/partner-contributions${query}`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to load partner contributions", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getPartnerContributionsAction error:", error);
    return { success: false, error: "Unable to load partner contributions.", data: null };
  }
}

export async function createPartnerContributionAction(data: {
  partnerName: string;
  amount: number;
  profitSharePercentage?: number;
  date?: string;
  note?: string;
}) {
  try {
    const res = await apiClient.post<ApiResponse<PartnerContributionItem>>(
      "admin/finance/partner-contributions",
      data
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to record partner contribution", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createPartnerContributionAction error:", error);
    return { success: false, error: "Unable to record partner contribution.", data: null };
  }
}

export async function updatePartnerContributionAction(
  id: string,
  data: {
    partnerName?: string;
    amount?: number;
    profitSharePercentage?: number;
    date?: string;
    note?: string;
  }
) {
  try {
    const res = await apiClient.put<ApiResponse<PartnerContributionItem>>(
      `admin/finance/partner-contributions/${id}`,
      data
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to update contribution", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updatePartnerContributionAction error:", error);
    return { success: false, error: "Unable to update contribution.", data: null };
  }
}

export async function deletePartnerContributionAction(id: string) {
  try {
    const res = await apiClient.delete<ApiResponse<{ success: boolean; message: string }>>(
      `admin/finance/partner-contributions/${id}`
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to delete contribution" };
    }
    return { success: true };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deletePartnerContributionAction error:", error);
    return { success: false, error: "Unable to delete contribution." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Profit Split
// ─────────────────────────────────────────────────────────────────────────────

export async function getProfitSplitAction(period: string = "all") {
  try {
    const res = await apiClient.get<ApiResponse<ProfitSplitData>>(
      `admin/finance/profit-split?period=${period}`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to load profit split", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getProfitSplitAction error:", error);
    return { success: false, error: "Unable to load profit split.", data: null };
  }
}

export async function setPartnerSharesAction(
  shares: { partnerName: string; profitSharePercentage: number }[]
) {
  try {
    const res = await apiClient.put<ApiResponse<ProfitSplitData>>(
      "admin/finance/partner-shares",
      { shares }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to update profit shares", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("setPartnerSharesAction error:", error);
    return { success: false, error: "Unable to update profit shares.", data: null };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Loans
// ─────────────────────────────────────────────────────────────────────────────

export async function getLoansAction(status?: LoanStatus) {
  try {
    const query = status ? `?status=${status}` : "";
    const res = await apiClient.get<ApiResponse<LoansResponse>>(
      `admin/finance/loans${query}`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to load loans", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getLoansAction error:", error);
    return { success: false, error: "Unable to load loans.", data: null };
  }
}

export async function createLoanAction(data: {
  lenderName: string;
  principal: number;
  date?: string;
  note?: string;
}) {
  try {
    const res = await apiClient.post<ApiResponse<LoanItem>>(
      "admin/finance/loans",
      data
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to create loan", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createLoanAction error:", error);
    return { success: false, error: "Unable to create loan.", data: null };
  }
}

export async function updateLoanAction(
  id: string,
  data: {
    lenderName?: string;
    principal?: number;
    date?: string;
    note?: string;
  }
) {
  try {
    const res = await apiClient.put<ApiResponse<LoanItem>>(
      `admin/finance/loans/${id}`,
      data
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to update loan", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateLoanAction error:", error);
    return { success: false, error: "Unable to update loan.", data: null };
  }
}

export async function deleteLoanAction(id: string) {
  try {
    const res = await apiClient.delete<ApiResponse<{ success: boolean; message: string }>>(
      `admin/finance/loans/${id}`
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to delete loan" };
    }
    return { success: true };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteLoanAction error:", error);
    return { success: false, error: "Unable to delete loan." };
  }
}

export async function getLoanHistoryAction(loanId: string) {
  try {
    const res = await apiClient.get<ApiResponse<LoanHistoryData>>(
      `admin/finance/loans/${loanId}/history`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to load loan payment history", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getLoanHistoryAction error:", error);
    return { success: false, error: "Unable to load loan history.", data: null };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Repayments
// ─────────────────────────────────────────────────────────────────────────────

export async function getLoanRepaymentsAction(loanId?: string) {
  try {
    const query = loanId ? `?loanId=${loanId}` : "";
    const res = await apiClient.get<ApiResponse<LoanRepaymentsResponse>>(
      `admin/finance/repayments${query}`,
      { revalidate: 0 }
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to load repayments", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getLoanRepaymentsAction error:", error);
    return { success: false, error: "Unable to load repayments.", data: null };
  }
}

export async function createLoanRepaymentAction(data: {
  loanId: string;
  amount: number;
  date?: string;
  paymentSource?: PaymentSource;
  note?: string;
}) {
  try {
    const res = await apiClient.post<ApiResponse<any>>(
      "admin/finance/repayments",
      data
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to record repayment", data: null };
    }
    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createLoanRepaymentAction error:", error);
    return { success: false, error: "Unable to record repayment.", data: null };
  }
}

export async function deleteLoanRepaymentAction(id: string) {
  try {
    const res = await apiClient.delete<ApiResponse<{ success: boolean; message: string }>>(
      `admin/finance/repayments/${id}`
    );
    if (!res || !res.success) {
      return { success: false, error: "Failed to reverse repayment" };
    }
    return { success: true };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteLoanRepaymentAction error:", error);
    return { success: false, error: "Unable to reverse repayment." };
  }
}
