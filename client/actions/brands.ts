"use server";

import { apiClient, ApiError } from "@/lib/api-client";
import { revalidateTag } from "next/cache";

export async function getStoreBrandsAction() {
  const { getStoreBrandsAction: fetchBrands } = await import("./store");
  return fetchBrands();
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  createdAt: string;
  _count?: { products: number };
}

export async function getBrandsAction() {
  try {
    const response = await apiClient.get<{ data: Brand[] }>("brands", {
      revalidate: 300,
      tags: ["brands"],
    });
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to load brands" };
  }
}

export async function createBrandAction(name: string, logoUrl?: string) {
  try {
    const response = await apiClient.post<{ data: Brand }>(
      "brands",
      { name, logoUrl },
      { requiresAuth: true }
    );
    revalidateTag("brands", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create brand" };
  }
}

export async function updateBrandAction(id: string, name?: string, logoUrl?: string | null) {
  try {
    const payload: any = {};
    if (name !== undefined) payload.name = name;
    if (logoUrl !== undefined) payload.logoUrl = logoUrl;
    const response = await apiClient.patch<{ data: Brand }>(
      `brands/${id}`,
      payload,
      { requiresAuth: true }
    );
    revalidateTag("brands", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update brand" };
  }
}

export async function deleteBrandAction(id: string) {
  try {
    const response = await apiClient.delete<any>(`brands/${id}`, {
      requiresAuth: true,
    });
    revalidateTag("brands", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete brand" };
  }
}
