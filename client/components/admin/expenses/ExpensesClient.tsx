"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Expense,
  getExpensesAction,
  deleteExpenseAction,
  confirmExpenseLotsAction,
} from "@/actions/expenses";
import {
  AddExpenseModal,
  CATEGORY_OPTIONS,
  EXPENSE_TYPES,
  parseExpenseMeta,
} from "./AddExpenseModal";
import { ExpenseCategoryBreakdown } from "./ExpenseCategoryBreakdown";
import { ExpenseTableRow } from "./ExpenseTableRow";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { InfiniteScrollStatus } from "@/components/ui/infinite-scroll-status";
import { Plus, Search, RotateCw, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  initialExpenses: Expense[];
}

type DateFilterType = "ALL" | "TODAY" | "WEEK" | "MONTH" | "YEAR" | "CUSTOM";

function checkDateFilter(
  dateStr: string,
  dateFilter: DateFilterType,
  startDate?: string,
  endDate?: string
): boolean {
  if (dateFilter === "ALL") return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;

  const now = new Date();

  if (dateFilter === "TODAY") {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }

  if (dateFilter === "WEEK") {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - diffToMonday,
      0, 0, 0, 0
    );
    const sunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + 6,
      23, 59, 59, 999
    );
    return d >= monday && d <= sunday;
  }

  if (dateFilter === "MONTH") {
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  }

  if (dateFilter === "YEAR") {
    return d.getFullYear() === now.getFullYear();
  }

  if (dateFilter === "CUSTOM") {
    let valid = true;
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      if (d < s) valid = false;
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      if (d > e) valid = false;
    }
    return valid;
  }

  return true;
}

export function ExpensesClient({ initialExpenses }: Props) {
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [activeCostType, setActiveCostType] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilterType>("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Pagination & Infinite Scroll State
  const [visibleCount, setVisibleCount] = useState(30);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Delete Confirmation State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Lot Confirmation State
  const [confirmingExpenseId, setConfirmingExpenseId] = useState<string | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await getExpensesAction();
      if (res.success && res.data) {
        setExpenses(res.data);
        toast.success("Expenses refreshed");
      } else {
        toast.error(res.error || "Failed to refresh expenses");
      }
    } catch {
      toast.error("Failed to refresh expenses");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Date Filter logic
  const expensesFilteredByDate = useMemo(() => {
    return expenses.filter((e) =>
      checkDateFilter(e.date, dateFilter, startDate, endDate)
    );
  }, [expenses, dateFilter, startDate, endDate]);

  // High-level Metrics (Total Expenditure, Logistics & Freight)
  const totalExpenditure = useMemo(() => {
    return expensesFilteredByDate.reduce(
      (acc, e) => acc + (Number(e.totalAmount) || 0),
      0
    );
  }, [expensesFilteredByDate]);

  const totalLogisticsCost = useMemo(() => {
    return expensesFilteredByDate.reduce(
      (acc, e) => acc + (Number(e.logisticsCost) || 0),
      0
    );
  }, [expensesFilteredByDate]);

  // Search & filter list
  const filteredExpenses = useMemo(() => {
    return expensesFilteredByDate
      .filter((e) => {
        if (activeCategory === "ALL") return true;
        if (activeCategory === "PRODUCT") return e.type === "PRODUCT";
        const cat = e.category || e.items?.[0]?.size || e.type;
        return cat === activeCategory;
      })
      .filter((e) => {
        if (activeCostType === "ALL") return true;
        const meta = parseExpenseMeta(e.note);
        const costType = e.type === "PRODUCT" ? "Variable" : e.costType || meta.costType;
        return costType === activeCostType;
      })
      .filter((e) => {
        if (!search.trim()) return true;
        const term = search.toLowerCase();
        const meta = parseExpenseMeta(e.note);
        const matchNote = e.note?.toLowerCase().includes(term);
        const matchCategory = e.category?.toLowerCase().includes(term);
        const matchPaidBy = (e.paidBy || meta.paidBy)?.toLowerCase().includes(term);
        const matchCostType = (e.costType || meta.costType)?.toLowerCase().includes(term);
        const matchLot =
          e.productLot?.title?.toLowerCase().includes(term) ||
          e.productLot?.lotNumber?.toLowerCase().includes(term) ||
          e.productLot?.supplier?.toLowerCase().includes(term);
        const matchItem = e.items?.some(
          (item) =>
            item.name?.toLowerCase().includes(term) ||
            item.size?.toLowerCase().includes(term) ||
            item.source?.toLowerCase().includes(term)
        );
        return matchNote || matchCategory || matchPaidBy || matchCostType || matchLot || matchItem;
      });
  }, [expensesFilteredByDate, activeCategory, activeCostType, search]);

  useEffect(() => {
    setVisibleCount(30);
  }, [activeCategory, activeCostType, dateFilter, search, startDate, endDate]);

  const hasMore = visibleCount < filteredExpenses.length;
  const displayedExpenses = filteredExpenses.slice(0, visibleCount);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loadingMore) {
      setLoadingMore(true);
      setTimeout(() => {
        setVisibleCount((prev) => Math.min(prev + 30, filteredExpenses.length));
        setLoadingMore(false);
      }, 150);
    }
  }, [hasMore, loadingMore, filteredExpenses.length]);

  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    hasMore,
    isLoading: loadingMore,
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddSuccess = (newExpense: Expense) => {
    setExpenses((prev) => {
      const exists = prev.find((e) => e.id === newExpense.id);
      if (exists) {
        return prev.map((e) => (e.id === newExpense.id ? newExpense : e));
      }
      return [newExpense, ...prev];
    });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);

    const res = await deleteExpenseAction(deleteId);
    if (res.success) {
      toast.success("Expense record deleted.");
      setExpenses((prev) => prev.filter((e) => e.id !== deleteId));
      setDeleteId(null);
    } else {
      toast.error(res.error || "Failed to delete expense record.");
    }
    setDeleteLoading(false);
  };

  const handleConfirmLot = async (expense: Expense) => {
    setConfirmingExpenseId(expense.id);
    try {
      const res = await confirmExpenseLotsAction(expense.id);
      if (res.success && res.data) {
        toast.success(
          "Consignment confirmed! Stock and liquid volume (ml) credited to inventory."
        );
        setExpenses((prev) =>
          prev.map((e) => (e.id === expense.id ? res.data! : e))
        );
      } else {
        toast.error(res.error || "Failed to confirm consignment lot.");
      }
    } catch {
      toast.error("An unexpected error occurred while confirming lot.");
    } finally {
      setConfirmingExpenseId(null);
    }
  };

  const hasActiveFilters =
    activeCategory !== "ALL" ||
    activeCostType !== "ALL" ||
    dateFilter !== "ALL" ||
    search.trim() !== "";

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900">
            Expenses
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Track and manage operational costs, one-time investments, decant supplies, and perfume consignments
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-9 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-medium cursor-pointer rounded-[4px] shadow-none"
            title="Refresh expenses list"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-500 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            variant="outline"
            onClick={() => setIsModalOpen(true)}
            className="h-9 px-3.5 text-xs font-medium border-neutral-300 text-neutral-800 hover:bg-neutral-50 rounded-[4px] cursor-pointer shadow-none"
          >
            <Plus className="h-3.5 w-3.5 mr-1 text-neutral-600" /> Add Expense
          </Button>

          <Button
            asChild
            className="h-9 px-3.5 text-xs font-medium bg-neutral-900 hover:bg-black text-white rounded-[4px] cursor-pointer shadow-none"
          >
            <Link href="/admin/expenses/inventory/new">
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Consignment Expense
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI cards: 3 fixed summary cards + one per category, all same size.
          Always reflect every category/cost type/search term for the selected
          period — only the Period filter narrows these. */}
      <ExpenseCategoryBreakdown
        totalExpenditure={totalExpenditure}
        totalLogisticsCost={totalLogisticsCost}
        expenses={expensesFilteredByDate}
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, category, payer..."
            className="h-9 pl-9 border-neutral-300 bg-white rounded-[4px] text-xs focus-visible:ring-1 focus-visible:ring-neutral-900 shadow-none"
          />
        </div>

        {/* Filter Controls Group */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter Dropdown */}
          <Select
            value={activeCategory}
            onValueChange={(val) => setActiveCategory(val)}
          >
            <SelectTrigger className="h-9 w-44 border-neutral-300 text-xs font-medium text-neutral-800 bg-white focus:ring-1 focus:ring-neutral-900 rounded-[4px] shadow-none">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-neutral-200 rounded-[4px] shadow-md">
              <SelectItem value="ALL" className="text-xs font-medium">
                All Categories
              </SelectItem>
              <SelectItem value="PRODUCT" className="text-xs font-semibold text-emerald-700">
                Perfume Inventory
              </SelectItem>
              {CATEGORY_OPTIONS.map((cat) => (
                <SelectItem key={cat} value={cat} className="text-xs">
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Cost Type Filter Dropdown */}
          <Select
            value={activeCostType}
            onValueChange={(val) => setActiveCostType(val)}
          >
            <SelectTrigger className="h-9 w-36 border-neutral-300 text-xs font-medium text-neutral-800 bg-white focus:ring-1 focus:ring-neutral-900 rounded-[4px] shadow-none">
              <SelectValue placeholder="Cost Type" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-neutral-200 rounded-[4px] shadow-md">
              <SelectItem value="ALL" className="text-xs font-medium">
                All Cost Types
              </SelectItem>
              {EXPENSE_TYPES.map((t) => (
                <SelectItem key={t} value={t} className="text-xs">
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Period Filter Dropdown */}
          <Select
            value={dateFilter}
            onValueChange={(val) => setDateFilter(val as DateFilterType)}
          >
            <SelectTrigger className="h-9 w-36 border-neutral-300 text-xs font-medium text-neutral-800 bg-white focus:ring-1 focus:ring-neutral-900 rounded-[4px] shadow-none">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-neutral-200 rounded-[4px] shadow-md">
              <SelectItem value="ALL" className="text-xs">
                All Time
              </SelectItem>
              <SelectItem value="TODAY" className="text-xs">
                Today
              </SelectItem>
              <SelectItem value="WEEK" className="text-xs">
                This Week
              </SelectItem>
              <SelectItem value="MONTH" className="text-xs">
                This Month
              </SelectItem>
              <SelectItem value="YEAR" className="text-xs">
                This Year
              </SelectItem>
              <SelectItem value="CUSTOM" className="text-xs">
                Custom Range
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Custom Date Pickers */}
          {dateFilter === "CUSTOM" && (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 w-32 border-neutral-300 text-xs rounded-[4px] shadow-none"
              />
              <span className="text-xs text-neutral-400">to</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 w-32 border-neutral-300 text-xs rounded-[4px] shadow-none"
              />
            </div>
          )}

          {/* Reset Button */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setActiveCategory("ALL");
                setActiveCostType("ALL");
                setDateFilter("ALL");
                setStartDate("");
                setEndDate("");
                setSearch("");
              }}
              className="h-9 px-2 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5 mr-1" /> Reset
            </Button>
          )}
        </div>
      </div>

      {/* Expenses Data Table */}
      <div className="border border-neutral-200 rounded-[4px] overflow-hidden bg-white shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold text-neutral-600">
                <th className="py-3 px-4 w-32">Date</th>
                <th className="py-3 px-4 w-40">Category</th>
                <th className="py-3 px-4 w-28">Cost Type</th>
                <th className="py-3 px-4">Description / Notes</th>
                <th className="py-3 px-4 text-right w-36">Amount</th>
                <th className="py-3 px-4 text-center w-32">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-sans">
              {displayedExpenses.length > 0 ? (
                displayedExpenses.map((expense) => (
                  <ExpenseTableRow
                    key={expense.id}
                    expense={expense}
                    isExpanded={expandedIds.includes(expense.id)}
                    onToggleExpand={toggleExpand}
                    onDelete={(id) => setDeleteId(id)}
                    onConfirmLot={handleConfirmLot}
                    isConfirming={confirmingExpenseId === expense.id}
                  />
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-xs text-neutral-400"
                  >
                    No expense records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Infinite Scroll Status */}
      <InfiniteScrollStatus
        loadingMore={loadingMore}
        hasMore={hasMore}
        totalCount={filteredExpenses.length}
        itemCount={displayedExpenses.length}
      />

      <div ref={sentinelRef} className="h-4" />

      {/* General Expense Modal */}
      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleAddSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <DialogContent className="max-w-md bg-white p-6 rounded-[4px] border border-neutral-200 font-sans">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900">
              Delete Expense Record
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 mt-2">
              Are you sure you want to delete this expense record? If this was a pending consignment lot, its associated lot records will be removed. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteId(null)}
              className="text-xs border-neutral-300 text-neutral-700 h-8 rounded-[4px]"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleDelete}
              disabled={deleteLoading}
              className="text-xs bg-red-600 hover:bg-red-700 text-white h-8 px-4 rounded-[4px]"
            >
              {deleteLoading ? (
                <Loader2 size={13} className="animate-spin mr-1" />
              ) : null}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
