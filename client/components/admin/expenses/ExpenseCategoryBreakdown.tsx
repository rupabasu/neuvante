"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/data/products";
import { Expense } from "@/actions/expenses";
import { getCategoryLabel } from "./AddExpenseModal";

interface ExpenseKpiGridProps {
  totalExpenditure: number;
  totalLogisticsCost: number;
  /** Expenses already narrowed to the selected date/period (but NOT by category/cost type/search). */
  expenses: Expense[];
}

/**
 * Unified KPI card grid: the 3 fixed summary cards (Total Expenditure, Logistics
 * & Freight, Records Logged) followed by one card per category present in the
 * given (period-filtered) expense set — all the same size, in one grid. Stays
 * independent of whatever Category/Cost Type/Search filters are applied to the
 * table below; categories with zero matching records are omitted, and the
 * category cards are sorted by total descending.
 */
export function ExpenseCategoryBreakdown({
  totalExpenditure,
  totalLogisticsCost,
  expenses,
}: ExpenseKpiGridProps) {
  const categoryTotals = useMemo(() => {
    const groups = new Map<string, { total: number; count: number }>();
    for (const expense of expenses) {
      const label = getCategoryLabel(expense);
      const existing = groups.get(label) || { total: 0, count: 0 };
      existing.total += Number(expense.totalAmount) || 0;
      existing.count += 1;
      groups.set(label, existing);
    }
    return Array.from(groups.entries())
      .map(([label, data]) => ({ label, ...data }))
      .sort((a, b) => b.total - a.total);
  }, [expenses]);

  const cards = [
    { label: "Total Expenditure", value: formatPrice(totalExpenditure), sublabel: undefined as string | undefined },
    { label: "Logistics & Freight Costs", value: formatPrice(totalLogisticsCost), sublabel: undefined as string | undefined },
    { label: "Expense Records Logged", value: `${expenses.length}`, sublabel: expenses.length === 1 ? "entry" : "entries" },
    ...categoryTotals.map((cat) => ({
      label: cat.label,
      value: formatPrice(cat.total),
      sublabel: `${cat.count} ${cat.count === 1 ? "entry" : "entries"}`,
    })),
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 font-sans">
      {cards.map((card, i) => (
        <Card
          key={`${card.label}-${i}`}
          className="border border-neutral-200 bg-white p-3 rounded-[4px] shadow-none flex flex-col justify-between gap-1"
        >
          <span className="text-[11px] font-medium text-neutral-500 truncate" title={card.label}>
            {card.label}
          </span>
          <div className="text-base font-semibold text-neutral-900 font-mono tabular-nums truncate">
            {card.value}
          </div>
          {card.sublabel && (
            <span className="text-[10px] text-neutral-400">{card.sublabel}</span>
          )}
        </Card>
      ))}
    </div>
  );
}
