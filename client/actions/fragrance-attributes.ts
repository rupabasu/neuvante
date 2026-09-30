"use server";

import { apiClient, ApiError } from "@/lib/api-client";
import { revalidateTag } from "next/cache";

export interface FragranceAttributesData {
  seasons: { id: string; name: string; displayOrder: number }[];
  occasions: { id: string; name: string; displayOrder: number }[];
  scentProfiles: { id: string; name: string; displayOrder: number }[];
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export async function getFragranceAttributesAction() {
  try {
    const response = await apiClient.get<ApiResponse<FragranceAttributesData>>("admin/fragrance-attributes", {
      revalidate: 300,
      tags: ["fragrance-attributes"],
    });
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to load fragrance attributes" };
  }
}

export async function createSeasonAction(name: string) {
  try {
    const response = await apiClient.post<any>("admin/fragrance-attributes/seasons", { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create season" };
  }
}

export async function updateSeasonAction(id: string, name: string) {
  try {
    const response = await apiClient.patch<any>(`admin/fragrance-attributes/seasons/${id}`, { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update season" };
  }
}

export async function deleteSeasonAction(id: string, cascade: boolean) {
  try {
    const response = await apiClient.delete<any>(`admin/fragrance-attributes/seasons/${id}?cascade=${cascade}`);
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete season" };
  }
}

export async function createOccasionAction(name: string) {
  try {
    const response = await apiClient.post<any>("admin/fragrance-attributes/occasions", { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create occasion" };
  }
}

export async function updateOccasionAction(id: string, name: string) {
  try {
    const response = await apiClient.patch<any>(`admin/fragrance-attributes/occasions/${id}`, { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update occasion" };
  }
}

export async function deleteOccasionAction(id: string, cascade: boolean) {
  try {
    const response = await apiClient.delete<any>(`admin/fragrance-attributes/occasions/${id}?cascade=${cascade}`);
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete occasion" };
  }
}

export async function createScentProfileAction(name: string) {
  try {
    const response = await apiClient.post<any>("admin/fragrance-attributes/scent-profiles", { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create scent profile" };
  }
}

export async function updateScentProfileAction(id: string, name: string) {
  try {
    const response = await apiClient.patch<any>(`admin/fragrance-attributes/scent-profiles/${id}`, { name });
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update scent profile" };
  }
}

export async function deleteScentProfileAction(id: string, cascade: boolean) {
  try {
    const response = await apiClient.delete<any>(`admin/fragrance-attributes/scent-profiles/${id}?cascade=${cascade}`);
    revalidateTag("fragrance-attributes", "max");
    return { success: true, data: response };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete scent profile" };
  }
}
