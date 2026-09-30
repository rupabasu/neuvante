"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  createExpenseAction,
  Expense,
  ExpenseType,
} from "@/actions/expenses";
import { getProductsAction, Product } from "@/actions/products";
import { Loader2, Droplet } from "lucide-react";
import { toast } from "sonner";

// Exact category and type options matching perfume-sales-tracker
export const CATEGORY_OPTIONS = [
  "Decant supplies",
  "Packaging & labels",
  "Shipping",
  "Marketing",
  "Platform fees",
  "Decant loss",
  "Food",
  "Transportation",
  "Other",
] as const;

export type PerfumeExpenseCategory = (typeof CATEGORY_OPTIONS)[number];

export const EXPENSE_TYPES = [
  "One-time",
  "Variable",
  "Marketing",
  "Stall",
  "Monthly",
] as const;

export type PerfumeCostType = (typeof EXPENSE_TYPES)[number];

export function mapCategoryToBackendType(cat: string): ExpenseType {
  switch (cat) {
    case "Decant supplies":
      return "BOTTLE";
    case "Packaging & labels":
      return "BOX";
    case "Shipping":
      return "SHIPPING";
    case "Marketing":
      return "MARKETING";
    default:
      return "OTHER";
  }
}

export function parseExpenseMeta(note?: string | null) {
  let costType = "Variable";
  let paidBy = "Neuvante";
  let userMemo = "";
  let perfumeId = "";
  let lostMl = "";

  if (note) {
    const costMatch = note.match(/\[Cost:\s*([^\]]+)\]/i);
    if (costMatch) costType = costMatch[1].trim();

    const paidMatch = note.match(/\[PaidBy:\s*([^\]]+)\]/i);
    if (paidMatch) paidBy = paidMatch[1].trim();

    const perfumeMatch = note.match(/\[PerfumeId:\s*([^\]]+)\]/i);
    if (perfumeMatch) perfumeId = perfumeMatch[1].trim();

    const mlMatch = note.match(/\[LostMl:\s*([^\]]+)\]/i);
    if (mlMatch) lostMl = mlMatch[1].trim();

    userMemo = note
      .replace(/\[Cost:\s*[^\]]+\]/gi, "")
      .replace(/\[PaidBy:\s*[^\]]+\]/gi, "")
      .replace(/\[PerfumeId:\s*[^\]]+\]/gi, "")
      .replace(/\[LostMl:\s*[^\]]+\]/gi, "")
      .trim();
  }

  return { costType, paidBy, perfumeId, lostMl, userMemo };
}

// Retained for backward-compat in category filtering
export const EXPENSE_CATEGORIES = [
  { type: "PRODUCT" as ExpenseType, label: "Perfume Inventory", isGeneral: false },
  ...CATEGORY_OPTIONS.map((cat) => ({
    type: mapCategoryToBackendType(cat),
    label: cat,
    isGeneral: true,
  })),
];

/**
 * Single source of truth for resolving an expense's display category label.
 * Reused by the expenses table row, the category filter grouping, and the
 * "Spend by Category" KPI breakdown so all three always agree.
 */
export function getCategoryLabel(expense: Expense): string {
  if (expense.type === "PRODUCT") return "Perfume Inventory";
  return (
    expense.category ||
    expense.items?.[0]?.size ||
    EXPENSE_CATEGORIES.find((c) => c.type === expense.type)?.label ||
    expense.type
  );
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newExpense: Expense) => void;
}

export function AddExpenseModal({
  isOpen,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORY_OPTIONS[0]);
  const [expenseType, setExpenseType] = useState<string>(EXPENSE_TYPES[0]);
  const [amount, setAmount] = useState<number | string>("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");

  // Decant loss specific state
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [lostMl, setLostMl] = useState<number | string>("");

  useEffect(() => {
    if (
      isOpen &&
      (category === "Decant loss" || category === "Marketing") &&
      products.length === 0
    ) {
      getProductsAction({ limit: 1000 }).then((res) => {
        if (res.success && res.data?.products) {
          setProducts(res.data.products);
        }
      });
    }
  }, [isOpen, category, products.length]);

  useEffect(() => {
    if (isOpen) {
      const todayStr = new Date().toISOString().split("T")[0];
      setDescription("");
      setCategory(CATEGORY_OPTIONS[0]);
      setExpenseType(EXPENSE_TYPES[0]);
      setAmount("");
      setDate(todayStr);
      setNote("");
      setSelectedProductId("");
      setLostMl("");
    }
  }, [isOpen]);

  const handlePerfumeChange = (pId: string) => {
    setSelectedProductId(pId);
    const prod = products.find((p) => p.id === pId);
    if (!prod) {
      if (category === "Marketing") {
        setDescription("");
        setAmount("");
        setLostMl("");
      }
      return;
    }

    const prefix = category === "Marketing" ? "Marketing Sample" : "Decant Loss";

    if (lostMl && Number(lostMl) > 0) {
      const fullVariant = prod.variants?.find((v) => v.type === "FULL");
      const bottleSize = fullVariant?.ml || 100;
      const buyingPrice = Number(prod.buyingPrice) || fullVariant?.buyingPrice || 0;
      const costPerMl = bottleSize > 0 ? buyingPrice / bottleSize : 0;
      const calculatedCost = Math.ceil(costPerMl * Number(lostMl));

      if (calculatedCost > 0) {
        setAmount(calculatedCost);
      }
      setDescription(`${prefix} — ${prod.name} (${lostMl}ml)`);
    } else {
      setDescription(`${prefix} — ${prod.name}`);
    }
  };

  const handleLostMlChange = (mlVal: string) => {
    setLostMl(mlVal);
    const numMl = Number(mlVal);
    const prod = products.find((p) => p.id === selectedProductId);

    if (prod && numMl > 0) {
      const fullVariant = prod.variants?.find((v) => v.type === "FULL");
      const bottleSize = fullVariant?.ml || 100;
      const buyingPrice = Number(prod.buyingPrice) || fullVariant?.buyingPrice || 0;
      const costPerMl = bottleSize > 0 ? buyingPrice / bottleSize : 0;
      const calculatedCost = Math.ceil(costPerMl * numMl);

      if (calculatedCost > 0) {
        setAmount(calculatedCost);
      }
      const prefix = category === "Marketing" ? "Marketing Sample" : "Decant Loss";
      setDescription(`${prefix} — ${prod.name} (${numMl}ml)`);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const isLossOrMarketing = category === "Decant loss" || category === "Marketing";
    const hasPerfumeLoss =
      isLossOrMarketing &&
      !!selectedProductId &&
      !!lostMl &&
      Number(lostMl) > 0;

    if (category === "Decant loss") {
      if (!selectedProductId) {
        return toast.error("Please select a perfume for the decant loss.");
      }
      if (!lostMl || Number(lostMl) <= 0 || isNaN(Number(lostMl))) {
        return toast.error("Please enter the lost volume in ml.");
      }
      const prod = products.find((p) => p.id === selectedProductId);
      if (prod && prod.remainingMl && Number(lostMl) > Number(prod.remainingMl)) {
        return toast.error(
          `Lost volume (${lostMl}ml) exceeds available stock (${prod.remainingMl}ml).`
        );
      }
    } else if (category === "Marketing") {
      if (selectedProductId) {
        if (!lostMl || Number(lostMl) <= 0 || isNaN(Number(lostMl))) {
          return toast.error("Please enter the sample volume in ml.");
        }
        const prod = products.find((p) => p.id === selectedProductId);
        if (prod && prod.remainingMl && Number(lostMl) > Number(prod.remainingMl)) {
          return toast.error(
            `Sample volume (${lostMl}ml) exceeds available stock (${prod.remainingMl}ml).`
          );
        }
      }
    }

    if (!description.trim()) {
      return toast.error("Please enter a description (e.g. Decant atomizers x50)");
    }
    if (!amount || Number(amount) <= 0 || isNaN(Number(amount))) {
      return toast.error("Please enter an amount greater than 0.");
    }
    if (!date) {
      return toast.error("Please select a date.");
    }

    setLoading(true);

    const backendType = mapCategoryToBackendType(category);

    let formattedNote = note.trim();
    if (hasPerfumeLoss) {
      formattedNote = `${formattedNote} [PerfumeId: ${selectedProductId}] [LostMl: ${lostMl}]`.trim();
    }

    const payload = {
      type: backendType,
      category,
      costType: expenseType,
      date: new Date(date).toISOString(),
      logisticsCost: 0,
      note: formattedNote || null,
      productId: hasPerfumeLoss ? selectedProductId : undefined,
      lostMl: hasPerfumeLoss ? Number(lostMl) : undefined,
      items: [
        {
          productId: hasPerfumeLoss ? selectedProductId : undefined,
          name: description.trim(),
          bottleSizeMl: hasPerfumeLoss ? Number(lostMl) : undefined,
          size: hasPerfumeLoss ? `${lostMl}ml` : category,
          unitPrice: Number(amount),
          quantity: 1,
        },
      ],
    };

    try {
      const res = await createExpenseAction(payload);

      if (res.success && res.data) {
        toast.success(
          hasPerfumeLoss
            ? `${category === "Marketing" ? "Marketing sample" : "Decant loss"} recorded & ${lostMl}ml deducted from stock.`
            : "Expense recorded successfully."
        );
        onSuccess(res.data);
        onClose();
      } else {
        toast.error(res.error || "Failed to save expense record.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-white p-6 rounded-[4px] shadow-lg border border-neutral-200 font-sans">
        <DialogHeader className="border-b border-neutral-100 pb-3">
          <DialogTitle className="text-base font-bold text-neutral-900">
            Add Expense
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          {/* Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const newCat = e.target.value;
                  setCategory(newCat);
                  if (
                    (newCat === "Decant loss" || newCat === "Marketing") &&
                    products.length === 0
                  ) {
                    getProductsAction({ limit: 1000 }).then((res) => {
                      if (res.success && res.data?.products) {
                        setProducts(res.data.products);
                      }
                    });
                  }
                  if (newCat === "Marketing") {
                    setExpenseType("Marketing");
                  }
                }}
                className="h-9 w-full border border-neutral-300 text-xs font-medium text-neutral-900 rounded-[4px] bg-white px-3 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-none"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Cost type
              </label>
              <select
                value={expenseType}
                onChange={(e) => setExpenseType(e.target.value)}
                className="h-9 w-full border border-neutral-300 text-xs font-medium text-neutral-900 rounded-[4px] bg-white px-3 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-none"
              >
                {EXPENSE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Decant Loss & Marketing Sample Stock Deduction */}
          {(category === "Decant loss" || category === "Marketing") && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-[4px] p-3 space-y-3">
              <div className="flex items-center gap-1.5 text-amber-900 text-xs font-semibold">
                <Droplet size={14} className="text-amber-600" />
                <span>
                  {category === "Marketing"
                    ? "Perfume PR Sample / Giveaway & Stock Deduction (Optional)"
                    : "Perfume Decant Loss & Stock Deduction"}
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                  Select Perfume {category === "Decant loss" && <span className="text-red-500">*</span>}
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handlePerfumeChange(e.target.value)}
                  className="h-9 w-full border border-neutral-300 text-xs font-medium text-neutral-900 rounded-[4px] bg-white px-3 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-none"
                >
                  <option value="">
                    {category === "Marketing"
                      ? "-- None (General marketing / Ads spend) --"
                      : "-- Select perfume with decant loss --"}
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.remainingMl || 0}ml left)
                    </option>
                  ))}
                </select>
                {category === "Marketing" && !selectedProductId && (
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Select a perfume if giving away samples to auto-calculate cost and deduct stock. Leave empty for ads or other cash expenses.
                  </p>
                )}
              </div>

              {(category === "Decant loss" || selectedProductId) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                      {category === "Marketing" ? "Sample Volume (ml)" : "Lost Volume (ml)"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      step="1"
                      min="1"
                      max={selectedProduct ? selectedProduct.remainingMl : undefined}
                      value={lostMl}
                      onChange={(e) => handleLostMlChange(e.target.value)}
                      placeholder="e.g. 5"
                      className="h-9 border-neutral-300 text-xs font-mono rounded-[4px] bg-white focus-visible:ring-1 focus-visible:ring-neutral-900 shadow-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                      Available in Stock
                    </label>
                    <div className="h-9 px-3 flex items-center bg-white border border-neutral-200 rounded-[4px] text-xs font-mono text-neutral-600">
                      {selectedProduct ? `${selectedProduct.remainingMl || 0} ml left` : "—"}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
              Description <span className="text-red-500">*</span>
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Decant atomizers x50"
              className="h-9 border-neutral-300 text-xs rounded-[4px] focus-visible:ring-1 focus-visible:ring-neutral-900 shadow-none"
              autoFocus
            />
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Amount (৳) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="h-9 border-neutral-300 text-xs font-mono rounded-[4px] focus-visible:ring-1 focus-visible:ring-neutral-900 shadow-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Date <span className="text-red-500">*</span>
              </label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 border-neutral-300 text-xs rounded-[4px] focus-visible:ring-1 focus-visible:ring-neutral-900 shadow-none"
              />
            </div>
          </div>




          {/* Note / Memo */}
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1 block">
              Note (optional)
            </label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. bought from Chawkbazar, receipt #104"
              className="min-h-[50px] border-neutral-300 text-xs rounded-[4px] shadow-none"
            />
          </div>

          <DialogFooter className="border-t border-neutral-100 pt-3 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs border-neutral-300 text-neutral-700 h-8 rounded-[4px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={loading}
              className="text-xs bg-neutral-900 hover:bg-black text-white font-medium h-8 px-4 rounded-[4px]"
            >
              {loading ? (
                <Loader2 size={13} className="animate-spin mr-1.5" />
              ) : null}
              Add expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
