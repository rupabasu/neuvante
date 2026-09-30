"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Fetch all active FAQs for public store page.
 */
export async function getStoreFaqsAction() {
  try {
    const response = await apiClient.get<ApiResponse<FaqItem[]>>("store/faqs", {
      revalidate: 0, // Bypass cache
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve FAQs", data: [] };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: [] };
    }
    console.error("getStoreFaqsAction error:", error);
    return { success: false, error: "Unable to retrieve FAQs.", data: [] };
  }
}

/**
 * Fetch all FAQs for admin dashboard (with optional search).
 */
export async function getAdminFaqsAction(search?: string) {
  try {
    const params = search ? { search } : undefined;
    const response = await apiClient.get<ApiResponse<FaqItem[]>>("admin/faqs", {
      params,
      revalidate: 0,
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve FAQs", data: [] };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: [] };
    }
    console.error("getAdminFaqsAction error:", error);
    return { success: false, error: "Unable to retrieve FAQs.", data: [] };
  }
}

/**
 * Create a new FAQ (Admin only).
 */
export async function createFaqAction(payload: { question: string; answer: string; displayOrder?: number; isActive?: boolean }) {
  try {
    const response = await apiClient.post<ApiResponse<FaqItem>>("admin/faqs", payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to create FAQ", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createFaqAction error:", error);
    return { success: false, error: "Unable to create FAQ.", data: null };
  }
}

/**
 * Update an existing FAQ (Admin only).
 */
export async function updateFaqAction(id: string, payload: { question?: string; answer?: string; displayOrder?: number; isActive?: boolean }) {
  try {
    const response = await apiClient.put<ApiResponse<FaqItem>>(`admin/faqs/${id}`, payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to update FAQ", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateFaqAction error:", error);
    return { success: false, error: "Unable to update FAQ.", data: null };
  }
}

/**
 * Delete an FAQ (Admin only).
 */
export async function deleteFaqAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`admin/faqs/${id}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to delete FAQ" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteFaqAction error:", error);
    return { success: false, error: "Unable to delete FAQ." };
  }
}
