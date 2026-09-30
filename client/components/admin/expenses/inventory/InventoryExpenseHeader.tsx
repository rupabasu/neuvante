"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, Loader2 } from "lucide-react";

interface Props {
  isEdit: boolean;
  loading: boolean;
  loadingExpense: boolean;
  onBack: () => void;
  onSave: () => void;
}

export function InventoryExpenseHeader({
  isEdit,
  loading,
  loadingExpense,
  onBack,
  onSave,
}: Props) {
  return (
    <div className="sticky top-0 z-30 -mt-6 -mx-6 px-6 pt-6 pb-4 bg-gray-100/95 backdrop-blur-md border-b border-neutral-200/80 transition-all font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={onBack}
            className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-8 w-8 p-0 rounded-[4px] hover:bg-neutral-200 shrink-0"
            disabled={loading}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900">
              {isEdit ? "Edit Perfume Consignment" : "New Perfume Consignment"}
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              {isEdit
                ? "Update batch shipment details, supplier invoice, and perfume stock lots"
                : "Record perfume batch shipment, distributor invoice, and inventory lot volumes (ml)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            className="flex items-center gap-1 cursor-pointer text-xs border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 h-8 rounded-[4px] shadow-none"
            disabled={loading}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-neutral-500" />
            Discard
          </Button>

          <Button
            size="sm"
            onClick={onSave}
            disabled={loading || loadingExpense}
            className="flex items-center gap-1.5 cursor-pointer bg-neutral-900 hover:bg-black text-white font-medium text-xs h-8 px-3 rounded-[4px] shadow-none"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
            ) : (
              <Package className="w-3.5 h-3.5" />
            )}
            {isEdit ? "Update Consignment" : "Save Consignment Expense"}
          </Button>
        </div>
      </div>
    </div>
  );
}
