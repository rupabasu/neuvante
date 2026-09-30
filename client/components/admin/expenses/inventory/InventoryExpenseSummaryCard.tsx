"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/data/products";

interface Props {
  logisticsCost: number | string;
  setLogisticsCost: (val: number | string) => void;
  inventoryItemsSubtotal: number;
  inventoryGrandTotal: number;
  totalVolumeMl?: number;
}

export function InventoryExpenseSummaryCard({
  logisticsCost,
  setLogisticsCost,
  inventoryItemsSubtotal,
  inventoryGrandTotal,
  totalVolumeMl = 0,
}: Props) {
  return (
    <div className="bg-white border border-neutral-200 rounded-[4px] p-5 space-y-4 shadow-none font-sans">
      <h2 className="text-sm font-semibold text-neutral-900 border-b border-neutral-100 pb-2.5">
        Logistics, Freight & Summary
      </h2>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-medium text-neutral-700 mb-1 block">
            Courier / Air Freight / Customs (৳)
          </label>
          <Input
            type="number"
            placeholder="0.00"
            value={logisticsCost}
            onChange={(e) => setLogisticsCost(e.target.value)}
            className="h-9 text-xs font-mono text-neutral-900 border-neutral-300 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px] bg-white shadow-none"
          />
        </div>

        {/* Financial Breakdown */}
        <div className="space-y-2.5 bg-neutral-50/70 p-3.5 border border-neutral-200 rounded-[4px] text-xs">
          <div className="flex justify-between text-neutral-600">
            <span>Perfumes Subtotal</span>
            <span className="font-mono tabular-nums font-semibold text-neutral-900">
              {formatPrice(inventoryItemsSubtotal)}
            </span>
          </div>

          <div className="flex justify-between text-neutral-600">
            <span>Logistics & Freight</span>
            <span className="font-mono tabular-nums font-semibold text-neutral-900">
              {formatPrice(Number(logisticsCost) || 0)}
            </span>
          </div>

          {totalVolumeMl > 0 && (
            <div className="flex justify-between text-neutral-600">
              <span>Total Volume Inflow</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-700">
                {totalVolumeMl} ml
              </span>
            </div>
          )}

          <div className="border-t border-neutral-200 pt-2 flex justify-between font-bold text-neutral-900 text-sm">
            <span>Total Expenditure</span>
            <span className="font-mono tabular-nums text-base">
              {formatPrice(inventoryGrandTotal)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
