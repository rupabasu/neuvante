"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import {
  PerfumeProfitabilityItem,
  PerfumeProfitabilitySummary,
  getPerfumeProfitabilityAction,
} from "@/actions/dashboard";
import {
  Search,
  X,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Droplet,
  Trophy,
  Percent,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { DateRangeValue } from "@/components/admin/common/PeriodDateRangePicker";

type PeriodType = "daily" | "weekly" | "monthly" | "yearly" | "all" | "custom";
type SortByType = "profit" | "margin" | "revenue" | "mlSold" | "cost";

interface Props {
  initialPeriod?: "daily" | "weekly" | "monthly" | "yearly" | "all";
  dateRange?: DateRangeValue;
}

export function PerfumeProfitabilityTable({ initialPeriod = "monthly", dateRange }: Props) {
  const [period, setPeriod] = useState<PeriodType>(initialPeriod);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);

  const [sortBy, setSortBy] = useState<SortByType>("profit");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [items, setItems] = useState<PerfumeProfitabilityItem[]>([]);
  const [summary, setSummary] = useState<PerfumeProfitabilitySummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch data whenever debounced search, period, dateRange, or sort changes
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);

      let apiPeriod: PeriodType = period;
      let apiStart: string | undefined = undefined;
      let apiEnd: string | undefined = undefined;

      if (dateRange) {
        if (dateRange.period === "ALL") apiPeriod = "all";
        else if (dateRange.period === "TODAY") apiPeriod = "daily";
        else if (dateRange.period === "WEEK") apiPeriod = "weekly";
        else if (dateRange.period === "MONTH") apiPeriod = "monthly";
        else if (dateRange.period === "YEAR") apiPeriod = "yearly";
        else if (dateRange.period === "CUSTOM") {
          apiPeriod = "custom";
          apiStart = dateRange.startDate || undefined;
          apiEnd = dateRange.endDate || undefined;
        }
      }

      const res = await getPerfumeProfitabilityAction({
        period: apiPeriod,
        startDate: apiStart,
        endDate: apiEnd,
        search: debouncedSearch,
        sortBy,
        sortOrder,
      });
      if (isMounted && res.success && res.data) {
        setItems(res.data.items);
        setSummary(res.data.summary);
      }
      if (isMounted) setLoading(false);
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [period, dateRange, debouncedSearch, sortBy, sortOrder]);

  const handleSort = (field: SortByType) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  const getSortIcon = (field: SortByType) => {
    if (sortBy !== field) {
      return <ArrowUpDown className="w-3 h-3 text-neutral-400 group-hover:text-neutral-700 ml-1" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="w-3 h-3 text-neutral-900 ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 text-neutral-900 ml-1" />
    );
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (items.length === 0) return;
    const headers = ["Perfume", "Brand", "Category", "ML Sold", "Revenue (BDT)", "Cost (BDT)", "Profit (BDT)", "Margin (%)"];
    const rows = items.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.brand || "").replace(/"/g, '""')}"`,
      `"${(p.category || "").replace(/"/g, '""')}"`,
      p.mlSold,
      p.revenue.toFixed(2),
      p.cost.toFixed(2),
      p.profit.toFixed(2),
      p.margin.toFixed(1),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `profit_by_perfume_${period}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="border border-neutral-200 shadow-xs bg-white rounded-[4px] overflow-hidden font-sans py-0 gap-0">
      <div className="px-5 py-4 border-b border-neutral-200/80 font-sans space-y-3.5">
        {/* Top bar: Title & Subtitle + Period Selector + Export */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold font-sans text-neutral-900">
                Profit by Perfume
              </h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                {items.length} {items.length === 1 ? "perfume" : "perfumes"}
              </span>
            </div>
            <p className="text-xs text-neutral-500 font-sans">
              Product-level analysis of liquid volume sold, gross revenue, product costs, net profit, and margins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-sans">
            {/* Period selector pill buttons (shown when not controlled externally) */}
            {!dateRange && (
              <div className="flex items-center bg-neutral-100 p-0.5 rounded-md border border-neutral-200/60">
                {(["daily", "weekly", "monthly", "yearly", "all"] as PeriodType[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={cn(
                      "px-2.5 py-1 text-xs font-semibold rounded-sm capitalize transition-all cursor-pointer font-sans",
                      period === p
                        ? "bg-white text-neutral-900 shadow-xs font-bold"
                        : "text-neutral-500 hover:text-neutral-900"
                    )}
                  >
                    {p === "all" ? "All Time" : p}
                  </button>
                ))}
              </div>
            )}

            <Button
              onClick={handleExportCSV}
              variant="outline"
              size="sm"
              disabled={items.length === 0}
              className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            >
              <Download className="w-3.5 h-3.5 text-neutral-500" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* Highlight KPI Pills / Summary Badges */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-sans">
            <div className="bg-neutral-50/80 border border-neutral-200/70 rounded-md p-2.5 flex items-center gap-2.5">
              <div className="size-8 rounded-full bg-emerald-100/70 text-emerald-800 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase font-semibold text-neutral-500 tracking-wider">Top Profit</p>
                <p className="text-xs font-bold text-neutral-900 truncate">
                  {summary.topProfitItem ? summary.topProfitItem.name : "—"}
                </p>
                {summary.topProfitItem && (
                  <p className="text-[11px] font-bold text-emerald-700">
                    ৳{summary.topProfitItem.profit.toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-neutral-50/80 border border-neutral-200/70 rounded-md p-2.5 flex items-center gap-2.5">
              <div className="size-8 rounded-full bg-indigo-100/70 text-indigo-800 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4 text-indigo-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase font-semibold text-neutral-500 tracking-wider">Highest Margin</p>
                <p className="text-xs font-bold text-neutral-900 truncate">
                  {summary.highestMarginItem ? summary.highestMarginItem.name : "—"}
                </p>
                {summary.highestMarginItem && (
                  <p className="text-[11px] font-bold text-indigo-700">
                    {summary.highestMarginItem.margin}% margin
                  </p>
                )}
              </div>
            </div>

            <div className="bg-neutral-50/80 border border-neutral-200/70 rounded-md p-2.5 flex items-center gap-2.5">
              <div className="size-8 rounded-full bg-cyan-100/70 text-cyan-800 flex items-center justify-center shrink-0">
                <Droplet className="w-4 h-4 text-cyan-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase font-semibold text-neutral-500 tracking-wider">Most Poured</p>
                <p className="text-xs font-bold text-neutral-900 truncate">
                  {summary.topVolumeItem ? summary.topVolumeItem.name : "—"}
                </p>
                {summary.topVolumeItem && (
                  <p className="text-[11px] font-bold text-cyan-700">
                    {summary.topVolumeItem.mlSold} ml sold
                  </p>
                )}
              </div>
            </div>

            <div className="bg-neutral-50/80 border border-neutral-200/70 rounded-md p-2.5 flex items-center gap-2.5">
              <div className="size-8 rounded-full bg-amber-100/70 text-amber-800 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase font-semibold text-neutral-500 tracking-wider">Total Liquid Sold</p>
                <p className="text-sm font-bold text-neutral-900">
                  {summary.totalMlSold.toLocaleString()} ml
                </p>
                <p className="text-[10px] text-neutral-400">across period sales</p>
              </div>
            </div>
          </div>
        )}

        {/* Search Bar with 300ms Debounce */}
        <div className="relative max-w-sm pt-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search perfume or brand..."
            className="pl-9 pr-8 h-9 text-xs font-sans rounded-md border-neutral-200 bg-neutral-50/50 focus:bg-white transition-colors"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <CardContent className="p-0 font-sans">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white font-sans text-neutral-800">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/60 font-sans select-none">
                <th
                  onClick={() => handleSort("profit")}
                  className="px-5 py-3.5 text-left text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center">
                    <span>Perfume</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort("mlSold")}
                  className="px-5 py-3.5 text-right text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center justify-end">
                    <span>ML Sold</span>
                    {getSortIcon("mlSold")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("revenue")}
                  className="px-5 py-3.5 text-right text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center justify-end">
                    <span>Revenue</span>
                    {getSortIcon("revenue")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("cost")}
                  className="px-5 py-3.5 text-right text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center justify-end">
                    <span>Cost</span>
                    {getSortIcon("cost")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("profit")}
                  className="px-5 py-3.5 text-right text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center justify-end">
                    <span>Profit</span>
                    {getSortIcon("profit")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("margin")}
                  className="px-5 py-3.5 text-right text-xs font-semibold text-neutral-600 tracking-wider uppercase whitespace-nowrap cursor-pointer group hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center justify-end">
                    <span>Margin</span>
                    {getSortIcon("margin")}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-sans">
              {loading ? (
                Array(5)
                  .fill(0)
                  .map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-9 rounded-md shrink-0" />
                          <div className="space-y-1.5 flex-1">
                            <Skeleton className="h-3.5 w-32" />
                            <Skeleton className="h-2.5 w-20" />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-14 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-5 w-14 rounded-full ml-auto" />
                      </td>
                    </tr>
                  ))
              ) : items.length > 0 ? (
                items.map((perfume) => {
                  const isPositiveProfit = perfume.profit >= 0;
                  return (
                    <tr
                      key={perfume.id}
                      className="hover:bg-neutral-50/60 transition-colors font-sans group"
                    >
                      {/* Perfume title, brand, image */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-md bg-neutral-100 border border-neutral-200/60 overflow-hidden flex items-center justify-center shrink-0">
                            {perfume.image ? (
                              <img
                                src={perfume.image}
                                alt={perfume.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Droplet className="w-4 h-4 text-neutral-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-neutral-900 text-xs sm:text-sm font-sans truncate">
                              {perfume.name}
                            </p>
                            {perfume.brand ? (
                              <p className="text-[11px] text-neutral-500 font-medium truncate font-sans">
                                {perfume.brand}
                              </p>
                            ) : (
                              <p className="text-[11px] text-neutral-400 font-medium">
                                {perfume.category || "Perfume"}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* ML Sold */}
                      <td className="px-5 py-3.5 text-right font-sans">
                        <span className="inline-flex items-center gap-1 font-medium text-xs sm:text-sm text-neutral-700">
                          {perfume.mlSold > 0 ? `${perfume.mlSold}ml` : "—"}
                        </span>
                      </td>

                      {/* Revenue */}
                      <td className="px-5 py-3.5 text-right font-sans">
                        <span className="font-medium text-xs sm:text-sm text-neutral-900">
                          ৳{perfume.revenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Cost */}
                      <td className="px-5 py-3.5 text-right font-sans">
                        <span className="text-xs sm:text-sm text-neutral-500 font-medium">
                          ৳{perfume.cost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Profit */}
                      <td className="px-5 py-3.5 text-right font-sans">
                        <span
                          className={cn(
                            "font-bold text-xs sm:text-sm",
                            isPositiveProfit ? "text-emerald-700" : "text-red-700"
                          )}
                        >
                          {isPositiveProfit ? "" : "-"}৳
                          {Math.abs(perfume.profit).toLocaleString(undefined, {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </td>

                      {/* Margin % */}
                      <td className="px-5 py-3.5 text-right font-sans">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border",
                            perfume.margin >= 20
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                              : perfume.margin >= 10
                              ? "bg-blue-50 text-blue-800 border-blue-200/80"
                              : perfume.margin > 0
                              ? "bg-amber-50 text-amber-800 border-amber-200/80"
                              : "bg-red-50 text-red-800 border-red-200/80"
                          )}
                        >
                          {perfume.margin.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-xs text-neutral-400 font-medium">
                    {searchInput ? (
                      <div className="space-y-2">
                        <p>No perfumes found matching &quot;{searchInput}&quot;</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSearchInput("")}
                          className="h-7 text-xs font-semibold"
                        >
                          Clear Search
                        </Button>
                      </div>
                    ) : (
                      <p>No perfume sales recorded in this period.</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
