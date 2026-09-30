"use server";

import { apiClient, ApiError } from "@/lib/api-client";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  totalCustomers: number;
}

export interface DashboardOrder {
  id: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface DashboardLowStockItem {
  id: string;
  name: string;
  stock: number;
  unit: string | null;
  firstVariantMl: number | null;
}

export interface DashboardContentCounts {
  reviews: number;
  faqs: number;
  brands: number;
  categories: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentOrders: DashboardOrder[];
  lowStock: DashboardLowStockItem[];
  contentCounts: DashboardContentCounts;
}

/**
 * Fetch all aggregated dashboard stats in one request.
 */
export async function getDashboardStatsAction() {
  try {
    const response = await apiClient.get<ApiResponse<DashboardData>>(
      "admin/dashboard/stats",
      { revalidate: 0 }
    );
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve dashboard stats", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getDashboardStatsAction error:", error);
    return { success: false, error: "Unable to retrieve dashboard stats.", data: null };
  }
}

export interface FinancialChartData {
  name: string;
  dateKey: string;
  sales: number;
  revenue: number;
  profit: number;
}

export interface TopProductItem {
  id: string;
  name: string;
  categoryName: string;
  salesCount: number;
  revenue: number;
  growthPercentage: number | null;
}

export interface FinancialInsights {
  revenueGrowthRate: number;
  trend: 'up' | 'down' | 'neutral';
  topCategory: string;
  insightMessage: string;
}

export interface FinancialStats {
  totalRevenue: number;
  cogs?: number;
  grossProfit?: number;
  profit: number;
  expenses: number;
  oneTimeExpenses?: number;
  variableExpenses?: number;
  lifetimeExpenses: number;
  overallProfit: number;
  netProfit?: number;
  netMargin?: number;
  inventoryValueAtCost?: number;
  cashOnHand?: number;
  chartData: FinancialChartData[];
  topProducts: TopProductItem[];
  insights: FinancialInsights;
}

export interface PerfumeProfitabilityItem {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image: string | null;
  mlSold: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  salesCount: number;
}

export interface PerfumeProfitabilitySummary {
  topProfitItem: { name: string; profit: number } | null;
  highestMarginItem: { name: string; margin: number } | null;
  topVolumeItem: { name: string; mlSold: number } | null;
  totalMlSold: number;
  totalPerfumesCount: number;
}

export interface PerfumeProfitabilityData {
  items: PerfumeProfitabilityItem[];
  summary: PerfumeProfitabilitySummary;
}

export async function getFinancialStatsAction(
  periodOrQuery: string | { period?: string; startDate?: string; endDate?: string } = "monthly",
  startDate?: string,
  endDate?: string
) {
  try {
    const params = new URLSearchParams();
    if (typeof periodOrQuery === "string") {
      params.set("period", periodOrQuery);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
    } else {
      if (periodOrQuery.period) params.set("period", periodOrQuery.period);
      if (periodOrQuery.startDate) params.set("startDate", periodOrQuery.startDate);
      if (periodOrQuery.endDate) params.set("endDate", periodOrQuery.endDate);
    }

    const response = await apiClient.get<ApiResponse<FinancialStats>>(
      `admin/dashboard/financial-stats?${params.toString()}`,
      { revalidate: 0 }
    );
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve financial stats", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getFinancialStatsAction error:", error);
    return { success: false, error: "Unable to retrieve financial stats.", data: null };
  }
}

export async function getPerfumeProfitabilityAction(params?: {
  period?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom';
  startDate?: string;
  endDate?: string;
  search?: string;
  sortBy?: 'profit' | 'margin' | 'revenue' | 'mlSold' | 'cost';
  sortOrder?: 'asc' | 'desc';
}) {
  try {
    const query = new URLSearchParams();
    if (params?.period) query.set('period', params.period);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.search) query.set('search', params.search);
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.sortOrder) query.set('sortOrder', params.sortOrder);

    const queryString = query.toString();
    const endpoint = `admin/dashboard/perfume-profitability${queryString ? `?${queryString}` : ''}`;

    const response = await apiClient.get<ApiResponse<PerfumeProfitabilityData>>(endpoint, {
      revalidate: 0,
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve perfume profitability data", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getPerfumeProfitabilityAction error:", error);
    return { success: false, error: "Unable to retrieve perfume profitability.", data: null };
  }
}
