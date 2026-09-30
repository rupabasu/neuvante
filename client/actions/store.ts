"use server";

import { apiClient, ApiError } from "@/lib/api-client";
import { Category } from "./categories";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

// ─── Store Product Types (matches server store.service.ts mapped output) ─── //

export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  discountRate: number;
  regularPrice: number;
  sellingPrice: number;
  stock: number;
  remainingMl?: number;
  images: string[];
  badge: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE";
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  subcategory: {
    id: string;
    name: string;
    slug: string;
  } | null;
  brand: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
  } | null;
  rating: number;
  reviewCount: number;
  variants: {
    id: string;
    ml: number;
    type: "FULL" | "DECANT";
    regularPrice: number;
    sellingPrice: number;
    buyingPrice?: number;
    stock: number;
  }[];
  isFeatured?: boolean;
  seasons?: string[];
  occasions?: string[];
  scentProfile?: string[];
  concentration?: string | null;
  gender?: string | null;
}

export interface StoreProductDetail extends StoreProduct {
  description: string;
  shortDescription: string | null;
  unit: "KG" | "G" | "DOZEN" | "PCS" | null;
  isFeatured: boolean;
  tags: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  reviews: {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
  seasons: string[];
  occasions: string[];
  scentProfile: string[];
  concentration: string | null;
  gender: string | null;
}

export interface StoreProductsResponse {
  products: StoreProduct[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Sort mapping: UI sort values → backend sortBy enum ─── //
const SORT_MAP: Record<string, string> = {
  featured: "latest",
  "price-asc": "low-to-high",
  "price-desc": "high-to-low",
  rating: "top-rated",
};

// ─── Server Actions ─── //

/**
 * Fetch all active storefront categories with nested subcategories.
 * Public API — no auth required.
 */
export async function getStoreCategoriesAction() {
  try {
    const response = await apiClient.get<ApiResponse<Category[]>>(
      "store/categories",
      {
        revalidate: 60,
        tags: ["store-categories"],
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve categories",
        data: [] as Category[],
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        success: false as const,
        error: error.message,
        data: [] as Category[],
      };
    }
    console.error("getStoreCategoriesAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve categories.",
      data: [] as Category[],
    };
  }
}

/**
 * Fetch all active store products with pagination, sorting, and filters.
 * Public API — no auth required.
 */
export async function getStoreProductsAction(query?: {
  page?: number;
  limit?: number;
  categoryId?: string;
  categorySlug?: string;
  subCategoryId?: string;
  subcategorySlug?: string;
  maxPrice?: number;
  sortBy?: string;
  badge?: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE";
  brandId?: string;
  brandSlug?: string;
  gender?: string;
  search?: string;
  revalidate?: number;
  isFeatured?: boolean;
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;
    if (query?.categoryId) params.categoryId = query.categoryId;
    if (query?.categorySlug) params.categorySlug = query.categorySlug;
    if (query?.subCategoryId) params.subCategoryId = query.subCategoryId;
    if (query?.subcategorySlug) params.subcategorySlug = query.subcategorySlug;
    if (query?.maxPrice) params.maxPrice = query.maxPrice;
    if (query?.sortBy) params.sortBy = SORT_MAP[query.sortBy] || query.sortBy;
    if (query?.badge) params.badge = query.badge;
    if (query?.brandId) params.brandId = query.brandId;
    if (query?.brandSlug) params.brandSlug = query.brandSlug;
    if (query?.gender) params.gender = query.gender;
    if (query?.search) params.search = query.search;
    if (query?.isFeatured !== undefined) params.isFeatured = query.isFeatured;

    const response = await apiClient.get<ApiResponse<StoreProductsResponse>>(
      "store/products",
      {
        params,
        revalidate: query?.revalidate !== undefined ? query.revalidate : 0,
        tags: ["store-products"],
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve products",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("getStoreProductsAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve products.",
      data: null,
    };
  }
}

/**
 * Fetch a single product by ID or Slug from the public store API.
 */
export async function getStoreProductAction(idOrSlug: string) {
  try {
    const response = await apiClient.get<ApiResponse<StoreProductDetail>>(
      `store/${idOrSlug}`,
      {
        revalidate: 60,
        tags: ["store-product"],
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve product details",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("getStoreProductAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve product details.",
      data: null,
    };
  }
}

export interface CreateOrderDto {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  couponCode?: string;
  paymentType?: "PAID" | "PARTIAL_PAID" | "COD";
  paymentMethod?: "MFS" | "CASH";
  mfsTxid?: string;
  bkashNumber?: string;
  trxId?: string;
  deliveryCharge?: number;
  items?: {
    productId: string;
    variantId?: string;
    variantLabel?: string;
    quantity: number;
  }[];
}

/**
 * Places a customer order. Supports guest user checkout (by providing items array)
 * and logged-in user checkout (where backend can fall back to db cart).
 */
export async function checkoutAction(dto: CreateOrderDto) {
  try {
    const response = await apiClient.post<ApiResponse<any>>(
      "store/checkout",
      dto,
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to place order",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("checkoutAction error:", error);
    return {
      success: false as const,
      error: "Unable to place order. Please try again.",
      data: null,
    };
  }
}

export interface ValidatedCoupon {
  code: string;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  discountAmount: number;
  minOrderAmount: number;
}

/**
 * Validate a storefront coupon code against a subtotal.
 * Public API — no auth required.
 */
export async function validateCouponAction(code: string, subtotal: number) {
  try {
    const response = await apiClient.get<ApiResponse<ValidatedCoupon>>(
      "store/coupons/validate",
      {
        params: {
          code,
          subtotal,
        },
        revalidate: 0,
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Invalid coupon code",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("validateCouponAction error:", error);
    return {
      success: false as const,
      error: "Unable to validate coupon code.",
      data: null,
    };
  }
}

/**
 * Create a review for a specific product
 */
export async function createStoreProductReviewAction(
  productId: string,
  dto: {
    reviewerName: string;
    reviewerEmail?: string;
    rating: number;
    comment?: string;
  },
) {
  try {
    const response = await apiClient.post<ApiResponse<any>>(
      `store/products/${productId}/reviews`,
      dto,
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to submit review",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("createStoreProductReviewAction error:", error);
    return {
      success: false as const,
      error: "Unable to submit review.",
      data: null,
    };
  }
}

/**
 * Fetch all approved reviews for a specific product
 */
export async function getStoreProductReviewsAction(productId: string) {
  try {
    const response = await apiClient.get<ApiResponse<any[]>>(
      `store/products/${productId}/reviews`,
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve reviews",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("getStoreProductReviewsAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve reviews.",
      data: null,
    };
  }
}

export interface StoreReview {
  id: string;
  reviewerName: string;
  reviewerEmail: string | null;
  rating: number;
  comment: string | null;
  createdAt: string;
  product: {
    name: string;
    slug: string;
  };
}

/**
 * Fetch all approved storefront reviews from the database.
 * Public API — no auth required.
 */
export async function getStoreReviewsAction(
  limitOrOptions?: number | { limit?: number; revalidate?: number },
) {
  try {
    const limit =
      typeof limitOrOptions === "number"
        ? limitOrOptions
        : limitOrOptions?.limit;
    const revalidate =
      typeof limitOrOptions === "object" ? limitOrOptions?.revalidate : 0;

    const params: Record<string, string | number | boolean> = {};
    if (limit) params.limit = limit;

    const response = await apiClient.get<ApiResponse<StoreReview[]>>(
      "store/reviews",
      {
        params,
        revalidate: revalidate !== undefined ? revalidate : 0,
        tags: ["store-reviews"],
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve reviews",
        data: [] as StoreReview[],
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        success: false as const,
        error: error.message,
        data: [] as StoreReview[],
      };
    }
    console.error("getStoreReviewsAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve reviews.",
      data: [] as StoreReview[],
    };
  }
}

export interface CreateContactDto {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function createContactAction(dto: CreateContactDto) {
  try {
    const response = await apiClient.post<ApiResponse<any>>(
      "customer/contact",
      dto,
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to send message",
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message };
    }
    console.error("createContactAction error:", error);
    return {
      success: false as const,
      error: "Unable to send message. Please try again.",
    };
  }
}

/**
 * Fetch a single order by ID for public tracking.
 */
export async function getStoreOrderAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<any>>(
      `store/orders/${id}`,
      {
        revalidate: 0,
      },
    );

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve order details",
        data: null,
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: null };
    }
    console.error("getStoreOrderAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve order details.",
      data: null,
    };
  }
}

/**
 * Fetch active brands for public storefront filter
 */
export async function getStoreBrandsAction() {
  try {
    const response = await apiClient.get<ApiResponse<any[]>>("store/brands", {
      revalidate: 60,
    });

    if (!response || !response.success) {
      return {
        success: false as const,
        error: "Failed to retrieve brands",
        data: [],
      };
    }

    return { success: true as const, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false as const, error: error.message, data: [] };
    }
    console.error("getStoreBrandsAction error:", error);
    return {
      success: false as const,
      error: "Unable to retrieve brands.",
      data: [],
    };
  }
}
