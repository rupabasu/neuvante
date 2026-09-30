"use server";

import { apiClient, ApiError } from "@/lib/api-client";
import { revalidateTag } from "next/cache";

export interface DecantConfig {
  id: string;
  ml: number;
  bottlePrice: number;
  profitMargin: number;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export async function getDecantConfigsAction() {
  try {
    const response = await apiClient.get<any>("admin/decant-configs", {
      revalidate: 300,
      tags: ["decant-configs"],
    });
    const list: DecantConfig[] = Array.isArray(response)
      ? response
      : Array.isArray(response?.data)
      ? response.data
      : [];
    return { success: true, data: list };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message, data: [] };
    return { success: false, error: "Failed to load decant configurations", data: [] };
  }
}

export async function createDecantConfigAction(data: {
  ml: number;
  bottlePrice: number;
  profitMargin: number;
  isActive?: boolean;
  displayOrder?: number;
}) {
  try {
    const response = await apiClient.post<any>("admin/decant-configs", data);
    const item: DecantConfig = response?.data || response;
    revalidateTag("decant-configs", "max");
    return { success: true, data: item };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create decant rule" };
  }
}

export async function updateDecantConfigAction(
  id: string,
  data: {
    ml?: number;
    bottlePrice?: number;
    profitMargin?: number;
    isActive?: boolean;
    displayOrder?: number;
  }
) {
  try {
    const response = await apiClient.patch<any>(`admin/decant-configs/${id}`, data);
    const item: DecantConfig = response?.data || response;
    revalidateTag("decant-configs", "max");
    return { success: true, data: item };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update decant rule" };
  }
}

export async function deleteDecantConfigAction(id: string) {
  try {
    const response = await apiClient.delete<any>(`admin/decant-configs/${id}`);
    revalidateTag("decant-configs", "max");
    return { success: true, data: response?.data || response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete decant rule" };
  }
}
