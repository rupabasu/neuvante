"use client";

import React, { useState } from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const METRIC_EXPLANATIONS: Record<string, string> = {
  "Total Expenditure":
    "All combined purchase costs including perfume lots, decant bottles, packaging, freight, and general overhead for the selected period.",
  "One-time Expenses":
    "Non-recurring capital and setup expenses (e.g. equipment, booth materials, signage, and one-time purchases).",
  "Variable Expenses":
    "Operational costs that fluctuate directly with sales and orders (e.g. perfume stock, decant bottles, shipping, stickers).",
  "Logistics & Freight Costs":
    "Total courier shipping, cargo, and import freight charges logged across purchases.",
  "Expense Records Logged":
    "Total count of individual expense bills, invoices, and consignment records matching active filters.",
};

interface MetricTooltipProps {
  content?: string;
  title?: string;
  className?: string;
  iconClassName?: string;
}

export function MetricTooltip({
  content,
  title,
  className,
  iconClassName,
}: MetricTooltipProps) {
  const [show, setShow] = useState(false);
  const text = content || (title ? METRIC_EXPLANATIONS[title] : "");

  if (!text) return null;

  return (
    <span
      className="relative inline-flex items-center ml-1 select-none"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className={cn(
          "inline-flex items-center justify-center p-0.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors focus:outline-none cursor-pointer shrink-0",
          className
        )}
        aria-label="Metric information"
      >
        <HelpCircle className={cn("w-3.5 h-3.5", iconClassName)} />
      </button>

      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-56 p-2 bg-neutral-900 text-white text-[11px] leading-relaxed rounded-[4px] shadow-lg border border-neutral-800 z-50 pointer-events-none text-left">
          {text}
        </span>
      )}
    </span>
  );
}
