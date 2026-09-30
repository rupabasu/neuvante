"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  ShieldCheck,
  MoreHorizontal,
  Plus,
  Minus,
  X,
  ShoppingBag,
  RotateCw,
  Clock,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/common/form/Select";
import { cn } from "@/lib/utils";
import {
  getOrdersAction,
  getOrderAction,
  updateOrderStatusAction,
  deleteOrderAction,
  type Order,
  type OrderStatus,
  type OrderSource,
  type PaymentStatus,
  type PaymentMethod,
  type OrderStatusCounts,
  type OrdersResponse,
} from "@/actions/orders";
import {
  PeriodDateRangePicker,
  type DateRangeValue,
} from "@/components/admin/common/PeriodDateRangePicker";
import { getProductsAction, type Product } from "@/actions/products";
import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { InfiniteScrollStatus } from "@/components/ui/infinite-scroll-status";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  PROCESSING: "bg-blue-50 text-blue-700 border-blue-200",
  SHIPPED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ON_THE_WAY: "bg-orange-50 text-orange-700 border-orange-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-100",
  PARTIAL_PAID: "bg-amber-50 text-amber-800 border-amber-100",
  COD: "bg-neutral-100 text-neutral-600 border-neutral-200",
  UNPAID: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "ON_THE_WAY", label: "On The Way" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const ORDER_COLUMNS: SkeletonColumn[] = [
  { type: "text" }, // Order No
  { type: "avatar-text" }, // Customer Name & Email
  { type: "text" }, // Date
  { type: "text" }, // Shipping Address
  { type: "text" }, // Payment Method
  { type: "badge" }, // Payment Status badge
  { type: "text", align: "right" }, // Items count
  { type: "text", align: "right" }, // Total
  { type: "badge" }, // Status badge
  { type: "actions", align: "right" }, // View/Edit/Delete actions
];

interface OrdersClientProps {
  initialData?: OrdersResponse | null;
}

export function OrdersClient({ initialData = null }: OrdersClientProps) {
  const [orders, setOrders] = useState<Order[]>(initialData?.orders ?? []);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    period: "ALL",
    startDate: "",
    endDate: "",
  });
  const [statusCounts, setStatusCounts] = useState<OrderStatusCounts | null>(
    initialData?.statusCounts ?? null,
  );

  // Pagination states
  const [page, setPage] = useState(initialData?.meta.page ?? 1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(initialData?.meta.totalPages ?? 1);
  const [totalOrders, setTotalOrders] = useState(initialData?.meta.total ?? 0);
  const [loadingMore, setLoadingMore] = useState(false);

  const hasMore = page < totalPages;

  // Dialog / Modal states
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [statusEditTarget, setStatusEditTarget] = useState<Order | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 3-dot dropdown menu
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ top: number; right: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or scroll
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
        setMenuAnchor(null);
      }
    }
    function handleScroll() {
      setOpenMenuId(null);
      setMenuAnchor(null);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Load orders
  async function loadData(targetPage: number = 1, isAppend: boolean = false) {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await getOrdersAction({
        page: targetPage,
        limit,
        search: debouncedSearch || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
      });

      if (res.success && res.data) {
        if (isAppend) {
          setOrders((prev) => {
            const existingIds = new Set(prev.map((o) => o.id));
            const newItems = res.data.orders.filter((o) => !existingIds.has(o.id));
            return [...prev, ...newItems];
          });
        } else {
          setOrders(res.data.orders);
        }
        if (res.data.statusCounts) {
          setStatusCounts(res.data.statusCounts);
        }
        setPage(targetPage);
        setTotalPages(res.data.meta.totalPages);
        setTotalOrders(res.data.meta.total);
      } else {
        toast.error(res.error || "Failed to load orders");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred while fetching orders");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  // Reload from page 1 on search, status filter, or date range change (skip the
  // initial mount, since first-page data already arrived via the initialData prop)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialData) {
        toast.error("Failed to load orders");
      }
      return;
    }
    loadData(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, dateRange.period, dateRange.startDate, dateRange.endDate]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData(1, false);
    setIsRefreshing(false);
    toast.success("Orders refreshed");
  };

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading && !loadingMore) {
      loadData(page + 1, true);
    }
  }, [hasMore, loading, loadingMore, page, debouncedSearch, statusFilter]);

  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    hasMore,
    isLoading: loading || loadingMore,
  });

  // Format order date
  function formatOrderDate(dateStr: string) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  // Format Order ID for display
  function formatOrderId(id: string) {
    if (id.startsWith("ORD-")) return id;
    return `ORD-${id.slice(0, 8).toUpperCase()}`;
  }


  // Perform Order Status update
  async function handleStatusChange(newStatus: OrderStatus) {
    if (!statusEditTarget) return;
    if (statusEditTarget.status === "CANCELLED") {
      toast.error("This order is cancelled and its status cannot be changed.");
      setStatusEditTarget(null);
      return;
    }
    setUpdatingStatus(true);
    const toastId = toast.loading("Updating order status...");
    try {
      const res = await updateOrderStatusAction(statusEditTarget.id, newStatus);
      if (res.success) {
        toast.success("Order status updated successfully!", { id: toastId });
        setStatusEditTarget(null);
        loadData();
      } else {
        toast.error(res.error || "Failed to update order status", {
          id: toastId,
        });
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setUpdatingStatus(false);
    }
  }

  // Perform Order Delete
  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const toastId = toast.loading("Deleting order...");
    try {
      const res = await deleteOrderAction(deleteTarget.id);
      if (res.success) {
        toast.success("Order deleted successfully!", { id: toastId });
        setDeleteTarget(null);
        setOrders((prev) => prev.filter((o) => o.id !== deleteTarget.id));
        setTotalOrders((prev) => Math.max(0, prev - 1));
      } else {
        toast.error(res.error || "Failed to delete order", { id: toastId });
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 font-sans">
            Orders
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5 font-sans">
            Track and manage customer orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh orders"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-600 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            className="gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium rounded-md shadow-xs h-8 px-3 cursor-pointer"
            asChild
          >
            <Link href="/admin/orders/create">
              <Plus className="size-3.5 text-white" />
              Create Order
            </Link>
          </Button>
        </div>
      </div>

      {/* 7 Status Summary Cards (Readonly) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* TOTAL ORDERS */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Total Orders
            </span>
            <ShoppingBag className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-neutral-900 tabular-nums">
            {statusCounts?.TOTAL ?? totalOrders}
          </div>
        </div>

        {/* PENDING */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Pending
            </span>
            <Clock className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-amber-600 tabular-nums">
            {statusCounts?.PENDING ?? 0}
          </div>
        </div>

        {/* PROCESSING */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Processing
            </span>
            <RotateCw className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-blue-600 tabular-nums">
            {statusCounts?.PROCESSING ?? 0}
          </div>
        </div>

        {/* SHIPPED */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Shipped
            </span>
            <Package className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-indigo-600 tabular-nums">
            {statusCounts?.SHIPPED ?? 0}
          </div>
        </div>

        {/* ON THE WAY */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              On The Way
            </span>
            <Truck className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-orange-600 tabular-nums">
            {statusCounts?.ON_THE_WAY ?? 0}
          </div>
        </div>

        {/* DELIVERED */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Delivered
            </span>
            <CheckCircle2 className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-emerald-600 tabular-nums">
            {statusCounts?.DELIVERED ?? 0}
          </div>
        </div>

        {/* CANCELLED */}
        <div className="bg-white rounded-lg border border-neutral-200 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-sans">
              Cancelled
            </span>
            <XCircle className="size-3.5 text-neutral-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-sans text-red-600 tabular-nums">
            {statusCounts?.CANCELLED ?? 0}
          </div>
        </div>
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-60 font-sans">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
          <Input
            placeholder="Search orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-white font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          options={STATUS_OPTIONS}
          className="w-36 h-8 text-xs bg-white font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md"
        />

        <PeriodDateRangePicker
          value={dateRange}
          onChange={(val) => {
            setDateRange(val);
            setPage(1);
          }}
        />
      </div>

      {/* table */}
      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white font-sans text-neutral-850">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Order
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Customer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Shipping Address
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Payment Method
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Payment Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Items
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Total
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 font-sans">
              {loading ? (
                <TableBodySkeleton columns={ORDER_COLUMNS} rowCount={5} />
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-12 text-center text-neutral-400 font-sans text-sm"
                  >
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-neutral-50/40 transition-colors group"
                  >
                    {/* Order ID */}
                    <td className="px-4 py-3 font-sans">
                      <span className="font-semibold text-neutral-900 leading-snug">
                        {formatOrderId(order.id)}
                      </span>
                      {order.source && (
                        <div className="text-[10px] text-neutral-400 font-semibold uppercase mt-0.5 tracking-wider select-none">
                          via {order.source}
                        </div>
                      )}
                    </td>

                    {/* Customer */}
                    <td className="px-4 py-3 font-sans">
                      <div className="font-semibold text-neutral-900 leading-snug">
                        {order.customerName}
                      </div>
                      <div className="text-[11px] text-neutral-450 font-normal mt-0.5">
                        {order.customerEmail || "No Email"} &middot;{" "}
                        {order.customerPhone}
                      </div>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-neutral-500 whitespace-nowrap font-sans text-xs">
                      {formatOrderDate(order.createdAt)}
                    </td>

                    {/* Shipping Address */}
                    <td
                      className="px-4 py-3 text-neutral-600 font-sans text-xs max-w-[180px] truncate"
                      title={order.shippingAddress}
                    >
                      {order.shippingAddress}
                    </td>

                    {/* Payment Method */}
                    <td className="px-4 py-3 text-neutral-750 font-sans text-xs font-semibold">
                      {order.paymentMethod}
                    </td>

                    {/* Payment Status (paymentType) */}
                    <td className="px-4 py-3 font-sans">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md border py-0.5 px-2 text-[10px] font-bold uppercase tracking-wider font-sans",
                          PAYMENT_STATUS_STYLES[order.paymentType] ??
                            "bg-neutral-50 text-neutral-500 border-neutral-100",
                        )}
                      >
                        {order.paymentType.replace("_", " ")}
                      </span>
                    </td>

                    {/* Items count */}
                    <td className="px-4 py-3 text-right tabular-nums text-neutral-550 font-medium font-sans text-xs">
                      {order._count?.orderItems ?? 0}
                    </td>

                    {/* Amount payable */}
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-neutral-950 font-sans">
                      ৳{Number(order.amountPayable).toFixed(2)}
                    </td>

                    {/* Status badge */}
                    <td className="px-4 py-3 font-sans">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md border py-0.5 px-2 text-[10px] font-bold uppercase tracking-wider font-sans",
                          STATUS_STYLES[order.status],
                        )}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                    </td>

                    {/* 3-dot action menu */}
                    <td className="px-4 py-3 text-right font-sans">
                      <div className="relative inline-block">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => {
                            if (openMenuId === order.id) {
                              setOpenMenuId(null);
                              setMenuAnchor(null);
                            } else {
                              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                              setMenuAnchor({
                                top: rect.bottom + 4,
                                right: window.innerWidth - rect.right,
                              });
                              setOpenMenuId(order.id);
                            }
                          }}
                          className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Infinite Scroll Status & Sentinel */}
        <InfiniteScrollStatus
          loadingMore={loadingMore}
          hasMore={hasMore}
          totalCount={totalOrders}
          itemCount={orders.length}
          label="orders"
        />
        <div ref={sentinelRef} className="h-4 w-full pointer-events-none" />


      </div>

      {/* Fixed-position 3-dot dropdown — rendered outside overflow container to avoid clipping */}
      {openMenuId && menuAnchor && (() => {
        const order = orders.find((o) => o.id === openMenuId);
        if (!order) return null;
        return (
          <div
            ref={menuRef}
            style={{ position: "fixed", top: menuAnchor.top, right: menuAnchor.right, zIndex: 9999 }}
            className="w-36 bg-white border border-neutral-200 rounded-lg shadow-lg py-1 font-sans"
          >
            <a
              href={`/admin/orders/${order.id}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => { setOpenMenuId(null); setMenuAnchor(null); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              <Eye className="size-3.5 text-neutral-400" />
              View Details
            </a>
            {order.status !== "CANCELLED" && (
              <button
                onClick={() => { setOpenMenuId(null); setMenuAnchor(null); setStatusEditTarget(order); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                <Pencil className="size-3.5 text-neutral-400" />
                Edit Status
              </button>
            )}
            <div className="my-1 border-t border-neutral-100" />
            <button
              onClick={() => { setOpenMenuId(null); setMenuAnchor(null); setDeleteTarget(order); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <Trash2 className="size-3.5" />
              Delete
            </button>
          </div>
        );
      })()}

      {/* 1. Dynamic Order Details Modal */}
      <Dialog
        open={detailModalOpen}
        onOpenChange={(v) => !v && setDetailModalOpen(false)}
      >
        <DialogContent className="sm:max-w-2xl bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg overflow-y-auto max-h-[90vh]">
          {loadingDetail ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2">
              <Loader2 className="size-8 animate-spin text-neutral-500" />
              <span className="text-xs text-neutral-400 font-medium">
                Loading details...
              </span>
            </div>
          ) : selectedOrder ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-neutral-100 pb-4">
                <div>
                  <DialogTitle className="font-sans text-lg font-bold text-neutral-900">
                    Order {formatOrderId(selectedOrder.id)}
                  </DialogTitle>
                  <p className="text-xs text-neutral-400 mt-1">
                    Placed on {formatOrderDate(selectedOrder.createdAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-md border py-0.5 px-2.5 text-xs font-bold uppercase tracking-wider",
                    STATUS_STYLES[selectedOrder.status],
                  )}
                >
                  {selectedOrder.status.replace("_", " ")}
                </span>
              </div>

              {/* Customer / Shipping Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-100">
                  <h4 className="font-semibold text-neutral-850 uppercase tracking-wider mb-2">
                    Customer Information
                  </h4>
                  <div className="space-y-1 text-neutral-600">
                    <p className="font-semibold text-neutral-900 text-sm">
                      {selectedOrder.customerName}
                    </p>
                    <p>{selectedOrder.customerEmail || "No email provided"}</p>
                    <p>{selectedOrder.customerPhone}</p>
                  </div>
                </div>

                <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-100">
                  <h4 className="font-semibold text-neutral-850 uppercase tracking-wider mb-2">
                    Shipping & Payment
                  </h4>
                  <div className="space-y-1 text-neutral-600">
                    <p className="font-semibold text-neutral-900">Address:</p>
                    <p className="leading-relaxed">
                      {selectedOrder.shippingAddress}
                    </p>
                    <p className="mt-1">
                      <span className="font-semibold text-neutral-900">
                        Payment:
                      </span>{" "}
                      {selectedOrder.paymentMethod} &middot;{" "}
                      <span className="font-bold text-neutral-750">
                        {selectedOrder.paymentType}
                      </span>
                    </p>
                    {selectedOrder.source && (
                      <p className="mt-1">
                        <span className="font-semibold text-neutral-900">
                          Source:
                        </span>{" "}
                        <span className="font-bold text-neutral-750 uppercase">
                          {selectedOrder.source}
                        </span>
                      </p>
                    )}
                    {selectedOrder.mfsTxid && (
                      <p>
                        <span className="font-semibold text-neutral-900">
                          TxID:
                        </span>{" "}
                        {selectedOrder.mfsTxid}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Order Notes */}
              {selectedOrder.notes && (
                <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-200 text-xs">
                  <h5 className="font-semibold text-neutral-900 uppercase tracking-wider mb-1 font-sans">
                    Notes
                  </h5>
                  <p className="text-neutral-800 whitespace-pre-wrap font-sans">{selectedOrder.notes}</p>
                </div>
              )}

              {/* Order Items Table */}
              <div>
                <h4 className="text-xs font-semibold text-neutral-850 uppercase tracking-wider mb-3">
                  Order Items ({selectedOrder.orderItems?.length ?? 0})
                </h4>
                <div className="border border-neutral-150 rounded-lg overflow-hidden">
                  <table className="w-full text-xs text-neutral-800">
                    <thead className="bg-neutral-50 border-b border-neutral-150">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-neutral-500 uppercase tracking-wider">
                          Item
                        </th>
                        <th className="px-3 py-2 text-center font-semibold text-neutral-500 uppercase tracking-wider w-16">
                          Qty
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-neutral-500 uppercase tracking-wider w-24">
                          Price
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-neutral-500 uppercase tracking-wider w-24">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-150 bg-white">
                      {selectedOrder.orderItems?.map((item) => (
                        <tr key={item.id} className="hover:bg-neutral-50/50">
                          <td className="px-3 py-2 font-medium text-neutral-900">
                            <div>{item.productName}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-neutral-400">
                                {item.categoryName}{" "}
                                {item.subCategoryName
                                  ? `> ${item.subCategoryName}`
                                  : ""}
                              </span>
                              {item.variantLabel && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-[4px] text-[10px] font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                                  {item.variantLabel}
                                </span>
                              )}
                              {item.mlDeducted ? (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-[4px] text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  {item.mlDeducted}ml
                                </span>
                              ) : null}
                            </div>
                            {item.lotDeductions && item.lotDeductions.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="text-[10px] text-neutral-400 font-medium">From Lot:</span>
                                {item.lotDeductions.map((d, dIdx) => (
                                  <span
                                    key={d.id || dIdx}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-mono font-bold bg-amber-50 text-amber-900 border border-amber-250"
                                    title={d.lotItem?.lot?.title ? `${d.lotItem.lot.title} (${d.mlDeducted}ml)` : `${d.mlDeducted}ml`}
                                  >
                                    {d.lotItem?.lot?.lotNumber || `Lot #${d.lotItemId.slice(0, 8)}`}
                                    <span className="ml-1 text-[9px] font-sans font-semibold text-amber-700">({d.mlDeducted}ml)</span>
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-center font-medium text-neutral-800">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-2 text-right font-medium text-neutral-800">
                            ৳{Number(item.price).toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-neutral-900">
                            ৳{(Number(item.price) * item.quantity).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="flex justify-end font-sans">
                <div className="w-64 space-y-2 border-t border-neutral-100 pt-3 text-xs">
                  <div className="flex justify-between text-neutral-500">
                    <span>Subtotal</span>
                    <span className="font-semibold text-neutral-800">
                      ${Number(selectedOrder.subtotal).toFixed(2)}
                    </span>
                  </div>
                  {Number(selectedOrder.discountApplied) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>
                        Discount{" "}
                        {selectedOrder.couponCode
                          ? `(${selectedOrder.couponCode})`
                          : ""}
                      </span>
                      <span>
                        -${Number(selectedOrder.discountApplied).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-500">
                    <span>Delivery Charge</span>
                    <span>
                      ${Number(selectedOrder.deliveryCharge).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-150 pt-2 text-sm font-bold text-neutral-900">
                    <span>Total Amount</span>
                    <span>
                      ${Number(selectedOrder.amountPayable).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Amount Paid</span>
                    <span>${Number(selectedOrder.amountPaid).toFixed(2)}</span>
                  </div>
                  {Number(selectedOrder.dueAmount) > 0 ? (
                    <div className="flex justify-between text-red-650 font-bold border-t border-neutral-100 pt-1.5">
                      <span>Due Amount</span>
                      <span>${Number(selectedOrder.dueAmount).toFixed(2)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-1 text-emerald-600 font-bold border-t border-neutral-100 pt-1.5 text-xs">
                      <ShieldCheck className="size-4" /> Paid in Full
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-neutral-400">
              Failed to load order.
            </div>
          )}
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setDetailModalOpen(false)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
            >
              Close Details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. Order Status Edit Dialog */}
      <Dialog
        open={!!statusEditTarget}
        onOpenChange={(v) => !v && !updatingStatus && setStatusEditTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-md font-bold text-neutral-900">
              Update Order Status
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              Select the new status for order{" "}
              {statusEditTarget && formatOrderId(statusEditTarget.id)}.
            </DialogDescription>
          </DialogHeader>

          {statusEditTarget && (
            <div className="py-4 space-y-3 font-sans">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                Current Status:
              </label>
              <div className="flex">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md border py-0.5 px-2 text-[10px] font-bold uppercase tracking-wider font-sans",
                    STATUS_STYLES[statusEditTarget.status],
                  )}
                >
                  {statusEditTarget.status.replace("_", " ")}
                </span>
              </div>

              <div className="pt-2">
                <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider block mb-1.5">
                  Select New Status:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STATUS_OPTIONS.filter((o) => o.value !== "all").map(
                    (opt) => (
                      <button
                        key={opt.value}
                        onClick={() => handleStatusChange(opt.value as OrderStatus)}
                        disabled={updatingStatus}
                        className={cn(
                          "h-8 text-xs font-bold rounded-md border px-2 transition-colors cursor-pointer uppercase tracking-wide",
                          STATUS_STYLES[opt.value],
                          statusEditTarget.status === opt.value && "ring-2 ring-offset-1 ring-neutral-400",
                          "disabled:opacity-50 disabled:cursor-not-allowed",
                        )}
                      >
                        {opt.label}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-1 font-sans">
            <Button
              variant="outline"
              onClick={() => setStatusEditTarget(null)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md w-full"
              disabled={updatingStatus}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !isDeleting && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-md font-bold text-neutral-900">
              Delete Order {deleteTarget && formatOrderId(deleteTarget.id)}?
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              This will permanently delete the order from the system database.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4 font-sans">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="font-sans text-xs bg-red-600 hover:bg-red-700 text-white h-8 rounded-md flex items-center justify-center gap-1.5 cursor-pointer"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting && (
                <Loader2 className="size-3 animate-spin text-white" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
