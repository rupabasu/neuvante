"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface WishlistItem {
  id: string;
  createdAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    discountRate: number;
    regularPrice: number;
    sellingPrice: number;
    stock: number;
    images: string[];
    badge: string;
    category: {
      id: string;
      name: string;
      slug: string;
    };
    subcategory?: {
      id: string;
      name: string;
      slug: string;
    } | null;
    rating: number;
    reviewCount: number;
  };
}

/**
 * Fetch all items in the logged-in customer's wishlist.
 */
export async function getWishlistAction() {
  try {
    const response = await apiClient.get<ApiResponse<WishlistItem[]>>("customer/wishlist", {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to fetch wishlist", data: [] };
    }
    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("getWishlistAction error:", error);
    return { success: false, error: error.message || "Unable to load wishlist.", data: [] };
  }
}

/**
 * Add a product to the user's wishlist.
 */
export async function addToWishlistAction(productId: string) {
  try {
    const response = await apiClient.post<ApiResponse<any>>("customer/wishlist", {
      productId,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to add to wishlist" };
    }
    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("addToWishlistAction error:", error);
    return { success: false, error: error.message || "Unable to add item to wishlist." };
  }
}

/**
 * Remove a product from the user's wishlist.
 */
export async function removeFromWishlistAction(productId: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`customer/wishlist/${productId}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to remove from wishlist" };
    }
    return { success: true, data: response.data };
  } catch (error: any) {
    console.error("removeFromWishlistAction error:", error);
    return { success: false, error: error.message || "Unable to remove item from wishlist." };
  }
}
