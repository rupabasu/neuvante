"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface ProductVariant {
  id: string;
  ml: number;
  type: "FULL" | "DECANT";
  buyingPrice?: number;
  regularPrice: number;
  sellingPrice: number;
  bottlePrice?: number;
  profitMargin?: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  subCategoryId?: string | null;
  description: string;
  shortDescription?: string | null;
  discountRate: number;
  regularPrice: number;
  sellingPrice: number;
  buyingPrice: number;
  profitMargin?: number;
  status: "ACTIVE" | "POPULAR" | "DRAFT" | "STOCK_OUT";
  unit?: "KG" | "G" | "DOZEN" | "PCS" | null;
  stock: number;
  fullBottleMl?: number;
  remainingMl?: number;
  totalMlPurchased?: number;
  totalMlSold?: number;
  activeLotItemId?: string | null;
  activeLotNumber?: string | null;
  totalLotsCount?: number;
  lotItems?: any[];
  images: string[];
  badge?: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE" | null;
  isFeatured: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  subcategory?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  rating?: number;
  reviewCount?: number;
  variants?: ProductVariant[];
  seasons?: string[];
  occasions?: string[];
  scentProfile?: string[];
  concentration?: string | null;
  gender?: string | null;
  brandId?: string | null;
  brand?: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
  } | null;
}

export interface ProductStatusCounts {
  ACTIVE: number;
  DRAFT: number;
  BEST_SELLING: number;
  NEW_ARRIVAL: number;
  POPULAR: number;
  STOCK_OUT: number;
}

export interface ProductsResponse {
  products: Product[];
  statusCounts?: ProductStatusCounts;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Fetch all products with pagination, search, category, status, and badge filters.
 */
export async function getProductsAction(query?: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  subCategoryId?: string;
  status?: string;
  badge?: string;
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;
    if (query?.search) params.search = query.search;
    if (query?.categoryId) params.categoryId = query.categoryId;
    if (query?.subCategoryId) params.subCategoryId = query.subCategoryId;
    if (query?.status && query.status !== "ALL") params.status = query.status;
    if (query?.badge && query.badge !== "ALL") params.badge = query.badge;

    const response = await apiClient.get<ApiResponse<ProductsResponse>>("admin/products", {
      params,
      revalidate: 0, // Bypass fetch cache
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve products", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getProductsAction error:", error);
    return { success: false, error: "Unable to retrieve products.", data: null };
  }
}

/**
 * Fetch a single product by ID.
 */
export async function getProductAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<Product>>(`admin/products/${id}`, {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve product details", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getProductAction error:", error);
    return { success: false, error: "Unable to retrieve product details.", data: null };
  }
}

/**
 * Create a new product.
 */
export async function createProductAction(payload: {
  name: string;
  slug?: string;
  categoryId: string;
  subCategoryId?: string;
  brandId?: string;
  description: string;
  shortDescription?: string;
  discountRate?: number;
  regularPrice: number;
  sellingPrice: number;
  buyingPrice?: number;
  status?: "ACTIVE" | "POPULAR" | "DRAFT" | "STOCK_OUT";
  unit?: "KG" | "G" | "DOZEN" | "PCS";
  stock?: number;
  fullBottleMl?: number;
  images?: string[];
  badge?: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE";
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  tags?: string[];
  variants?: Omit<ProductVariant, "id">[];
  seasons?: string[];
  occasions?: string[];
  scentProfile?: string[];
  concentration?: string;
  gender?: string;
}) {
  try {
    const response = await apiClient.post<ApiResponse<Product>>("admin/products", payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to create product", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createProductAction error:", error);
    return { success: false, error: "Unable to create product.", data: null };
  }
}

/**
 * Update an existing product.
 */
export async function updateProductAction(
  id: string,
  payload: {
    name?: string;
    slug?: string;
    categoryId?: string;
    subCategoryId?: string | null;
    brandId?: string | null;
    description?: string;
    shortDescription?: string | null;
    discountRate?: number;
    regularPrice?: number;
    sellingPrice?: number;
    buyingPrice?: number;
    status?: "ACTIVE" | "POPULAR" | "DRAFT" | "STOCK_OUT";
    unit?: "KG" | "G" | "DOZEN" | "PCS" | null;
    stock?: number;
    fullBottleMl?: number;
    images?: string[];
    badge?: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE" | null;
    isFeatured?: boolean;
    metaTitle?: string | null;
    metaDescription?: string | null;
    tags?: string[];
    variants?: Omit<ProductVariant, "id">[];
    seasons?: string[];
    occasions?: string[];
    scentProfile?: string[];
    concentration?: string | null;
    gender?: string | null;
  }
) {
  try {
    console.log("PAYLOAD SENT TO NESTJS FOR PRODUCT:", id, JSON.stringify(payload, null, 2));
    const response = await apiClient.put<ApiResponse<Product>>(`admin/products/${id}`, payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to update product", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateProductAction error:", error);
    return { success: false, error: "Unable to update product.", data: null };
  }
}

/**
 * Delete a product.
 */
export async function deleteProductAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`admin/products/${id}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to delete product" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteProductAction error:", error);
    return { success: false, error: "Unable to delete product." };
  }
}
