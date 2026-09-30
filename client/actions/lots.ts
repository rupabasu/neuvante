"use server";

import { apiClient, ApiError } from "@/lib/api-client";

export interface ProductLotItem {
  id: string;
  lotNumber: string;
  title: string;
  purchaseDate: string;
  supplier: string | null;
  note: string | null;
  confirmedAt: string | null;
  confirmedBy: string | null;
  expenseId: string | null;
  productId: string;
  bottleSizeMl: number;
  initialQuantity: number;
  remainingQuantity: number;
  initialTotalMl: number;
  remainingMl: number;
  unitBuyingPrice: number;
  totalCost: number;
  costPerMl: number;
  bottlesLeft?: number;
  status: "PENDING" | "ACTIVE" | "QUEUED" | "CONSUMED" | "MERGED";
  createdAt: string;
  updatedAt: string;
  product?: {
    id: string;
    name: string;
    slug?: string;
    images?: string[];
    brand?: {
      id: string;
      name: string;
      slug?: string;
      logoUrl?: string | null;
    } | null;
  };
  expense?: {
    id: string;
    totalAmount: number;
    date: string;
    logisticsCost?: number;
  } | null;
}

export interface ProductInventoryItem {
  id: string;
  name: string;
  brand: string;
  brandLogo: string | null;
  slug: string;
  images: string[];
  fullBottleSizeMl: number;
  bottlesLeft: number;
  remainingMl: number;
  totalValueLeft: number;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  activeLotsCount: number;
  totalLotsCount: number;
  activeLotNumber: string | null;
}

export interface InventorySummary {
  totalPerfumes: number;
  totalBottlesAvailable: number;
  totalLiquidMl: number;
  totalValuation: number;
}

export interface CreateLotPayload {
  title?: string;
  purchaseDate?: string;
  supplier?: string;
  expenseId?: string;
  note?: string;
  items: {
    productId: string;
    bottleSizeMl: number;
    quantity: number;
    unitBuyingPrice: number;
  }[];
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp?: string;
  message?: string;
}

function unpackResponse<T>(res: any): T {
  if (res && typeof res === "object" && "data" in res) {
    return res.data;
  }
  return res;
}

/**
 * Fetch product-centric inventory batches list & KPI cards
 */
export async function getInventorySummaryAction(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}) {
  try {
    const queryParams: Record<string, string> = {};
    if (params?.page) queryParams.page = String(params.page);
    if (params?.limit) queryParams.limit = String(params.limit);
    if (params?.search) queryParams.search = params.search;
    if (params?.status) queryParams.status = params.status;

    const res = await apiClient.get<ApiResponse<{
      items: ProductInventoryItem[];
      summary: InventorySummary;
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>>("admin/lots/inventory", { params: queryParams, revalidate: 0 });

    const unpacked = unpackResponse<{
      items: ProductInventoryItem[];
      summary: InventorySummary;
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(res);

    return {
      success: true,
      data: {
        items: Array.isArray(unpacked?.items) ? unpacked.items : [],
        summary: unpacked?.summary || {
          totalPerfumes: 0,
          totalBottlesAvailable: 0,
          totalLiquidMl: 0,
          totalValuation: 0,
        },
        meta: unpacked?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 },
      },
    };
  } catch (error) {
    console.error("getInventorySummaryAction error:", error);
    return {
      success: false,
      error: "Failed to load inventory summary",
      data: {
        items: [],
        summary: {
          totalPerfumes: 0,
          totalBottlesAvailable: 0,
          totalLiquidMl: 0,
          totalValuation: 0,
        },
        meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
      },
    };
  }
}

/**
 * Fetch all batches/lots for a specific product modal
 */
export async function getProductLotsAction(productId: string) {
  try {
    const res = await apiClient.get<ApiResponse<{
      product: { id: string; name: string; images: string[]; activeLotItemId: string | null };
      lots: ProductLotItem[];
    } | ProductLotItem[]>>(`admin/lots/product/${productId}`, {
      revalidate: 0,
    });
    const unpacked = unpackResponse<any>(res);

    const lotsList: ProductLotItem[] = Array.isArray(unpacked?.lots)
      ? unpacked.lots
      : Array.isArray(unpacked)
      ? unpacked
      : [];

    const product = unpacked?.product || { id: productId, name: "", images: [], activeLotItemId: null };

    const responseData = Object.assign([...lotsList], {
      product,
      lots: lotsList,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error("getProductLotsAction error:", error);
    const fallback = Object.assign([] as ProductLotItem[], {
      product: { id: productId, name: "", images: [], activeLotItemId: null },
      lots: [] as ProductLotItem[],
    });
    return {
      success: false,
      error: "Failed to load product lots",
      data: fallback,
    };
  }
}

export async function createLotAction(payload: CreateLotPayload) {
  try {
    const res = await apiClient.post<ApiResponse<ProductLotItem[]>>("admin/lots", payload);
    const unpacked = unpackResponse<ProductLotItem[]>(res);
    return { success: true, data: unpacked };
  } catch (error: any) {
    console.error("createLotAction error:", error);
    return { success: false, error: error?.message || "Failed to create lot" };
  }
}

export async function confirmLotAction(id: string) {
  try {
    const res = await apiClient.post<ApiResponse<ProductLotItem>>(`admin/lots/${id}/confirm`, {});
    const unpacked = unpackResponse<ProductLotItem>(res);
    return { success: true, data: unpacked };
  } catch (error: any) {
    console.error("confirmLotAction error:", error);
    return { success: false, error: error?.message || "Failed to confirm lot" };
  }
}

export async function setActiveLotItemAction(productId: string, lotItemId: string) {
  try {
    const res = await apiClient.post<ApiResponse<ProductLotItem>>(
      `admin/lots/product/${productId}/set-active/${lotItemId}`,
      {},
    );
    const unpacked = unpackResponse<ProductLotItem>(res);
    return { success: true, data: unpacked };
  } catch (error: any) {
    console.error("setActiveLotItemAction error:", error);
    return { success: false, error: error?.message || "Failed to set active lot" };
  }
}

export async function mergeLotItemAction(lotItemId: string, targetLotItemId: string) {
  try {
    const res = await apiClient.post<ApiResponse<{ success: boolean; message: string }>>(
      `admin/lots/items/${lotItemId}/merge`,
      { targetLotItemId },
    );
    const unpacked = unpackResponse<{ success: boolean; message: string }>(res);
    return { success: true, data: unpacked };
  } catch (error: any) {
    console.error("mergeLotItemAction error:", error);
    return { success: false, error: error?.message || "Failed to merge lot" };
  }
}

export async function repriceLotItemAction(
  lotItemId: string,
  targetSellingPrice: number,
  targetRegularPrice?: number,
) {
  try {
    const res = await apiClient.patch<ApiResponse<{ success: boolean; message: string }>>(
      `admin/lots/items/${lotItemId}/reprice`,
      { targetSellingPrice, targetRegularPrice },
    );
    const unpacked = unpackResponse<{ success: boolean; message: string }>(res);
    return { success: true, data: unpacked };
  } catch (error: any) {
    console.error("repriceLotItemAction error:", error);
    return { success: false, error: error?.message || "Failed to update price" };
  }
}
