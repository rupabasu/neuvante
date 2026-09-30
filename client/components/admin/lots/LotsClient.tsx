"use client";

import {
  ProductInventoryItem,
  ProductLotItem,
  InventorySummary,
  confirmLotAction,
  getInventorySummaryAction,
  getProductLotsAction,
  setActiveLotItemAction,
  mergeLotItemAction,
} from "@/actions/lots";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InfiniteScrollStatus } from "@/components/ui/infinite-scroll-status";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Droplet,
  Eye,
  GitMerge,
  Layers,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  initialItems: ProductInventoryItem[];
  initialSummary: InventorySummary;
  initialMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

type StatusFilter = "ALL" | "HAS_LOTS" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export function LotsClient({ initialItems, initialSummary, initialMeta }: Props) {
  const [items, setItems] = useState<ProductInventoryItem[]>(
    Array.isArray(initialItems) ? initialItems : [],
  );
  const [summary, setSummary] = useState<InventorySummary>(initialSummary);
  const [meta, setMeta] = useState(
    initialMeta || { total: 0, page: 1, limit: 50, totalPages: 1 },
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // View Lots Modal State
  const [selectedProduct, setSelectedProduct] = useState<ProductInventoryItem | null>(null);
  const [lotsModalOpen, setLotsModalOpen] = useState(false);
  const [productLots, setProductLots] = useState<ProductLotItem[]>([]);
  const [loadingLots, setLoadingLots] = useState(false);

  // Actions Loading State
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Merge Modal State
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [mergeSourceLot, setMergeSourceLot] = useState<ProductLotItem | null>(null);
  const [mergeTargetLotId, setMergeTargetLotId] = useState<string>("");
  const [merging, setMerging] = useState(false);

  // Fetch Inventory Data
  const loadInventory = useCallback(
    async (page: number = 1, isAppend: boolean = false) => {
      if (isAppend) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await getInventorySummaryAction({
          page,
          limit: 50,
          search: search.trim() || undefined,
          status: statusFilter === "ALL" || statusFilter === "HAS_LOTS" ? undefined : statusFilter,
        });
        if (res.success && res.data) {
          if (isAppend) {
            setItems((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const newItems = res.data.items.filter((p) => !existingIds.has(p.id));
              return [...prev, ...newItems];
            });
          } else {
            setItems(res.data.items);
          }
          setSummary(res.data.summary);
          setMeta(res.data.meta);
        } else {
          toast.error(res.error || "Failed to load inventory");
        }
      } catch (err: any) {
        toast.error(err.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, statusFilter],
  );

  const hasMore = meta.page < meta.totalPages;

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading && !loadingMore) {
      loadInventory(meta.page + 1, true);
    }
  }, [hasMore, loading, loadingMore, meta.page, loadInventory]);

  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    hasMore,
    isLoading: loading || loadingMore,
  });

  // Reload from page 1 whenever search or status filter changes (skip the
  // initial mount, since first-page data already arrived via the initial* props)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    loadInventory(1);
  }, [loadInventory]);

  // Open "View Lots" Modal for a product
  const handleOpenLotsModal = async (product: ProductInventoryItem) => {
    setSelectedProduct(product);
    setLotsModalOpen(true);
    setLoadingLots(true);
    try {
      const res = await getProductLotsAction(product.id);
      const loadedLots: ProductLotItem[] = Array.isArray(res.data)
        ? res.data
        : Array.isArray((res.data as any)?.lots)
        ? (res.data as any).lots
        : [];
      if (res.success) {
        setProductLots(loadedLots);
      } else {
        toast.error(res.error || "Failed to load batches for this product");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load product batches");
    } finally {
      setLoadingLots(false);
    }
  };

  // Re-fetch every page currently loaded into `items` (1..meta.page) and merge
  // them back in order. Used to refresh row data after a lot mutation without
  // truncating whatever the user has already scrolled through via infinite scroll.
  const reloadAllLoadedPages = useCallback(async () => {
    try {
      const pageNumbers = Array.from({ length: meta.page }, (_, i) => i + 1);
      const results = await Promise.all(
        pageNumbers.map((page) =>
          getInventorySummaryAction({
            page,
            limit: meta.limit,
            search: search.trim() || undefined,
            status: statusFilter === "ALL" || statusFilter === "HAS_LOTS" ? undefined : statusFilter,
          }),
        ),
      );
      const merged = results.flatMap((r) => (r.success && r.data ? r.data.items : []));
      setItems(merged);
      const last = results[results.length - 1];
      if (last?.success && last.data) {
        setSummary(last.data.summary);
        setMeta(last.data.meta);
      }
    } catch (err) {
      console.error(err);
    }
  }, [meta.page, meta.limit, search, statusFilter]);

  // Reload lots in modal after an action
  const reloadProductLots = async (productId: string) => {
    try {
      const res = await getProductLotsAction(productId);
      const loadedLots: ProductLotItem[] = Array.isArray(res.data)
        ? res.data
        : Array.isArray((res.data as any)?.lots)
        ? (res.data as any).lots
        : [];
      if (res.success) {
        setProductLots(loadedLots);
        const available = loadedLots.filter(
          (l) => l.status === "ACTIVE" || l.status === "QUEUED",
        );
        const totalMl = available.reduce(
          (sum, l) => sum + (Number(l.remainingMl) || 0),
          0,
        );
        const totalBottles = available.reduce(
          (sum, l) =>
            sum +
            (l.bottleSizeMl > 0
              ? Math.floor((Number(l.remainingMl) || 0) / l.bottleSizeMl)
              : 0),
          0,
        );
        setSelectedProduct((prev) =>
          prev
            ? { ...prev, remainingMl: totalMl, bottlesLeft: totalBottles }
            : null,
        );
      }
      // Also silently refresh the main inventory list (preserving scroll depth)
      reloadAllLoadedPages();
    } catch (err) {
      console.error(err);
    }
  };

  // Confirm a pending lot item
  const handleConfirmLot = async (lotItem: ProductLotItem) => {
    if (!selectedProduct) return;
    setActionLoadingId(lotItem.id);
    try {
      const res = await confirmLotAction(lotItem.id);
      if (res.success) {
        toast.success(
          `Batch ${lotItem.lotNumber} verified & credited to product inventory!`,
        );
        await reloadProductLots(selectedProduct.id);
      } else {
        toast.error(res.error || "Failed to confirm batch");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to confirm batch");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Set lot as active selling batch
  const handleSetActiveLot = async (lotItem: ProductLotItem) => {
    if (!selectedProduct) return;
    setActionLoadingId(lotItem.id);
    try {
      const res = await setActiveLotItemAction(selectedProduct.id, lotItem.id);
      if (res.success) {
        toast.success(
          `Batch ${lotItem.lotNumber} is now active! Decant prices updated.`,
        );
        await reloadProductLots(selectedProduct.id);
      } else {
        toast.error(res.error || "Failed to set active batch");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to set active batch");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Open Merge Modal
  const handleOpenMergeModal = (sourceLot: ProductLotItem) => {
    setMergeSourceLot(sourceLot);
    const candidates = productLots.filter(
      (l) => l.id !== sourceLot.id && l.status !== "CONSUMED" && l.status !== "PENDING",
    );
    setMergeTargetLotId(candidates.length > 0 ? candidates[0].id : "");
    setMergeModalOpen(true);
  };

  // Confirm Merge
  const handleExecuteMerge = async () => {
    if (!mergeSourceLot || !mergeTargetLotId || !selectedProduct) return;
    setMerging(true);
    try {
      const res = await mergeLotItemAction(mergeSourceLot.id, mergeTargetLotId);
      if (res.success) {
        toast.success(res.data?.message || "Batches merged successfully!");
        setMergeModalOpen(false);
        setMergeSourceLot(null);
        await reloadProductLots(selectedProduct.id);
      } else {
        toast.error(res.error || "Failed to merge batches");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to merge batches");
    } finally {
      setMerging(false);
    }
  };

  // Count products with batches
  const productsWithLotsCount = useMemo(() => {
    return items.filter((p) => p.totalLotsCount > 0).length;
  }, [items]);

  // Filtered items on client for immediate response
  const filteredItems = useMemo(() => {
    return items.filter((p) => {
      if (statusFilter === "HAS_LOTS" && p.totalLotsCount === 0) return false;
      if (statusFilter !== "ALL" && statusFilter !== "HAS_LOTS" && p.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const term = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(term) ||
        p.brand.toLowerCase().includes(term)
      );
    });
  }, [items, search, statusFilter]);

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Inventory batches
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Monitor perfume bottles left, bulk decant liquid stock, and batch allocations.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadInventory(1, false)}
            disabled={loading}
            className="h-9 px-3 border-neutral-200 text-neutral-700 hover:bg-neutral-50 rounded-[6px]"
          >
            <RefreshCw
              size={14}
              className={cn("mr-1.5", loading && "animate-spin text-neutral-500")}
            />
            Refresh
          </Button>
          <Link href="/admin/expenses?new=true">
            <Button
              size="sm"
              className="h-9 px-4 bg-neutral-900 hover:bg-neutral-800 text-white rounded-[6px] shadow-sm font-medium flex items-center gap-1.5"
            >
              <Plus size={15} />
              Add inventory
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Perfumes */}
        <div className="bg-white border border-neutral-200/80 rounded-[8px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Total Perfumes
            </span>
            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600">
              <Package size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-neutral-900">
              {summary.totalPerfumes}
            </span>
            <span className="text-xs text-neutral-500">products listed</span>
          </div>
        </div>

        {/* Card 2: Full Bottles Available */}
        <div className="bg-white border border-neutral-200/80 rounded-[8px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Bottles Available
            </span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShoppingBag size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-700">
              {summary.totalBottlesAvailable}
            </span>
            <span className="text-xs text-neutral-500">unopened bottles</span>
          </div>
        </div>

        {/* Card 3: Total Liquid ML */}
        <div className="bg-white border border-neutral-200/80 rounded-[8px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Total Liquid ML
            </span>
            <div className="w-8 h-8 rounded-full bg-sky-50 flex items-center justify-center text-sky-600">
              <Droplet size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-sky-700">
              {summary.totalLiquidMl.toLocaleString()}
            </span>
            <span className="text-xs text-neutral-500">ml decant stock</span>
          </div>
        </div>

        {/* Card 4: Total Valuation */}
        <div className="bg-white border border-neutral-200/80 rounded-[8px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Stock Valuation
            </span>
            <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
              <Coins size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-neutral-900">
              ৳{summary.totalValuation.toLocaleString()}
            </span>
            <span className="text-xs text-neutral-500">total asset cost</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-neutral-200/80 rounded-[8px] p-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search perfume or brand..."
            className="h-9 pl-9 pr-8 text-xs bg-neutral-50/50 border-neutral-200 focus:bg-white transition-colors rounded-[6px]"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { label: "All", value: "ALL" },
              {
                label: `Has Batches${productsWithLotsCount > 0 ? ` (${productsWithLotsCount})` : ""}`,
                value: "HAS_LOTS",
              },
              { label: "In Stock", value: "IN_STOCK" },
              { label: "Low Stock", value: "LOW_STOCK" },
              { label: "Out of Stock", value: "OUT_OF_STOCK" },
            ] as const
          ).map((filter) => {
            const isActive = statusFilter === filter.value;
            return (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={cn(
                  "px-3 py-1.5 rounded-[6px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                  isActive
                    ? "bg-neutral-900 text-white shadow-xs"
                    : "text-neutral-600 hover:bg-neutral-100",
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Inventory Batches Table (Matching User's Reference) */}
      <div className="bg-white border border-neutral-200/80 rounded-[8px] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/60 text-neutral-500 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4 min-w-[220px]">PERFUME</th>
                <th className="py-3 px-4 min-w-[90px]">SIZE</th>
                <th className="py-3 px-4 min-w-[120px]">BOTTLES LEFT</th>
                <th className="py-3 px-4 min-w-[200px]">STOCK REMAINING</th>
                <th className="py-3 px-4 min-w-[110px]">VALUE LEFT</th>
                <th className="py-3 px-4 min-w-[110px]">STATUS</th>
                <th className="py-3 px-4 text-right min-w-[130px]">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    {/* PERFUME Column */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[6px] bg-neutral-200/80 flex-shrink-0" />
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="h-3.5 bg-neutral-200/80 rounded w-36" />
                          <div className="h-2.5 bg-neutral-100 rounded w-20" />
                        </div>
                      </div>
                    </td>

                    {/* ML Column */}
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 bg-neutral-200/70 rounded w-12" />
                    </td>

                    {/* BOTTLES LEFT Column */}
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 bg-neutral-200/70 rounded w-16" />
                    </td>

                    {/* STOCK REMAINING Column */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 max-w-[220px]">
                        <div className="flex-1 h-2 bg-neutral-200/70 rounded-full" />
                        <div className="h-3 bg-neutral-100 rounded w-10" />
                      </div>
                    </td>

                    {/* VALUE LEFT Column */}
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 bg-neutral-200/70 rounded w-16" />
                    </td>

                    {/* STATUS Column */}
                    <td className="py-3.5 px-4">
                      <div className="h-5 bg-neutral-200/60 rounded-[4px] w-16" />
                    </td>

                    {/* ACTIONS Column */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-8 bg-neutral-200/70 rounded-[5px] w-24 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-neutral-400">
                    <Package size={28} className="mx-auto mb-2 text-neutral-300" />
                    No perfume inventory records found.
                  </td>
                </tr>
              ) : (
                filteredItems.map((product) => {
                  const hasStock = product.remainingMl > 0;
                  const bottleSize = product.fullBottleSizeMl || 100;
                  const progressPct = Math.min(
                    100,
                    Math.round(
                      (product.remainingMl /
                        Math.max(product.remainingMl, bottleSize)) *
                        100,
                    ),
                  );

                  return (
                    <tr
                      key={product.id}
                      className={cn(
                        "hover:bg-neutral-50/60 transition-colors group",
                        product.totalLotsCount > 0 && "bg-neutral-50/30",
                      )}
                    >
                      {/* PERFUME Column */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-10 h-10 rounded-[6px] overflow-hidden bg-neutral-100 border border-neutral-200 flex-shrink-0 flex items-center justify-center">
                            {product.images && product.images[0] ? (
                              <Image
                                src={product.images[0]}
                                alt={product.name}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : (
                              <Droplet size={18} className="text-neutral-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-neutral-900 truncate max-w-[200px] sm:max-w-[260px] text-[13px]">
                                {product.name}
                              </span>
                              {product.totalLotsCount > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-neutral-900 text-white font-mono font-medium">
                                  {product.totalLotsCount} lot{product.totalLotsCount === 1 ? "" : "s"}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-neutral-400 truncate">
                              {product.brand}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* SIZE Column */}
                      <td className="py-3 px-4">
                        <span className="font-medium text-neutral-700">
                          {product.fullBottleSizeMl}ml
                        </span>
                      </td>

                      {/* BOTTLES LEFT Column */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "font-semibold text-xs",
                              product.bottlesLeft > 0
                                ? "text-neutral-900"
                                : "text-neutral-400",
                            )}
                          >
                            {product.bottlesLeft} bottle{product.bottlesLeft === 1 ? "" : "s"}
                          </span>
                        </div>
                      </td>

                      {/* STOCK REMAINING Column (Progress Bar matching reference image) */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 max-w-[220px]">
                          <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/60">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                product.remainingMl <= 0
                                  ? "bg-transparent"
                                  : product.status === "LOW_STOCK"
                                  ? "bg-amber-500"
                                  : "bg-neutral-900",
                              )}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-neutral-500 whitespace-nowrap">
                            {product.remainingMl}ml
                          </span>
                        </div>
                      </td>

                      {/* VALUE LEFT Column */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-neutral-900">
                          ৳{product.totalValueLeft.toLocaleString()}
                        </span>
                      </td>

                      {/* STATUS Column */}
                      <td className="py-3 px-4">
                        {product.status === "IN_STOCK" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            In Stock
                          </span>
                        )}
                        {product.status === "LOW_STOCK" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Low Stock
                          </span>
                        )}
                        {product.status === "OUT_OF_STOCK" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-neutral-100 text-neutral-500 border border-neutral-200">
                            Out of Stock
                          </span>
                        )}
                      </td>

                      {/* ACTIONS Column */}
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenLotsModal(product)}
                          className={cn(
                            "h-8 px-3 text-xs border-neutral-200 hover:bg-neutral-100 hover:text-neutral-900 rounded-[5px] inline-flex items-center gap-1.5 font-medium shadow-2xs cursor-pointer",
                            product.totalLotsCount > 0 &&
                              "border-neutral-400 bg-neutral-50 text-neutral-900 font-semibold",
                          )}
                        >
                          <Eye size={13} />
                          View Lots
                          {product.totalLotsCount > 0 && (
                            <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-neutral-200 text-neutral-800 font-mono">
                              {product.totalLotsCount}
                            </span>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Infinite Scroll Status & Sentinel */}
        <InfiniteScrollStatus
          loadingMore={loadingMore}
          hasMore={hasMore}
          totalCount={meta.total}
          itemCount={filteredItems.length}
          label="products"
        />
        <div ref={sentinelRef} className="h-4 w-full pointer-events-none" />
      </div>

      {/* "View Lots" Modal for a specific perfume */}
      <Dialog open={lotsModalOpen} onOpenChange={setLotsModalOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-[95vw] sm:max-w-5xl lg:max-w-6xl xl:max-w-6xl p-0 overflow-hidden bg-white rounded-[10px] border border-neutral-200 shadow-2xl"
        >
          {selectedProduct && (
            <>
              {/* Modal Top Header */}
              <div className="p-5 border-b border-neutral-200 bg-neutral-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-[6px] overflow-hidden bg-white border border-neutral-200 flex-shrink-0 flex items-center justify-center shadow-xs">
                    {selectedProduct.images && selectedProduct.images[0] ? (
                      <Image
                        src={selectedProduct.images[0]}
                        alt={selectedProduct.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <Droplet size={20} className="text-neutral-400" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-neutral-900 leading-tight">
                      {selectedProduct.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-neutral-500 font-medium">
                        {selectedProduct.brand}
                      </span>
                      <span className="text-neutral-300">•</span>
                      <span className="text-xs text-neutral-500">
                        Bottle Size: <b>{selectedProduct.fullBottleSizeMl}ml</b>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="bg-white border border-neutral-200 rounded-[6px] px-3.5 py-1.5 text-xs shadow-2xs">
                    <span className="text-neutral-400 text-[11px] block">
                      Total Liquid
                    </span>
                    <span className="font-bold text-neutral-900 text-sm">
                      {selectedProduct.remainingMl}ml
                    </span>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-[6px] px-3.5 py-1.5 text-xs shadow-2xs">
                    <span className="text-neutral-400 text-[11px] block">
                      Full Bottles
                    </span>
                    <span className="font-bold text-emerald-700 text-sm">
                      {selectedProduct.bottlesLeft}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Body: Batches Table */}
              <div className="p-6 overflow-y-auto max-h-[65vh]">
                {loadingLots ? (
                  <div className="border border-neutral-200 rounded-[8px] overflow-x-auto shadow-2xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50/80 text-neutral-500 font-semibold uppercase tracking-wider text-[11px]">
                          <th className="py-3 px-4 min-w-[150px]">Date / Batch #</th>
                          <th className="py-3 px-4 min-w-[70px]">Size</th>
                          <th className="py-3 px-4 min-w-[105px]">Cost/Bottle</th>
                          <th className="py-3 px-4 min-w-[95px]">Cost/ML</th>
                          <th className="py-3 px-4 min-w-[100px]">Bottles Left</th>
                          <th className="py-3 px-4 min-w-[160px]">Stock Remaining</th>
                          <th className="py-3 px-4 min-w-[90px]">Status</th>
                          <th className="py-3 px-4 min-w-[170px] text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <tr key={i} className="animate-pulse">
                            <td className="py-3 px-4">
                              <div className="h-4 w-28 bg-neutral-200/80 rounded" />
                              <div className="h-3 w-20 bg-neutral-100 rounded mt-1.5" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-4 w-12 bg-neutral-200/70 rounded" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-4 w-16 bg-neutral-200/70 rounded" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-4 w-14 bg-neutral-200/70 rounded" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-4 w-14 bg-neutral-200/70 rounded" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-4 w-32 bg-neutral-200/70 rounded" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-5 w-16 bg-neutral-200/60 rounded-[4px]" />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="h-7 w-28 bg-neutral-200/60 rounded-[4px] ml-auto" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : productLots.length === 0 ? (
                  <div className="py-14 text-center text-neutral-400">
                    <Package size={28} className="mx-auto mb-2 text-neutral-300" />
                    No batches recorded yet for this perfume.
                  </div>
                ) : (
                  <div className="border border-neutral-200 rounded-[8px] overflow-x-auto shadow-2xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50/80 text-neutral-500 font-semibold uppercase tracking-wider text-[11px]">
                          <th className="py-3 px-4 min-w-[150px]">Date / Batch #</th>
                          <th className="py-3 px-4 min-w-[70px]">Size</th>
                          <th className="py-3 px-4 min-w-[105px]">Cost/Bottle</th>
                          <th className="py-3 px-4 min-w-[95px]">Cost/ML</th>
                          <th className="py-3 px-4 min-w-[100px]">Bottles Left</th>
                          <th className="py-3 px-4 min-w-[160px]">Stock Remaining</th>
                          <th className="py-3 px-4 min-w-[90px]">Status</th>
                          <th className="py-3 px-4 min-w-[170px] text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {productLots.map((lot) => {
                          const formattedDate = new Date(
                            lot.purchaseDate,
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          });

                          const isPending = lot.status === "PENDING";
                          const isActive = lot.status === "ACTIVE";
                          const isQueued = lot.status === "QUEUED";
                          const isConsumed = lot.status === "CONSUMED";
                          const hasStock = Number(lot.remainingMl) > 0;
                          const bottlesCount =
                            lot.bottlesLeft !== undefined
                              ? lot.bottlesLeft
                              : Math.floor(Number(lot.remainingMl) / lot.bottleSizeMl);

                          const lotProgress = Math.min(
                            100,
                            Math.round(
                              (Number(lot.remainingMl) /
                                Math.max(Number(lot.remainingMl), Number(lot.initialTotalMl))) *
                                100,
                            ),
                          );

                          return (
                            <tr
                              key={lot.id}
                              className={cn(
                                "hover:bg-neutral-50/60 transition-colors",
                                isActive && "bg-emerald-50/20",
                              )}
                            >
                              {/* Date / Batch # */}
                              <td className="py-3 px-4">
                                <div>
                                  <div className="font-semibold text-neutral-900 flex items-center gap-1.5">
                                    <Calendar size={12} className="text-neutral-400" />
                                    {formattedDate}
                                  </div>
                                  <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                                    {lot.lotNumber}
                                  </div>
                                  {lot.supplier && (
                                    <div className="text-[10px] text-neutral-400">
                                      Source: {lot.supplier}
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Size */}
                              <td className="py-3 px-4">
                                <span className="font-semibold text-neutral-800">
                                  {lot.bottleSizeMl}ml
                                </span>
                              </td>

                              {/* Cost/Bottle */}
                              <td className="py-3 px-4 font-bold text-neutral-900">
                                ৳{Number(lot.unitBuyingPrice).toLocaleString()}
                              </td>

                              {/* Cost/ML */}
                              <td className="py-3 px-4 font-medium text-neutral-700">
                                ৳{Number(lot.costPerMl).toFixed(2)}
                              </td>

                              {/* Bottles Left */}
                              <td className="py-3 px-4">
                                <span
                                  className={cn(
                                    "font-bold text-xs",
                                    bottlesCount > 0
                                      ? "text-neutral-900"
                                      : "text-neutral-400",
                                  )}
                                >
                                  {bottlesCount} / {lot.initialQuantity}
                                </span>
                              </td>

                              {/* Stock Remaining */}
                              <td className="py-3 px-4 min-w-[160px]">
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[11px]">
                                    <span className="font-semibold text-neutral-800">
                                      {lot.remainingMl}ml
                                    </span>
                                    <span className="text-neutral-400">
                                      / {lot.initialTotalMl}ml
                                    </span>
                                  </div>
                                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/60">
                                    <div
                                      className={cn(
                                        "h-full rounded-full transition-all",
                                        isActive
                                          ? "bg-emerald-600"
                                          : isConsumed
                                          ? "bg-transparent"
                                          : "bg-neutral-800",
                                      )}
                                      style={{ width: `${lotProgress}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              {/* Status */}
                              <td className="py-3 px-4">
                                {isActive && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    Active
                                  </span>
                                )}
                                {isQueued && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-800 border border-blue-200">
                                    Queued
                                  </span>
                                )}
                                {isPending && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                                    Pending
                                  </span>
                                )}
                                {isConsumed && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider bg-neutral-100 text-neutral-500 border border-neutral-200">
                                    Consumed
                                  </span>
                                )}
                              </td>

                              {/* Actions: Set Active & Merge */}
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  {!isConsumed && hasStock && (
                                    <>
                                      {isActive ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-[4px] border border-emerald-200">
                                          <CheckCircle2 size={12} /> Active
                                        </span>
                                      ) : (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          disabled={actionLoadingId === lot.id || isPending}
                                          onClick={() => handleSetActiveLot(lot)}
                                          className="h-7 px-2 text-[11px] font-medium border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-[4px] cursor-pointer shadow-2xs"
                                          title="Set this batch as currently active for sales"
                                        >
                                          {actionLoadingId === lot.id ? (
                                            <Loader2 size={12} className="animate-spin" />
                                          ) : (
                                            <CheckCircle2 size={12} className="mr-1" />
                                          )}
                                          Set Active
                                        </Button>
                                      )}

                                      <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={actionLoadingId === lot.id}
                                        onClick={() => handleOpenMergeModal(lot)}
                                        className="h-7 px-2 text-[11px] font-medium border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-[4px] cursor-pointer shadow-2xs"
                                        title="Consolidate remaining liquid into another batch"
                                      >
                                        <GitMerge size={12} className="mr-1 text-neutral-500" />
                                        Merge
                                      </Button>
                                    </>
                                  )}
                                  {isConsumed && (
                                    <span className="text-neutral-400 text-[11px] italic pr-2">
                                      Depleted
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-neutral-200 bg-neutral-50/50 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLotsModalOpen(false)}
                  className="h-8 px-4 text-xs cursor-pointer"
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Merge Batches Modal */}
      <Dialog open={mergeModalOpen} onOpenChange={setMergeModalOpen}>
        <DialogContent className="max-w-md bg-white rounded-[10px] border border-neutral-200 p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <GitMerge size={16} className="text-neutral-700" />
              Consolidate Liquid Batches
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 mt-1">
              Transfer remaining liquid from an almost empty bottle into another batch of the same perfume.
            </DialogDescription>
          </DialogHeader>

          {mergeSourceLot && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-[6px]">
                <span className="text-neutral-400 font-medium block">
                  Source Batch to empty:
                </span>
                <span className="font-bold text-neutral-900 mt-0.5 block">
                  {mergeSourceLot.lotNumber} ({mergeSourceLot.remainingMl}ml remaining)
                </span>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1.5">
                  Select Target Batch:
                </label>
                <select
                  value={mergeTargetLotId}
                  onChange={(e) => setMergeTargetLotId(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-neutral-200 rounded-[6px] text-xs focus:outline-hidden focus:border-neutral-900"
                >
                  {productLots
                    .filter(
                      (l) =>
                        l.id !== mergeSourceLot.id &&
                        l.status !== "CONSUMED" &&
                        l.status !== "PENDING",
                    )
                    .map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.lotNumber} ({target.status} - {target.remainingMl}ml left)
                      </option>
                    ))}
                </select>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-[6px] text-amber-800 text-[11px] leading-relaxed">
                After consolidation, the source batch status will become <b>CONSUMED</b> (depleted) and its {mergeSourceLot.remainingMl}ml will be added to the chosen target batch.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMergeModalOpen(false)}
              className="h-8 px-3 text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteMerge}
              disabled={merging || !mergeTargetLotId}
              className="h-8 px-4 text-xs bg-neutral-900 hover:bg-neutral-800 text-white font-medium"
            >
              {merging ? (
                <Loader2 size={13} className="animate-spin mr-1.5" />
              ) : (
                <GitMerge size={13} className="mr-1.5" />
              )}
              Confirm Merge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
