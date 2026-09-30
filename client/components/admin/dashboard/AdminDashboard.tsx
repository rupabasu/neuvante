"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle,
  RotateCw,
  ShoppingBag,
  ShoppingCart,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import {
  getDashboardStatsAction,
  type DashboardData,
  type DashboardOrder,
  type DashboardLowStockItem,
} from "@/actions/dashboard";

// ─── stat card ────────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  href,
  loading,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  href: string;
  loading?: boolean;
}) {
  return (
    <Link href={href}>
      <Card className="border-[0.5px] border-neutral-200/40 shadow-xs bg-white rounded-[4px] hover:shadow-md transition-shadow cursor-pointer py-4">
        <CardContent className="p-0 px-4 font-sans">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                {label}
              </p>
              {loading ? (
                <div className="h-7 w-16 mt-0.5 bg-neutral-100 rounded animate-pulse" />
              ) : (
                <p className="text-2xl font-bold mt-0.5 tracking-tight text-neutral-900 font-sans">
                  {value}
                </p>
              )}
            </div>
            <div className="flex size-9 items-center justify-center rounded-lg bg-neutral-100 border-[0.5px] border-neutral-200/40 shrink-0">
              <Icon className="size-4 text-neutral-500" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// ─── status styles ─────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-100",
  PROCESSING: "bg-blue-50 text-blue-700 border-blue-100",
  SHIPPED: "bg-indigo-50 text-indigo-700 border-indigo-100",
  ON_THE_WAY: "bg-cyan-50 text-cyan-700 border-cyan-100",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-100",
  CANCELLED: "bg-red-50 text-red-700 border-red-100",
};

// ─── skeleton row ─────────────────────────────────────────────────────────────
function SkeletonRow({ cols = 5 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-neutral-100 rounded animate-pulse w-3/4" />
        </td>
      ))}
    </tr>
  );
}

// ─── format helpers ───────────────────────────────────────────────────────────
function formatCurrency(val: number) {
  if (val >= 1_000_000) return `৳${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `৳${(val / 1_000).toFixed(1)}K`;
  return `৳${val.toFixed(2)}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatOrderId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

// ─── main dashboard component ─────────────────────────────────────────────────
export function AdminDashboard({
  initialData = null,
}: {
  initialData?: DashboardData | null;
}) {
  const [data, setData] = useState<DashboardData | null>(initialData);
  const [loading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialData ? null : "Failed to load dashboard data",
  );

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await getDashboardStatsAction();
      if (res.success && res.data) {
        setData(res.data);
        setError(null);
        toast.success("Dashboard data refreshed");
      } else {
        setError(res.error || "Failed to load dashboard data");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsRefreshing(false);
    }
  };

  const stats = data?.stats;
  const recentOrders: DashboardOrder[] = data?.recentOrders ?? [];
  const lowStock: DashboardLowStockItem[] = data?.lowStock ?? [];
  const contentCounts = data?.contentCounts;

  return (
    <div className="space-y-6 font-sans">
      {/* page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 font-sans">
            Dashboard
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Welcome back. Here is what is happening with your store.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
          className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
          title="Refresh dashboard"
        >
          <RotateCw
            className={cn(
              "w-3.5 h-3.5 text-neutral-600 transition-transform",
              isRefreshing && "animate-spin text-neutral-900"
            )}
          />
          <span>Refresh</span>
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700 font-sans">
          {error}
        </div>
      )}

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 font-sans">
        <StatCard
          label="Total Orders"
          value={stats ? String(stats.totalOrders) : "—"}
          icon={ShoppingCart}
          href="/admin/orders"
          loading={loading}
        />
        <StatCard
          label="Total Revenue"
          value={stats ? formatCurrency(stats.totalRevenue) : "—"}
          icon={() => <span className="text-base font-bold text-neutral-500 leading-none select-none">৳</span>}
          href="/admin/orders"
          loading={loading}
        />
        <StatCard
          label="Products"
          value={stats ? String(stats.totalProducts) : "—"}
          icon={ShoppingBag}
          href="/admin/products"
          loading={loading}
        />
        <StatCard
          label="Customers"
          value={stats ? String(stats.totalCustomers) : "—"}
          icon={Users}
          href="/admin/customers"
          loading={loading}
        />
      </div>

      {/* main content grid */}
      <div className="space-y-6">
        {/* Row 1: Recent Orders (left) & Quick Actions (right) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px] items-stretch font-sans">
          {/* Recent Orders */}
          <div className="flex flex-col space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-sans flex items-center gap-1.5 select-none">
              <ShoppingCart className="size-4 text-neutral-500" /> Recent Orders
            </h2>
            <Card className="border-[0.5px] border-neutral-200/40 shadow-xs bg-white rounded-[4px] overflow-hidden py-0 h-full flex flex-col justify-between">
              <CardContent className="p-0 font-sans flex-1 flex flex-col justify-between">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm bg-white font-sans text-neutral-850">
                    <thead>
                      <tr className="border-b-[0.5px] border-neutral-200/40 bg-neutral-50/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                          Order
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                          Customer
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                          Date
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                          Total
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-[0.5px] divide-neutral-200/40 font-sans">
                      {loading ? (
                        <>
                          <SkeletonRow cols={5} />
                          <SkeletonRow cols={5} />
                          <SkeletonRow cols={5} />
                          <SkeletonRow cols={5} />
                          <SkeletonRow cols={5} />
                        </>
                      ) : recentOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-6 text-center text-neutral-400 text-sm font-sans"
                          >
                            No orders yet
                          </td>
                        </tr>
                      ) : (
                        recentOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="hover:bg-neutral-50/70 transition-colors font-sans"
                          >
                            <td className="px-4 py-3 font-semibold text-neutral-900 text-sm font-sans">
                              <Link
                                href={`/admin/orders/${o.id}`}
                                className="hover:underline"
                              >
                                {formatOrderId(o.id)}
                              </Link>
                            </td>
                            <td className="px-4 py-3 font-medium text-neutral-800 font-sans">
                              {o.customerName}
                            </td>
                            <td className="px-4 py-3 text-neutral-500 font-sans">
                              {formatDate(o.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-semibold text-neutral-900 font-sans">
                              ৳{o.total.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 font-sans">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-md border py-0.5 px-2 text-[10px] font-bold uppercase tracking-wider font-sans",
                                  STATUS_STYLES[o.status] ??
                                    "bg-neutral-50 text-neutral-700 border-neutral-100"
                                )}
                              >
                                {o.status.replace(/_/g, " ")}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="border-t-[0.5px] border-neutral-200/40 px-4 py-2.5 bg-neutral-50/50 flex justify-end font-sans mt-auto">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-neutral-500 hover:text-neutral-900 font-semibold font-sans text-sm cursor-pointer flex items-center gap-1 hover:bg-neutral-100 rounded-md border-[0.5px] border-neutral-200/40 bg-white"
                    asChild
                  >
                    <Link href="/admin/orders">
                      View all orders <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-sans flex items-center gap-1.5 select-none">
              <CheckCircle className="size-4 text-neutral-500" /> Quick Actions
            </h2>
            <Card className="border-[0.5px] border-neutral-200/40 shadow-sm bg-white rounded-[4px] overflow-hidden h-full flex flex-col justify-between">
              <CardContent className="p-0 font-sans flex-1 flex flex-col justify-between">
                <div className="space-y-1.5 pt-3 px-4 pb-4">
                  {[
                    { label: "Add new product", href: "/admin/products/add" },
                    { label: "Create order", href: "/admin/orders/create" },
                    { label: "Manage categories", href: "/admin/categories" },
                    { label: "View reviews", href: "/admin/reviews" },
                    { label: "Manage brands", href: "/admin/brands" },
                  ].map((action) => (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors font-sans font-semibold border border-transparent hover:border-neutral-100"
                    >
                      {action.label}
                      <ArrowRight className="size-3.5 text-neutral-400 group-hover:text-neutral-600" />
                    </Link>
                  ))}
                </div>
                {/* Visual matching bottom spacer */}
                <div className="border-t-[0.5px] border-neutral-200/40 px-4 py-2.5 bg-neutral-50/50 flex justify-end font-sans mt-auto">
                  <span className="text-[10px] text-neutral-400 font-sans font-bold uppercase tracking-wider select-none">
                    Admin Panel
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Row 2: Low Stock (left) & Content Overview (right) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px] items-stretch font-sans">
          {/* Low Stock */}
          <div className="flex flex-col space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-sans flex items-center gap-1.5 select-none">
              <ShoppingBag className="size-4 text-neutral-500" /> Low Stock
            </h2>
            <Card className="border-[0.5px] border-neutral-200/40 shadow-xs bg-white rounded-[4px] overflow-hidden py-0 h-full flex flex-col justify-between">
              <CardContent className="p-0 font-sans flex-1 flex flex-col justify-between">
                <table className="w-full text-sm bg-white font-sans text-neutral-850">
                  <thead>
                    <tr className="border-b-[0.5px] border-neutral-200/40 bg-neutral-50/50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                        Product
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                        Variant
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                        Qty
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-[0.5px] divide-neutral-200/40 font-sans">
                    {loading ? (
                      <>
                        <SkeletonRow cols={4} />
                        <SkeletonRow cols={4} />
                        <SkeletonRow cols={4} />
                      </>
                    ) : lowStock.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-neutral-400 text-sm font-sans"
                        >
                          All products are well stocked
                        </td>
                      </tr>
                    ) : (
                      lowStock.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-neutral-50/70 transition-colors font-sans"
                        >
                          <td className="px-4 py-3 font-semibold text-neutral-900 text-sm font-sans max-w-[200px] truncate">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 text-neutral-500 font-sans text-sm">
                            {item.firstVariantMl
                              ? `${item.firstVariantMl}ml`
                              : item.unit ?? "—"}
                          </td>
                          <td
                            className={cn(
                              "px-4 py-3 text-right tabular-nums font-semibold font-sans text-sm",
                              item.stock === 0
                                ? "text-red-600"
                                : "text-amber-600"
                            )}
                          >
                            {item.stock}
                          </td>
                          <td className="px-4 py-3 font-sans">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider font-sans",
                                item.stock === 0
                                  ? "bg-red-50 text-red-700 border-red-100"
                                  : "bg-amber-50 text-amber-700 border-amber-100"
                              )}
                            >
                              {item.stock === 0 ? "Out of stock" : "Low stock"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                <div className="border-t-[0.5px] border-neutral-200/40 px-4 py-2.5 bg-neutral-50/50 flex justify-end font-sans mt-auto">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-neutral-500 hover:text-neutral-900 font-semibold font-sans text-sm cursor-pointer flex items-center gap-1 hover:bg-neutral-100 rounded-md border-[0.5px] border-neutral-200/40 bg-white"
                    asChild
                  >
                    <Link href="/admin/products">
                      View all products <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Content Overview */}
          <div className="flex flex-col space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-sans flex items-center gap-1.5 select-none">
              <Star className="size-4 text-neutral-500" /> Content Overview
            </h2>
            <Card className="border-[0.5px] border-neutral-200/40 shadow-sm bg-white rounded-[4px] overflow-hidden h-full flex flex-col justify-between">
              <CardContent className="p-0 font-sans flex-1 flex flex-col justify-between">
                <div className="space-y-2 pt-3 px-4 pb-4">
                  {[
                    {
                      label: "Reviews",
                      count: contentCounts?.reviews,
                      href: "/admin/reviews",
                    },
                    {
                      label: "FAQs",
                      count: contentCounts?.faqs,
                      href: "/admin/faqs",
                    },
                    {
                      label: "Brands",
                      count: contentCounts?.brands,
                      href: "/admin/brands",
                    },
                    {
                      label: "Categories",
                      count: contentCounts?.categories,
                      href: "/admin/categories",
                    },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between py-1.5 text-sm hover:text-neutral-900 text-neutral-500 font-sans transition-colors font-medium border-b border-neutral-100 last:border-0"
                    >
                      <span>{item.label}</span>
                      {loading ? (
                        <div className="h-4 w-6 bg-neutral-100 rounded animate-pulse" />
                      ) : (
                        <span className="font-semibold text-neutral-900 tabular-nums font-sans">
                          {item.count ?? "—"}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
                {/* Visual matching bottom spacer */}
                <div className="border-t-[0.5px] border-neutral-200/40 px-4 py-2.5 bg-neutral-50/50 flex justify-end font-sans mt-auto">
                  <span className="text-[10px] text-neutral-400 font-sans font-bold uppercase tracking-wider select-none">
                    Resources
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
