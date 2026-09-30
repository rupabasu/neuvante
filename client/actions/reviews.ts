"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface AdminReview {
  id: string;
  productId: string;
  userId?: string | null;
  reviewerName: string;
  reviewerEmail?: string | null;
  rating: number;
  comment?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  product?: {
    id: string;
    name: string;
    slug: string;
    images: string[];
  };
}

export interface AdminReviewsResponse {
  reviews: AdminReview[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Fetch all reviews with pagination, search, and filters (Admin only).
 */
export async function getAdminReviewsAction(query?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  productId?: string;
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;
    if (query?.search) params.search = query.search;
    if (query?.status) params.status = query.status;
    if (query?.productId) params.productId = query.productId;

    const response = await apiClient.get<ApiResponse<AdminReviewsResponse>>("admin/reviews", {
      params,
      revalidate: 0, // Bypass fetch cache
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve reviews", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getAdminReviewsAction error:", error);
    return { success: false, error: "Unable to retrieve reviews.", data: null };
  }
}

/**
 * Fetch a single review by ID (Admin only).
 */
export async function getAdminReviewAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<AdminReview>>(`admin/reviews/${id}`, {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve review details", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getAdminReviewAction error:", error);
    return { success: false, error: "Unable to retrieve review details.", data: null };
  }
}

/**
 * Update review rating, comment, or approval status (Admin only).
 */
export async function updateAdminReviewAction(
  id: string,
  payload: {
    reviewerName?: string;
    reviewerEmail?: string;
    rating?: number;
    comment?: string;
    status?: "PENDING" | "APPROVED" | "REJECTED";
  }
) {
  try {
    const response = await apiClient.put<ApiResponse<AdminReview>>(`admin/reviews/${id}`, payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to update review", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateAdminReviewAction error:", error);
    return { success: false, error: "Unable to update review.", data: null };
  }
}

/**
 * Delete a review (Admin only).
 */
export async function deleteAdminReviewAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`admin/reviews/${id}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to delete review" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteAdminReviewAction error:", error);
    return { success: false, error: "Unable to delete review." };
  }
}
