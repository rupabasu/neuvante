"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  date: string;
  setDate: (val: string) => void;
  supplier: string;
  setSupplier: (val: string) => void;
  lotTitle: string;
  setLotTitle: (val: string) => void;
  note: string;
  setNote: (val: string) => void;
}

export function ConsignmentVendorCard({
  date,
  setDate,
  supplier,
  setSupplier,
  lotTitle,
  setLotTitle,
  note,
  setNote,
}: Props) {
  return (
    <div className="bg-white border border-neutral-200 rounded-[4px] p-5 space-y-4 shadow-none font-sans">
      <h2 className="text-sm font-semibold text-neutral-900 border-b border-neutral-100 pb-2.5">
        Distributor & Batch Shipment Details
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium text-neutral-700 mb-1 block">
            Purchase Date <span className="text-red-500">*</span>
          </label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 border-neutral-300 text-xs text-neutral-900 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px] shadow-none"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-neutral-700 mb-1 block">
            Supplier / Distributor
          </label>
          <Input
            placeholder="e.g. Givaudan, Dubai Importer, Fragrance World"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="h-9 border-neutral-300 text-xs text-neutral-900 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px] shadow-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-neutral-700 mb-1 block">
            Batch / Lot Reference Title
          </label>
          <Input
            placeholder="e.g. Batch #Fall-2026 Import"
            value={lotTitle}
            onChange={(e) => setLotTitle(e.target.value)}
            className="h-9 border-neutral-300 text-xs text-neutral-900 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px] shadow-none"
          />
          <p className="text-[11px] text-neutral-400 mt-1">
            This reference will identify the inventory lot when confirming stock and calculating decant costs.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-neutral-700 mb-1 block">
            Shipment Notes / Memos
          </label>
          <Textarea
            placeholder="e.g. Air freight tracking #, customs clearance memo, payment receipt reference..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-[64px] border-neutral-300 text-xs text-neutral-900 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px] shadow-none"
          />
        </div>
      </div>
    </div>
  );
}
