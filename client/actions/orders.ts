"use server";

import { apiClient, ApiError } from "@/lib/api-client";

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "ON_THE_WAY"
  | "DELIVERED"
  | "CANCELLED";

export type OrderSource = "WEBSITE" | "FACEBOOK" | "INSTAGRAM" | "WHATSAPP" | "MANUAL";

export type PaymentStatus = "PAID" | "PARTIAL_PAID" | "COD" | "UNPAID";
export type PaymentMethod = "MFS" | "BKASH" | "NAGAD" | "ROCKET" | "CASH";

export interface OrderItemLotDeduction {
  id: string;
  orderItemId: string;
  lotItemId: string;
  mlDeducted: number;
  costPerMl: number;
  totalCost: number;
  lotItem?: {
    id: string;
    lotId: string;
    bottleSizeMl?: number;
    remainingMl?: number;
    costPerMl?: number;
    unitBuyingPrice?: number;
    status?: string;
    lot?: {
      id: string;
      lotNumber: string;
      title: string;
    };
  };
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  categoryName: string;
  subCategoryName: string | null;
  variantId?: string | null;
  variantLabel?: string | null;
  /** Client-only: set on a newly added, not-yet-saved custom decant line item. */
  customMl?: number;
  quantity: number;
  price: number;
  buyingPrice?: number;
  mlDeducted?: number;
  lotDeductions?: OrderItemLotDeduction[];
  product?: {
    id: string;
    images: string[];
    slug: string;
  } | null;
}

export interface Order {
  id: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  status: OrderStatus;
  paymentType: PaymentStatus;
  paymentMethod: PaymentMethod;
  source: OrderSource;
  notes: string | null;
  mfsTxid: string | null;
  bkashNumber?: string | null;
  trxId?: string | null;
  subtotal: number;
  discountApplied: number;
  couponCode: string | null;
  deliveryCharge: number;
  amountPayable: number;
  amountPaid: number;
  dueAmount: number;
  createdAt: string;
  updatedAt: string;
  orderItems?: OrderItem[];
  _count?: {
    orderItems: number;
  };
}

export interface OrderStatusCounts {
  TOTAL: number;
  PENDING: number;
  PROCESSING: number;
  SHIPPED: number;
  ON_THE_WAY: number;
  DELIVERED: number;
  CANCELLED: number;
}

export interface OrdersResponse {
  orders: Order[];
  statusCounts?: OrderStatusCounts;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Fetch all orders with pagination, search, status, and date range filters.
 */
export async function getOrdersAction(query?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;
    if (query?.search) params.search = query.search;
    if (query?.status && query.status !== "all") params.status = query.status;
    if (query?.startDate) params.startDate = query.startDate;
    if (query?.endDate) params.endDate = query.endDate;

    const response = await apiClient.get<ApiResponse<OrdersResponse>>("admin/orders", {
      params,
      revalidate: 0, // Bypass caching
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve orders", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getOrdersAction error:", error);
    return { success: false, error: "Unable to retrieve orders.", data: null };
  }
}

/**
 * Fetch a single order by ID with details.
 */
export async function getOrderAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<Order>>(`admin/orders/${id}`, {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve order details", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getOrderAction error:", error);
    return { success: false, error: "Unable to retrieve order details.", data: null };
  }
}

/**
 * Update the status of an order.
 */
export async function updateOrderStatusAction(id: string, status: OrderStatus) {
  try {
    const response = await apiClient.patch<ApiResponse<Order>>(`admin/orders/${id}/status`, {
      status,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to update order status", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateOrderStatusAction error:", error);
    return { success: false, error: "Unable to update order status.", data: null };
  }
}

/**
 * Update general details, payments, and items list of an order.
 */
export async function updateOrderAction(
  id: string,
  dto: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    shippingAddress?: string;
    source?: OrderSource;
    notes?: string;
    paymentType?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    bkashNumber?: string;
    mfsTxid?: string;
    amountPaid?: number;
    deliveryCharge?: number;
    discountType?: "PERCENTAGE" | "FLAT";
    discountValue?: number;
    items?: { productId: string; variantId?: string; customMl?: number; quantity: number; price?: number }[];
    createdAt?: string;
  }
) {
  try {
    const response = await apiClient.patch<ApiResponse<Order>>(`admin/orders/${id}`, dto);
    if (!response || !response.success) {
      return { success: false, error: "Failed to update order", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("updateOrderAction error:", error);
    return { success: false, error: "Unable to update order.", data: null };
  }
}

/**
 * Delete an order completely.
 */
export async function deleteOrderAction(id: string) {
  try {
    const response = await apiClient.delete<ApiResponse<any>>(`admin/orders/${id}`);
    if (!response || !response.success) {
      return { success: false, error: "Failed to delete order" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("deleteOrderAction error:", error);
    return { success: false, error: "Unable to delete order." };
  }
}

export interface CreateAdminOrderDto {
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: string;
  source: OrderSource;
  notes?: string;
  paymentType?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  bkashNumber?: string;
  mfsTxid?: string;
  deliveryCharge?: number;
  amountPaid?: number;
  discountType?: "PERCENTAGE" | "FLAT";
  discountValue?: number;
  items: {
    productId: string;
    variantId?: string;
    customMl?: number;
    quantity: number;
    price?: number;
  }[];
  createdAt?: string;
}

/**
 * Create a new order manually (Staff, Admin, Super Admin only).
 */
export async function createOrderAction(dto: CreateAdminOrderDto) {
  try {
    const response = await apiClient.post<ApiResponse<Order>>("admin/orders", dto);
    if (!response || !response.success) {
      return { success: false, error: "Failed to create order", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("createOrderAction error:", error);
    return { success: false, error: "Unable to create order.", data: null };
  }
}

/**
 * Fetch all orders for the current customer (Logged-in customer only).
 */
export async function getCustomerOrdersAction(query?: {
  page?: number;
  limit?: number;
}) {
  try {
    const params: Record<string, string | number | boolean> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;

    const response = await apiClient.get<ApiResponse<OrdersResponse>>("customer/orders", {
      params,
      revalidate: 0,
    });

    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve order history", data: null };
    }

    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getCustomerOrdersAction error:", error);
    return { success: false, error: "Unable to retrieve order history.", data: null };
  }
}

/**
 * Fetch detail of a single order belonging to the customer.
 */
export async function getCustomerOrderAction(id: string) {
  try {
    const response = await apiClient.get<ApiResponse<Order>>(`customer/orders/${id}`, {
      revalidate: 0,
    });
    if (!response || !response.success) {
      return { success: false, error: "Failed to retrieve order details", data: null };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message, data: null };
    }
    console.error("getCustomerOrderAction error:", error);
    return { success: false, error: "Unable to retrieve order details.", data: null };
  }
}


