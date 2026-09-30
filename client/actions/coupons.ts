"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  startsAt: string;
  expiresAt: string;
  usageLimitTotal: number | null;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

/**
 * Fetch all admin coupons.
 */
export async function getCouponsAction() {
  try {
    const response = await apiClient.get<ApiResponse<Coupon[]>>(
      "admin/coupons",
      {
        revalidate: 0, // Bypass standard fetch caching to always get fresh database records
      },
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve coupons", data: [] };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: [] };
    }
    console.error("getCouponsAction error:", error);
    return { success: false, error: "Unable to retrieve coupons.", data: [] };
  }
}

/**
 * Fetch a single coupon's details.
 */
export async function getCouponAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<Coupon>>(
      `admin/coupons/${id}`,
      {
        revalidate: 0,
      },
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve coupon details" };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to fetch coupon details." };
  }
}

/**
 * Create a new coupon.
 */
export async function createCouponAction(payload: {
  code: string;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  startsAt: string;
  expiresAt: string;
  usageLimitTotal?: number | null;
  isActive?: boolean;
}) {
  try {
    const response = await apiClient.post<ApiResponse<Coupon>>(
      "admin/coupons",
      payload,
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to create coupon" };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to create coupon." };
  }
}

/**
 * Update an existing coupon.
 */
export async function updateCouponAction(
  id: string,
  payload: {
    code?: string;
    discountType?: "PERCENTAGE" | "FLAT";
    discountValue?: number;
    minOrderAmount?: number;
    maxDiscountAmount?: number | null;
    startsAt?: string;
    expiresAt?: string;
    usageLimitTotal?: number | null;
    isActive?: boolean;
  },
) {
  try {
    const response = await apiClient.put<ApiResponse<Coupon>>(
      `admin/coupons/${id}`,
      payload,
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to update coupon" };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to update coupon." };
  }
}

/**
 * Delete a coupon.
 */
export async function deleteCouponAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(
      `admin/coupons/${id}`,
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to delete coupon" };
    }

    return { success: true };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to delete coupon." };
  }
}
