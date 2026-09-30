"use server";

import { apiClient, ApiError } from "@/lib/api-client";

export type ExpenseType =
  | "PRODUCT"
  | "BOTTLE"
  | "STICKER"
  | "BOX"
  | "SHIPPING"
  | "MARKETING"
  | "RENT"
  | "OTHER";

export interface ExpenseItem {
  id: string;
  expenseId: string;
  name: string | null;
  size: string | null;
  unitPrice: number;
  quantity: number;
  source: string | null;
  totalPrice: number;
  productId?: string | null;
  bottleSizeMl?: number | null;
}

export interface Expense {
  id: string;
  type: ExpenseType;
  category?: string | null;
  costType?: string | null;
  paidBy?: string | null;
  date: string;
  logisticsCost: number;
  totalAmount: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  items: ExpenseItem[];
  productLot?: {
    id: string;
    lotNumber: string;
    title: string;
    purchaseDate: string;
    status: "PENDING" | "ACTIVE" | "QUEUED" | "CONSUMED" | "MERGED";
    supplier: string | null;
    confirmedAt: string | null;
    items?: {
      id: string;
      productId: string;
      bottleSizeMl: number;
      initialQuantity: number;
      remainingQuantity: number;
      initialTotalMl: number;
      remainingMl: number;
      unitBuyingPrice: number;
      costPerMl: number;
      status: string;
      product?: {
        id: string;
        name: string;
      };
    }[];
  } | null;
}

export interface CreateExpensePayload {
  type: ExpenseType;
  category?: string;
  costType?: string;
  paidBy?: string;
  date?: string;
  logisticsCost?: number;
  note?: string | null;
  lotTitle?: string;
  supplier?: string;
  productId?: string;
  lostMl?: number;
  items: {
    name?: string;
    productId?: string;
    bottleSizeMl?: number;
    size?: string;
    unitPrice: number;
    quantity: number;
    source?: string;
    /** Pre-generated lot number for the stock lot this item creates. */
    lotNumber?: string;
  }[];
}

export interface UpdateExpensePayload {
  type?: ExpenseType;
  category?: string;
  costType?: string;
  paidBy?: string;
  date?: string;
  logisticsCost?: number;
  note?: string | null;
  lotTitle?: string;
  supplier?: string;
  productId?: string;
  lostMl?: number;
  items?: {
    id?: string;
    name?: string;
    productId?: string;
    bottleSizeMl?: number;
    size?: string;
    unitPrice: number;
    quantity: number;
    source?: string;
    /** Pre-generated lot number, used only when this item creates a new stock lot. */
    lotNumber?: string;
  }[];
}

export async function getExpensesAction(type?: string) {
  try {
    const params: Record<string, string> = {};
    if (type && type !== "ALL") params.type = type;

    const response = await apiClient.get<{ success: boolean; data: Expense[] }>("admin/expenses", {
      params,
      revalidate: 0,
    });
    return { success: true, data: response?.data || [] };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to load expenses" };
  }
}

export async function getExpenseByIdAction(id: string) {
  try {
    const response = await apiClient.get<{ success: boolean; data: Expense }>(`admin/expenses/${id}`, {
      revalidate: 0,
    });
    return { success: true, data: response?.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to load expense" };
  }
}


export async function createExpenseAction(payload: CreateExpensePayload) {
  try {
    const response = await apiClient.post<{ success: boolean; data: Expense }>("admin/expenses", payload);
    return { success: true, data: response?.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to create expense" };
  }
}

export async function deleteExpenseAction(id: string) {
  try {
    const response = await apiClient.delete<{ success: boolean; data: any }>(`admin/expenses/${id}`);
    return { success: true, data: response?.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to delete expense" };
  }
}

export async function updateExpenseAction(id: string, payload: UpdateExpensePayload) {
  try {
    const response = await apiClient.patch<{ success: boolean; data: Expense }>(`admin/expenses/${id}`, payload);
    return { success: true, data: response?.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to update expense" };
  }
}

export async function confirmExpenseLotsAction(id: string) {
  try {
    const response = await apiClient.post<{ success: boolean; data: Expense }>(`admin/expenses/${id}/confirm-lots`, {});
    return { success: true, data: response?.data };
  } catch (error) {
    if (error instanceof ApiError) return { success: false, error: error.message };
    return { success: false, error: "Failed to confirm expense lots" };
  }
}
