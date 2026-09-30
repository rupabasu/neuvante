"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface AdminContact {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Fetch all contact inquiries (Admin only).
 */
export async function getAdminContactsAction() {
  try {
    const response = await apiClient.get<ApiResponse<AdminContact[]>>("admin/contacts", {
      revalidate: 0, // Bypass fetch cache
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve contacts", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getAdminContactsAction error:", error);
    return { success: false, error: "Unable to retrieve contacts.", data: null };
  }
}

/**
 * Fetch a single contact inquiry by ID (Admin only).
 */
export async function getAdminContactAction(id: number) {
  try {
    const response = await apiClient.get<ApiResponse<AdminContact>>(`admin/contacts/${id}`, {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve contact details", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getAdminContactAction error:", error);
    return { success: false, error: "Unable to retrieve contact details.", data: null };
  }
}

/**
 * Delete a contact inquiry (Admin only).
 */
export async function deleteAdminContactAction(id: number) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`admin/contacts/${id}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to delete contact" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteAdminContactAction error:", error);
    return { success: false, error: "Unable to delete contact." };
  }
}
