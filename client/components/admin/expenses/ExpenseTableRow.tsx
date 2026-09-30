"use client";

import React from "react";
import { Expense } from "@/actions/expenses";
import { getCategoryLabel, parseExpenseMeta } from "./AddExpenseModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/data/products";
import {
  ChevronDown,
  ChevronUp,
  Edit2,
  Trash2,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface ExpenseTableRowProps {
  expense: Expense;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  onDelete: (id: string) => void;
  onConfirmLot?: (expense: Expense) => void;
  isConfirming?: boolean;
}

export function ExpenseTableRow({
  expense,
  isExpanded,
  onToggleExpand,
  onDelete,
  onConfirmLot,
  isConfirming = false,
}: ExpenseTableRowProps) {
  const formattedDate = new Date(expense.date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const parsed = parseExpenseMeta(expense.note);
  const costType =
    expense.type === "PRODUCT"
      ? "Variable"
      : expense.costType || parsed.costType || "Variable";
  const paidBy =
    expense.paidBy || parsed.paidBy || expense.items?.[0]?.source || "—";

  // Category display
  const categoryLabel = getCategoryLabel(expense);

  // Description / item summary
  const itemSummary =
    expense.items?.[0]?.name ||
    (expense.items && expense.items.length > 0
      ? expense.items
          .map((i) => i.name || i.size)
          .filter(Boolean)
          .join(", ")
      : "No description");

  // Check if lot is pending
  const hasPendingLot =
    expense.productLot && expense.productLot.status === "PENDING";

  return (
    <React.Fragment>
      <tr
        onClick={() => onToggleExpand(expense.id)}
        className="hover:bg-neutral-50/70 transition-colors cursor-pointer select-none"
      >
        {/* Date */}
        <td className="py-3 px-4 font-medium text-neutral-800 whitespace-nowrap">
          {formattedDate}
        </td>

        {/* Category Badge */}
        <td className="py-3 px-4 whitespace-nowrap">
          <Badge
            variant="outline"
            className="text-[11px] font-medium py-0.5 px-2 rounded-[4px] border-neutral-200 text-neutral-700 bg-neutral-50 shadow-none"
          >
            {categoryLabel}
          </Badge>
        </td>

        {/* Cost Type */}
        <td className="py-3 px-4 whitespace-nowrap">
          <span
            className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold border ${
              costType === "One-time"
                ? "bg-purple-50 text-purple-700 border-purple-200"
                : costType === "Marketing"
                ? "bg-pink-50 text-pink-700 border-pink-200"
                : costType === "Stall"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : costType === "Monthly"
                ? "bg-blue-50 text-blue-700 border-blue-200"
                : "bg-neutral-50 text-neutral-700 border-neutral-200"
            }`}
          >
            {costType}
          </span>
        </td>

        {/* Description & Notes */}
        <td className="py-3 px-4 max-w-xs md:max-w-md">
          <div className="flex flex-col">
            <span className="font-medium text-neutral-900 truncate">
              {itemSummary}
            </span>
            {parsed.userMemo && (
              <span className="text-[11px] text-neutral-500 truncate mt-0.5">
                {parsed.userMemo}
              </span>
            )}
            {expense.productLot && (
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-neutral-400">
                  Lot: {expense.productLot.title || expense.productLot.lotNumber}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-[4px] text-[9px] font-bold uppercase tracking-wider border ${
                    expense.productLot.status === "PENDING"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : expense.productLot.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-blue-50 text-blue-800 border-blue-200"
                  }`}
                >
                  {expense.productLot.status}
                </span>
              </div>
            )}
          </div>
        </td>

        {/* Total Amount */}
        <td className="py-3 px-4 text-right font-mono font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
          {formatPrice(expense.totalAmount)}
        </td>

        {/* Actions */}
        <td
          className="py-3 px-4 text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-center gap-1.5">
            {/* Confirm Lot Button (for PENDING lots) */}
            {hasPendingLot && onConfirmLot && (
              <Button
                size="sm"
                onClick={() => onConfirmLot(expense)}
                disabled={isConfirming}
                className="h-6 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[4px] text-[10px] font-semibold gap-1 cursor-pointer shadow-none"
                title="Confirm lot and credit inventory stock"
              >
                {isConfirming ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={11} />
                )}
                Confirm Lot
              </Button>
            )}

            <button
              onClick={() => onToggleExpand(expense.id)}
              className="p-1 text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer"
              title={isExpanded ? "Collapse" : "Expand"}
            >
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <a
              href={`/admin/expenses/${expense.id}/edit`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer"
              title="Edit"
            >
              <Edit2 size={13} />
            </a>

            <button
              onClick={() => onDelete(expense.id)}
              className="p-1 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
              title="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </td>
      </tr>

      {/* Expandable Accordion Sub-table */}
      {isExpanded && (
        <tr className="bg-neutral-50/50">
          <td colSpan={6} className="p-3">
            <div className="bg-white rounded-[4px] border border-neutral-200 overflow-hidden shadow-none">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] font-semibold text-neutral-500 uppercase">
                    <th className="py-2 px-3 pl-4">Description</th>
                    <th className="py-2 px-3">
                      {expense.type === "PRODUCT" ? "Bottle Size (ml)" : "Spec / Category"}
                    </th>
                    <th className="py-2 px-3 text-right">Unit Price</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    {expense.type === "PRODUCT" && (
                      <th className="py-2 px-3 text-right">Cost / ml</th>
                    )}
                    <th className="py-2 px-3 text-right pr-4">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 font-sans">
                  {expense.items && expense.items.length > 0 ? (
                    expense.items.map((item, i) => {
                      const matchedLotItem = expense.productLot?.items?.find(
                        (li) => li.productId === item.id || li.product?.name === item.name
                      );
                      const ml = matchedLotItem?.bottleSizeMl || item.size;
                      const costPerMl = matchedLotItem?.costPerMl;

                      return (
                        <tr key={i} className="hover:bg-neutral-50/30">
                          <td className="py-2 px-3 pl-4 font-medium text-neutral-800">
                            {item.name || "—"}
                          </td>
                          <td className="py-2 px-3 text-neutral-600">
                            {ml ? (typeof ml === "number" ? `${ml} ml` : ml) : "—"}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-neutral-700">
                            {formatPrice(item.unitPrice)}
                          </td>
                          <td className="py-2 px-3 text-center font-mono text-neutral-700">
                            {item.quantity}
                          </td>
                          {expense.type === "PRODUCT" && (
                            <td className="py-2 px-3 text-right font-mono text-neutral-500 text-[11px]">
                              {costPerMl ? `৳${Number(costPerMl).toFixed(2)}/ml` : "—"}
                            </td>
                          )}
                          <td className="py-2 px-3 text-right pr-4 font-mono font-medium text-neutral-900">
                            {formatPrice(item.totalPrice)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={expense.type === "PRODUCT" ? 6 : 5}
                        className="py-3 px-4 text-center text-neutral-400 text-xs italic"
                      >
                        No items detailed
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  );
}
