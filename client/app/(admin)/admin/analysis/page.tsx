"use client";

import { FinancialStats, getFinancialStatsAction } from "@/actions/dashboard";
import { getExpensesAction, Expense } from "@/actions/expenses";
import { parseExpenseMeta } from "@/components/admin/expenses/AddExpenseModal";
import { FinancialKpiBar } from "@/components/admin/analysis/FinancialKpiBar";
import { PerfumeProfitabilityTable } from "@/components/admin/analysis/PerfumeProfitabilityTable";
import {
  PeriodDateRangePicker,
  type DatePeriodType,
  type DateRangeValue,
} from "@/components/admin/common/PeriodDateRangePicker";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  RotateCw,
  TrendingUp,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// ─── Custom Tooltip Component ──────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 border border-neutral-200 p-3 rounded-xl shadow-md font-sans text-neutral-900">
        <p className="font-bold text-sm mb-1 font-sans">{label}</p>
        {payload.map((item: any, index: number) => (
          <div
            key={index}
            className="flex items-center gap-2 text-xs font-sans mt-0.5"
          >
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-neutral-500 font-medium capitalize">
              {item.name}:
            </span>
            <span className="font-semibold text-neutral-950">
              {item.name === "revenue" || item.name === "profit"
                ? `৳${Number(item.value).toLocaleString()}`
                : item.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Stat Card Component ───────────────────────────────────────────────────────

const StatCard = ({
  title,
  value,
  change,
  trend,
  icon: Icon,
  description,
  colorClass,
}: any) => (
  <Card className="overflow-hidden border border-neutral-200 bg-white shadow-xs rounded-[4px] hover:shadow-md transition-shadow group h-[87px]">
    <CardContent className="px-4 py-0 font-sans h-full flex items-center justify-between">
      <div className="space-y-1 my-auto flex-1">
        <p className="text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider leading-none">
          {title}
        </p>
        <div className="flex items-baseline gap-2 font-sans">
          <h3 className="text-2xl font-bold tracking-tight text-neutral-900 font-sans leading-none">
            {value}
          </h3>
          {change && (
            <span
              className={cn(
                "inline-flex items-center text-xs font-medium font-sans leading-none",
                trend === "up" ? "text-emerald-600" : "text-rose-600"
              )}
            >
              {trend === "up" ? (
                <ArrowUpRight className="mr-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <ArrowDownRight className="mr-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              {change}
            </span>
          )}
        </div>
        {description && (
          <p className="text-[11px] text-neutral-400 font-sans leading-tight">
            {description}
          </p>
        )}
      </div>
      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-lg border transition-colors shrink-0 my-auto",
          colorClass
        )}
      >
        <Icon className="w-4 h-4" />
      </div>
    </CardContent>
  </Card>
);

// ─── Expense Date Range Helper ────────────────────────────────────────────────
function isExpenseInDateRange(
  dateStr: string,
  period: DatePeriodType,
  startDate?: string,
  endDate?: string
): boolean {
  if (period === "ALL") return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;

  const now = new Date();

  if (period === "TODAY") {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    return d >= startOfToday;
  }

  if (period === "WEEK") {
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return d >= sevenDaysAgo;
  }

  if (period === "MONTH") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return d >= startOfMonth;
  }

  if (period === "YEAR") {
    const startOfYear = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return d >= startOfYear;
  }

  if (period === "CUSTOM") {
    let valid = true;
    if (startDate) {
      const s = new Date(startDate.includes("T") ? startDate : `${startDate}T00:00:00.000Z`);
      if (d < s) valid = false;
    }
    if (endDate) {
      const e = new Date(endDate.includes("T") ? endDate : `${endDate}T23:59:59.999Z`);
      if (d > e) valid = false;
    }
    return valid;
  }

  return true;
}

export default function AnalysisPage() {
  const [mainTab, setMainTab] = useState<"overview" | "profit-by-perfume">("overview");
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    period: "ALL",
    startDate: "",
    endDate: "",
  });
  const [stats, setStats] = useState<FinancialStats | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStats = async (range: DateRangeValue = dateRange, isManual = false) => {
    if (isManual) setIsRefreshing(true);
    else setLoading(true);
    try {
      let apiPeriod = "all";
      let apiStart: string | undefined = undefined;
      let apiEnd: string | undefined = undefined;

      if (range.period === "ALL") apiPeriod = "all";
      else if (range.period === "TODAY") apiPeriod = "daily";
      else if (range.period === "WEEK") apiPeriod = "weekly";
      else if (range.period === "MONTH") apiPeriod = "monthly";
      else if (range.period === "YEAR") apiPeriod = "yearly";
      else if (range.period === "CUSTOM") {
        apiPeriod = "custom";
        apiStart = range.startDate || undefined;
        apiEnd = range.endDate || undefined;
      }

      const [res, expRes] = await Promise.all([
        getFinancialStatsAction({
          period: apiPeriod,
          startDate: apiStart,
          endDate: apiEnd,
        }),
        getExpensesAction(),
      ]);

      if (res.success && res.data) {
        setStats(res.data);
      }
      if (expRes.success && expRes.data) {
        setExpenses(expRes.data);
      }
      if (isManual) {
        toast.success("Refreshed latest analysis data");
      }
    } catch (err) {
      console.error(err);
      if (isManual) toast.error("Failed to refresh data");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats(dateRange);
  }, [dateRange]);

  // Filter expenses matching current date range
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) =>
      isExpenseInDateRange(e.date, dateRange.period, dateRange.startDate, dateRange.endDate)
    );
  }, [expenses, dateRange]);

  // One-time expenses: directly from database backend aggregation (or computed fallback)
  const oneTimeExpenses = useMemo(() => {
    if (stats?.oneTimeExpenses !== undefined) {
      return stats.oneTimeExpenses;
    }
    return filteredExpenses
      .filter((e) => {
        if (e.type === "PRODUCT") return false;
        const meta = parseExpenseMeta(e.note);
        const costType = e.costType || meta.costType;
        return costType === "One-time";
      })
      .reduce((sum, e) => sum + (Number(e.totalAmount) || 0), 0);
  }, [stats?.oneTimeExpenses, filteredExpenses]);

  // Variable expenses: directly from database backend aggregation (or computed fallback)
  const variableExpenses = useMemo(() => {
    if (stats?.variableExpenses !== undefined) {
      return stats.variableExpenses;
    }
    const totalExp = stats?.expenses ?? 0;
    return Math.max(0, totalExp - oneTimeExpenses);
  }, [stats?.variableExpenses, stats?.expenses, oneTimeExpenses]);

  const activeTabValue =
    dateRange.period === "TODAY"
      ? "daily"
      : dateRange.period === "WEEK"
        ? "weekly"
        : dateRange.period === "MONTH"
          ? "monthly"
          : dateRange.period === "YEAR"
            ? "yearly"
            : "";

  const handleChartTabChange = (val: string) => {
    const tabMap: Record<string, DatePeriodType> = {
      daily: "TODAY",
      weekly: "WEEK",
      monthly: "MONTH",
      yearly: "YEAR",
    };
    const targetPeriod = tabMap[val] || "MONTH";
    setDateRange({
      period: targetPeriod,
      startDate: "",
      endDate: "",
    });
  };

  const periodDisplay =
    dateRange.period === "CUSTOM"
      ? dateRange.startDate && dateRange.endDate
        ? `${dateRange.startDate} to ${dateRange.endDate}`
        : "custom"
      : dateRange.period.toLowerCase();

  return (
    <div className="flex-1 flex flex-col gap-6 font-sans">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 font-sans">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 font-sans">
            Business Analysis
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Gain deep insights into your sales performance and customer trends.
          </p>
        </div>
        <div className="flex items-center gap-2 font-sans flex-wrap justify-end">
          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchStats(dateRange, true)}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md shrink-0"
            title="Refresh latest data"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-600 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span>Refresh</span>
          </Button>

          {/* Period & Date Range Picker */}
          <PeriodDateRangePicker
            value={dateRange}
            onChange={setDateRange}
          />

          <Button className="h-8 px-4 gap-2 rounded-md bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-semibold text-xs shadow-xs cursor-pointer shrink-0">
            <Download className="w-3.5 h-3.5 text-white" />
            <span className="hidden sm:inline">Export Report</span>
          </Button>
        </div>
      </div>

      {/* Top Navigation Tabs: Overview vs Profit by Perfume */}
      <div className="flex items-center">
        <div className="inline-flex items-center p-1 bg-neutral-100/90 rounded-lg border border-neutral-200/80 gap-1 font-sans">
          <button
            type="button"
            onClick={() => setMainTab("overview")}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer font-sans",
              mainTab === "overview"
                ? "bg-white text-neutral-900 font-bold border border-neutral-200/80"
                : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/40"
            )}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab("profit-by-perfume")}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer font-sans",
              mainTab === "profit-by-perfume"
                ? "bg-white text-neutral-900 font-bold border border-neutral-200/80"
                : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/40"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Profit by Perfume</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Overview (All Data Show) */}
      <div className={cn("space-y-6", mainTab !== "overview" && "hidden")}>
        {/* 9-Card Financial Performance Bar */}
        <FinancialKpiBar
          stats={stats}
          loading={loading}
          oneTimeExpenses={oneTimeExpenses}
          variableExpenses={variableExpenses}
        />

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 gap-6 font-sans">
        <div className="space-y-6">
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-[4px]">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 font-sans">
              <div className="space-y-1 font-sans">
                <CardTitle className="text-sm font-bold font-sans text-neutral-900">
                  Sales Performance
                </CardTitle>
                <CardDescription className="text-xs text-neutral-400 font-sans">
                  Revenue trends across your business
                </CardDescription>
              </div>
              <Tabs
                value={activeTabValue}
                onValueChange={handleChartTabChange}
                className="w-fit font-sans"
              >
                <TabsList className="border border-neutral-200 bg-neutral-50 p-1 w-fit rounded-lg font-sans flex gap-1 h-9">
                  <TabsTrigger
                    value="daily"
                    className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1 px-3 font-sans"
                  >
                    Daily
                  </TabsTrigger>
                  <TabsTrigger
                    value="weekly"
                    className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1 px-3 font-sans"
                  >
                    Weekly
                  </TabsTrigger>
                  <TabsTrigger
                    value="monthly"
                    className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1 px-3 font-sans"
                  >
                    Monthly
                  </TabsTrigger>
                  <TabsTrigger
                    value="yearly"
                    className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1 px-3 font-sans"
                  >
                    Yearly
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="font-sans">
              <div className="h-[380px] w-full font-sans">
                {loading ? (
                  <div className="h-full w-full flex items-center justify-center bg-neutral-50/50 rounded-lg">
                    <Skeleton className="h-[320px] w-full" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats?.chartData || []}>
                      <defs>
                        <linearGradient
                          id="colorRevenue"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#6366f1"
                            stopOpacity={0.2}
                          />
                          <stop
                            offset="95%"
                            stopColor="#6366f1"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e5e5e5"
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "#a3a3a3" }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "#a3a3a3" }}
                        tickFormatter={(v) =>
                          `৳${v >= 1000 ? Math.round(v / 1000) + "k" : v}`
                        }
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="revenue"
                        stroke="#6366f1"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorRevenue)"
                        animationDuration={1500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Section: Top Products and Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 font-sans">
        {/* Top Performing Products Table */}
        <Card className="border border-neutral-200 shadow-sm bg-white rounded-[4px] overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-4 font-sans">
            <div className="space-y-1 font-sans">
              <CardTitle className="text-sm font-bold font-sans text-neutral-900">
                Top Performing Products
              </CardTitle>
              <CardDescription className="text-xs text-neutral-400 font-sans font-medium capitalize">
                Most sold items ({periodDisplay})
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-neutral-600 hover:text-neutral-900 font-bold font-sans hover:bg-neutral-100 rounded-md cursor-pointer h-7 px-2 shrink-0"
            >
              View All
            </Button>
          </CardHeader>
          <CardContent className="p-0 border-t border-neutral-200 font-sans">
            <div className="overflow-x-auto">
              <table className="w-full text-sm bg-white font-sans text-neutral-850">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/50">
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                      Product
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                      Sales
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                      Revenue
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                      Growth
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 font-sans">
                  {loading ? (
                    Array(4)
                      .fill(0)
                      .map((_, i) => (
                        <tr key={i}>
                          <td className="px-6 py-4">
                            <Skeleton className="h-4 w-32" />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Skeleton className="h-4 w-12 ml-auto" />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Skeleton className="h-4 w-16 ml-auto" />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Skeleton className="h-4 w-12 ml-auto" />
                          </td>
                        </tr>
                      ))
                  ) : stats?.topProducts && stats.topProducts.length > 0 ? (
                    stats.topProducts.map((prod) => (
                      <tr
                        key={prod.id}
                        className="group hover:bg-neutral-50/70 transition-colors font-sans"
                      >
                        <td className="px-6 py-4 font-semibold text-neutral-900 font-sans">
                          <div>{prod.name}</div>
                          <div className="text-[11px] font-normal text-neutral-400">
                            {prod.categoryName}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right tabular-nums text-neutral-500 font-sans">
                          {prod.salesCount} items
                        </td>
                        <td className="px-6 py-4 text-right tabular-nums font-semibold text-neutral-900 font-sans">
                          ৳{prod.revenue.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-right font-sans">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md font-bold text-xs border font-sans inline-flex items-center gap-0.5",
                              prod.growthPercentage === null
                                ? "bg-blue-50 text-blue-700 border-blue-100"
                                : prod.growthPercentage >= 0
                                ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                : "bg-red-50 text-red-700 border-red-100"
                            )}
                          >
                            {prod.growthPercentage === null ? (
                              "New"
                            ) : prod.growthPercentage >= 0 ? (
                              <>
                                <ArrowUpRight className="w-3 h-3" />
                                +{prod.growthPercentage}%
                              </>
                            ) : (
                              <>
                                <ArrowDownRight className="w-3 h-3" />
                                {prod.growthPercentage}%
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-6 py-8 text-center text-xs text-neutral-400 font-medium"
                      >
                        No product sales recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Revenue by Period Bar Chart */}
        <Card className="border border-neutral-200 shadow-sm bg-white rounded-[4px] font-sans">
          <CardHeader className="font-sans">
            <CardTitle className="text-lg font-bold font-sans text-neutral-900">
              Revenue by Period
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400 font-sans font-medium capitalize">
              Revenue comparison ({periodDisplay})
            </CardDescription>
          </CardHeader>
          <CardContent className="font-sans">
            <div className="h-[300px] w-full font-sans">
              {loading ? (
                <div className="h-full w-full flex items-center justify-center bg-neutral-50/50 rounded-lg">
                  <Skeleton className="h-[260px] w-full" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.chartData || []}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e5e5e5"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#a3a3a3" }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#a3a3a3" }}
                      tickFormatter={(v) =>
                        `৳${v >= 1000 ? Math.round(v / 1000) + "k" : v}`
                      }
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="revenue"
                      name="revenue"
                      fill="#6366f1"
                      radius={[6, 6, 0, 0]}
                      barSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="mt-6 p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex items-start gap-4 font-sans">
              <div
                className={cn(
                  "p-2.5 rounded-lg text-white shrink-0",
                  stats?.insights?.trend === "down"
                    ? "bg-red-900"
                    : "bg-neutral-900"
                )}
              >
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div className="font-sans">
                <h4 className="text-sm font-bold text-neutral-900 font-sans">
                  Insight:{" "}
                  {stats?.insights?.trend === "down"
                    ? "Performance Shift"
                    : "Upward Trend"}
                </h4>
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed font-sans">
                  {stats?.insights?.insightMessage ||
                    "Aggregating latest sales trends across your perfume store..."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      </div>

      {/* Tab 2: Profit by Perfume */}
      <div className={cn(mainTab !== "profit-by-perfume" && "hidden")}>
        <PerfumeProfitabilityTable
          initialPeriod={(activeTabValue as any) || "monthly"}
          dateRange={dateRange}
        />
      </div>
    </div>
  );
}
