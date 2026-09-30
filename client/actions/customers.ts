"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  image_url: string | null;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Fetch all customers from the NestJS admin endpoint.
 */
export async function getCustomersAction() {
  try {
    const response = await apiClient.get<ApiResponse<Customer[]>>("admin/users/customers", {
      revalidate: 0, // Bypass caching
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve customers", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getCustomersAction error:", error);
    return { success: false, error: "Unable to retrieve customers.", data: null };
  }
}
