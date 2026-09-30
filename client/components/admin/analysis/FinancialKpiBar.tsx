"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  DollarSign,
  TrendingUp,
  Receipt,
  Package,
  Layers,
  Wallet,
  Scale,
  Sparkles,
} from "lucide-react";
import { FinancialStats } from "@/actions/dashboard";

interface Props {
  stats: FinancialStats | null;
  loading: boolean;
  oneTimeExpenses?: number;
  variableExpenses?: number;
}

export function FinancialKpiBar({
  stats,
  loading,
  oneTimeExpenses = 0,
  variableExpenses,
}: Props) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 min-[1500px]:grid-cols-9 gap-2.5 font-sans financial-kpi-grid">
        {Array.from({ length: 9 }).map((_, i) => (
          <Card
            key={i}
            className="overflow-hidden border border-neutral-200/80 bg-white shadow-xs rounded-[4px] h-[92px] p-3"
          >
            <div className="space-y-2 h-full flex flex-col justify-between">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-2.5 w-12" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  // Extract financial values with safe fallbacks
  const revenue = stats?.totalRevenue ?? 0;
  const cogs = stats?.cogs ?? 0;
  const grossProfit = stats?.grossProfit ?? Math.max(0, revenue - cogs);
  const expenses = stats?.expenses ?? 0;
  const effectiveVariable =
    variableExpenses !== undefined ? variableExpenses : Math.max(0, expenses - oneTimeExpenses);
  const netProfit = stats?.netProfit ?? grossProfit - expenses;
  const netMargin =
    stats?.netMargin !== undefined
      ? stats.netMargin
      : revenue > 0
      ? Math.round((netProfit / revenue) * 1000) / 10
      : 0;
  const inventoryValue = stats?.inventoryValueAtCost ?? 0;
  const cashOnHand = stats?.cashOnHand ?? 0;

  const cards = [
    {
      label: "REVENUE",
      value: `৳${revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: null,
      accent: "neutral",
      icon: DollarSign,
    },
    {
      label: "COST OF GOODS",
      value: `৳${cogs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: null,
      accent: "neutral",
      icon: Scale,
    },
    {
      label: "GROSS PROFIT",
      value: `৳${grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: null,
      accent: grossProfit >= 0 ? "emerald" : "rose",
      icon: TrendingUp,
    },
    {
      label: "TOTAL EXPENSES",
      value: `৳${expenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: null,
      accent: "neutral",
      icon: Receipt,
    },
    {
      label: "ONE-TIME EXP.",
      value: `৳${oneTimeExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "non-recurring",
      accent: "neutral",
      icon: Sparkles,
    },
    {
      label: "VARIABLE EXP.",
      value: `৳${effectiveVariable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "operational",
      accent: "neutral",
      icon: Layers,
    },
    {
      label: "NET PROFIT",
      value: `৳${netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: `${netMargin}% margin`,
      accent: netProfit >= 0 ? "emerald" : "rose",
      icon: TrendingUp,
    },
    {
      label: "INVENTORY VALUE",
      value: `৳${inventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "at cost",
      accent: "neutral",
      icon: Package,
    },
    {
      label: "CASH ON HAND",
      value: `৳${cashOnHand.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "liquid cash",
      accent: cashOnHand >= 0 ? "emerald" : "rose",
      icon: Wallet,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 min-[1500px]:grid-cols-9 gap-2.5 font-sans financial-kpi-grid">
      {cards.map((card, idx) => (
        <Card
          key={idx}
          className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] hover:shadow-md transition-all min-h-[96px] p-3 flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider leading-none truncate">
              {card.label}
            </span>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <card.icon className="w-3.5 h-3.5 text-neutral-400" />
            </div>
          </div>

          <div className="space-y-1 mt-1">
            <div
              className={cn(
                "text-base sm:text-lg font-bold tracking-tight leading-none font-sans tabular-nums",
                card.accent === "emerald" && "text-emerald-700",
                card.accent === "rose" && "text-red-700",
                card.accent === "neutral" && "text-neutral-900"
              )}
            >
              {card.value}
            </div>

            {card.subtext ? (
              <p
                className={cn(
                  "text-[10px] font-medium leading-none font-sans",
                  card.accent === "emerald"
                    ? "text-emerald-600 font-semibold"
                    : card.accent === "rose"
                    ? "text-red-600 font-semibold"
                    : "text-neutral-400"
                )}
              >
                {card.subtext}
              </p>
            ) : (
              <div className="h-[10px]" />
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
