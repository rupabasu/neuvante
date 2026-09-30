"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  updateExpenseAction,
  type Expense,
} from "@/actions/expenses";
import { getProductsAction, type Product } from "@/actions/products";
import {
  CATEGORY_OPTIONS,
  EXPENSE_TYPES,
  mapCategoryToBackendType,
  parseExpenseMeta,
} from "./AddExpenseModal";
import { ArrowLeft, Droplet, Loader2, Receipt } from "lucide-react";
import { toast } from "sonner";

interface Props {
  expense: Expense;
}

export function EditExpenseClient({ expense }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const firstItem = expense.items?.[0];
  const parsed = parseExpenseMeta(expense.note);

  const [description, setDescription] = useState(firstItem?.name || "");
  const [category, setCategory] = useState<string>(
    (expense.category as string) || firstItem?.size || CATEGORY_OPTIONS[0]
  );
  const [expenseType, setExpenseType] = useState<string>(
    (expense.costType as string) || parsed.costType
  );
  const [amount, setAmount] = useState<number | string>(
    firstItem?.unitPrice || expense.totalAmount || ""
  );
  const [date, setDate] = useState(
    new Date(expense.date).toISOString().split("T")[0]
  );
  const [note, setNote] = useState(parsed.userMemo || expense.note || "");

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    parsed.perfumeId || firstItem?.productId || ""
  );
  const [lostMl, setLostMl] = useState<number | string>(() => {
    if (parsed.lostMl) return parsed.lostMl;
    if (firstItem?.bottleSizeMl) return firstItem.bottleSizeMl;
    if (firstItem?.size && firstItem.size.endsWith("ml")) {
      const parsedMl = parseFloat(firstItem.size);
      if (!isNaN(parsedMl)) return parsedMl;
    }
    return "";
  });

  useEffect(() => {
    getProductsAction({ limit: 1000 }).then((res) => {
      if (res.success && res.data?.products) {
        setProducts(res.data.products);
      }
    });
  }, []);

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

  const handleSave = async () => {
    const isLossOrMarketing = category === "Decant loss" || category === "Marketing";
    const hasPerfumeLoss =
      isLossOrMarketing && !!selectedProductId && !!lostMl && Number(lostMl) > 0;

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
          id: firstItem?.id,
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
      const res = await updateExpenseAction(expense.id, payload);
      if (res.success && res.data) {
        toast.success("Expense record updated.");
        router.push("/admin/expenses");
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
    <div className="space-y-6 font-sans">
      {/* Sticky header, matching the consignment edit page's pattern */}
      <div className="sticky top-0 z-30 -mt-6 -mx-6 px-6 pt-6 pb-4 bg-gray-100/95 backdrop-blur-md border-b border-neutral-200/80 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              onClick={() => router.push("/admin/expenses")}
              className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-8 w-8 p-0 rounded-[4px] hover:bg-neutral-200 shrink-0"
              disabled={loading}
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-900">
                Edit Expense
              </h1>
              <p className="text-xs text-neutral-500 mt-0.5">
                Update this expense record&apos;s category, amount, and notes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/admin/expenses")}
              className="flex items-center gap-1 cursor-pointer text-xs border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 h-8 rounded-[4px] shadow-none"
              disabled={loading}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-neutral-500" />
              Discard
            </Button>

            <Button
              size="sm"
              onClick={handleSave}
              disabled={loading}
              className="flex items-center gap-1.5 cursor-pointer bg-neutral-900 hover:bg-black text-white font-medium text-xs h-8 px-3 rounded-[4px] shadow-none"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <Receipt className="w-3.5 h-3.5" />
              )}
              Save changes
            </Button>
          </div>
        </div>
      </div>

      <Card className="border border-neutral-200 shadow-none bg-white rounded-lg max-w-2xl">
        <CardContent className="p-5 space-y-4">
          {/* Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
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
        </CardContent>
      </Card>
    </div>
  );
}
