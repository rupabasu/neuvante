"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  parentId?: string | null;
  status: "ACTIVE" | "POPULAR" | "DRAFT";
  createdAt: string;
  updatedAt: string;
  parent?: Category | null;
  subcategories?: Category[];
  _count?: {
    products: number;
    subClassProducts: number;
  };
}

import { revalidateTag } from "next/cache";

/**
 * Fetch all categories with optional nested or type filters.
 */
export async function getCategoriesAction(query?: {
  nested?: string;
  type?: "parent" | "subcategory";
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.nested) params.nested = query.nested;
    if (query?.type) params.type = query.type;

    const response = await apiClient.get<ApiResponse<Category[]>>("categories", {
      params,
      revalidate: 300, // Cache for 5 minutes; revalidateTag invalidates on update
      tags: ["categories"],
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve categories", data: [] };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: [] };
    }
    console.error("getCategoriesAction error:", error);
    return { success: false, error: "Unable to retrieve categories.", data: [] };
  }
}

/**
 * Fetch a single category by ID or Slug.
 */
export async function getCategoryAction(idOrSlug: string) {
  try {
    const response = await apiClient.get<ApiResponse<Category>>(`categories/${idOrSlug}`, {
      revalidate: 300,
      tags: ["categories", `category-${idOrSlug}`],
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve category detail" };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to fetch category detail." };
  }
}

/**
 * Create a new category or subcategory.
 */
export async function createCategoryAction(payload: {
  name: string;
  slug?: string;
  imageUrl?: string;
  parentId?: string;
  status?: "ACTIVE" | "POPULAR" | "DRAFT";
}) {
  try {
    const response = await apiClient.post<ApiResponse<Category>>(
      "categories",
      payload,
      { requiresAuth: true }
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to create category" };
    }

    revalidateTag("categories", "max");
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to create category." };
  }
}

/**
 * Update an existing category or subcategory.
 */
export async function updateCategoryAction(
  id: string,
  payload: {
    name?: string;
    slug?: string;
    imageUrl?: string | null;
    parentId?: string | null;
    status?: "ACTIVE" | "POPULAR" | "DRAFT";
  }
) {
  try {
    const response = await apiClient.put<ApiResponse<Category>>(
      `categories/${id}`,
      payload,
      { requiresAuth: true }
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to update category" };
    }

    revalidateTag("categories", "max");
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to update category." };
  }
}

/**
 * Delete a category or subcategory.
 */
export async function deleteCategoryAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<Category>>(
      `categories/${id}`,
      { requiresAuth: true }
    );

    if (!response || !response.success) {
      return { success: false, error: "Failed to delete category" };
    }

    revalidateTag("categories", "max");
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Unable to delete category." };
  }
}
