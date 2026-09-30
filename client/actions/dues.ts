"use server";

import { apiClient, ApiError } from "@/lib/api-client";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface DuesKpi {
  totalOutstanding: number;
  unpaidSalesCount: number;
  customersOwingCount: number;
}

export interface OwedByCustomerItem {
  customerName: string;
  customerPhone: string | null;
  unpaidSales: number;
  totalOwed: number;
}

export interface OrderItemDetail {
  id: string;
  productName: string;
  brandName: string | null;
  variantLabel: string | null;
  quantity: number;
  price: number;
}

export interface UnpaidSaleItem {
  id: string;
  date: string;
  customerName: string;
  customerPhone: string | null;
  perfumeName: string;
  brandName: string | null;
  additionalItemsCount: number;
  items: OrderItemDetail[];
  amountPayable: number;
  amountPaid: number;
  dueAmount: number;
  paymentType: string;
  paymentMethod: string;
  notes: string | null;
}

export interface DuesOverviewResponse {
  kpi: DuesKpi;
  owedByCustomer: OwedByCustomerItem[];
  unpaidSales: UnpaidSaleItem[];
}

export interface CollectPaymentPayload {
  orderId: string;
  amount: number;
  paymentMethod?: string;
  notes?: string;
}

export interface CollectPaymentResult {
  success: boolean;
  orderId: string;
  customerName: string;
  amountCollected: number;
  remainingDue: number;
  amountPaid: number;
  paymentType: string;
  message: string;
}

/**
 * Fetch Dues overview data: KPIs, Owed by Customer, and Unpaid Sales list
 */
export async function getDuesDataAction(
  search?: string,
  customer?: string
): Promise<{
  success: boolean;
  data: DuesOverviewResponse | null;
  error?: string;
}> {
  try {
    const params = new URLSearchParams();
    if (search?.trim()) params.set("search", search.trim());
    if (customer?.trim()) params.set("customer", customer.trim());

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await apiClient.get<ApiResponse<DuesOverviewResponse>>(
      `admin/dues${qs}`,
      { revalidate: 0 }
    );

    if (!res || !res.success) {
      return {
        success: false,
        error: "Failed to load dues records",
        data: null,
      };
    }

    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getDuesDataAction error:", error);
    return {
      success: false,
      error: "Unable to retrieve dues overview. Please try again.",
      data: null,
    };
  }
}

/**
 * Collect full or partial payment against an order due
 */
export async function collectDuePaymentAction(
  payload: CollectPaymentPayload
): Promise<{
  success: boolean;
  data: CollectPaymentResult | null;
  error?: string;
}> {
  try {
    const res = await apiClient.post<ApiResponse<CollectPaymentResult>>(
      "admin/dues/collect",
      payload
    );

    if (!res || !res.success) {
      return {
        success: false,
        error: "Failed to collect payment",
        data: null,
      };
    }

    return { success: true, data: res.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("collectDuePaymentAction error:", error);
    return {
      success: false,
      error: "Unable to record payment collection. Please try again.",
      data: null,
    };
  }
}
