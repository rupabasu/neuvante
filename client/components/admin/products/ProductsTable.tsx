"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Search,
  Plus,
  Package,
  Loader2,
  Eye,
  RotateCw,
  CheckCircle2,
  Clock,
  TrendingUp,
  Sparkles,
  Flame,
  Ban,
} from "lucide-react";
import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { InfiniteScrollStatus } from "@/components/ui/infinite-scroll-status";
import { Select } from "@/components/common/form/Select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn, resolveImageUrl } from "@/lib/utils";
import {
  getProductsAction,
  deleteProductAction,
  type Product,
  type ProductStatusCounts,
  type ProductsResponse,
} from "@/actions/products";
import { toast } from "sonner";

const PRODUCT_COLUMNS: SkeletonColumn[] = [
  { type: "image-text" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "badge", align: "center" },
  { type: "badge", align: "center" },
  { type: "badge", align: "center" },
  { type: "button", align: "right" },
];

const PRODUCT_STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Draft" },
  { value: "POPULAR", label: "Popular" },
  { value: "STOCK_OUT", label: "Stock Out" },
  { value: "BEST_SELLING", label: "Best Selling" },
  { value: "NEW_ARRIVAL", label: "New Arrival" },
];

function fmt(n: number) {
  return `৳${(n ?? 0).toFixed(2)}`;
}

interface ProductsTableProps {
  initialData?: ProductsResponse | null;
}

export function ProductsTable({ initialData = null }: ProductsTableProps) {
  const [products, setProducts] = useState<Product[]>(
    initialData?.products ?? [],
  );
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [statusCounts, setStatusCounts] = useState<ProductStatusCounts>(
    initialData?.statusCounts ?? {
      ACTIVE: 0,
      DRAFT: 0,
      BEST_SELLING: 0,
      NEW_ARRIVAL: 0,
      POPULAR: 0,
      STOCK_OUT: 0,
    },
  );

  // Pagination states
  const [page, setPage] = useState(initialData?.meta.page ?? 1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(initialData?.meta.totalPages ?? 1);
  const [totalProducts, setTotalProducts] = useState(initialData?.meta.total ?? 0);

  const hasMore = page < totalPages;

  // Deletion States
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Load products
  async function loadData(targetPage: number = 1, isAppend: boolean = false) {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      let statusArg: string | undefined = undefined;
      let badgeArg: string | undefined = undefined;

      if (statusFilter === "BEST_SELLING" || statusFilter === "NEW_ARRIVAL") {
        badgeArg = statusFilter;
      } else if (statusFilter !== "ALL") {
        statusArg = statusFilter;
      }

      const res = await getProductsAction({
        page: targetPage,
        limit,
        search: debouncedSearch || undefined,
        status: statusArg,
        badge: badgeArg,
      });

      if (res.success && res.data) {
        if (isAppend) {
          setProducts((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newItems = res.data.products.filter((p) => !existingIds.has(p.id));
            return [...prev, ...newItems];
          });
        } else {
          setProducts(res.data.products);
        }
        if (res.data.statusCounts) {
          setStatusCounts(res.data.statusCounts);
        }
        setPage(targetPage);
        setTotalPages(res.data.meta.totalPages);
        setTotalProducts(res.data.meta.total);
      } else {
        toast.error(res.error || "Failed to load products");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred while loading products");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  // Reload from page 1 on search or status filter change (skip the initial
  // mount, since first-page data already arrived via the initialData prop)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialData) {
        toast.error("Failed to load products");
      }
      return;
    }
    loadData(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData(1, false);
    setIsRefreshing(false);
    toast.success("Products refreshed");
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

  // Handle delete operation
  async function handleDelete() {
    if (!deleteTarget) return;
    setIsMutating(true);
    const toastId = toast.loading("Deleting product...");
    try {
      const res = await deleteProductAction(deleteTarget.id);
      if (res.success) {
        toast.success("Product deleted successfully!", { id: toastId });
        setDeleteTarget(null);
        setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setTotalProducts((prev) => Math.max(0, prev - 1));
      } else {
        toast.error(res.error || "Failed to delete product", { id: toastId });
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setIsMutating(false);
    }
  }

  const productStatCards = [
    {
      key: "ACTIVE",
      label: "ACTIVE",
      count: statusCounts.ACTIVE,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      border: "border-emerald-100",
      filterValue: "ACTIVE",
    },
    {
      key: "DRAFT",
      label: "DRAFT",
      count: statusCounts.DRAFT,
      icon: Clock,
      color: "text-neutral-600",
      bg: "bg-neutral-100",
      border: "border-neutral-200",
      filterValue: "DRAFT",
    },
    {
      key: "BEST_SELLING",
      label: "BEST SELLING",
      count: statusCounts.BEST_SELLING,
      icon: Flame,
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-100",
      filterValue: "BEST_SELLING",
    },
    {
      key: "NEW_ARRIVAL",
      label: "NEW ARRIVAL",
      count: statusCounts.NEW_ARRIVAL,
      icon: Sparkles,
      color: "text-blue-600",
      bg: "bg-blue-50",
      border: "border-blue-100",
      filterValue: "NEW_ARRIVAL",
    },
    {
      key: "POPULAR",
      label: "POPULAR",
      count: statusCounts.POPULAR,
      icon: TrendingUp,
      color: "text-purple-600",
      bg: "bg-purple-50",
      border: "border-purple-100",
      filterValue: "POPULAR",
    },
    {
      key: "STOCK_OUT",
      label: "STOCK OUT",
      count: statusCounts.STOCK_OUT,
      icon: Ban,
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-100",
      filterValue: "STOCK_OUT",
    },
  ];

  return (
    <div className="space-y-4 font-sans">
      {/* 6 Top Status Cards (Readonly) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {productStatCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.key}
              className="flex items-center justify-between p-3.5 rounded-lg border border-neutral-200 bg-white shadow-xs text-left"
            >
              <div>
                <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  {card.label}
                </p>
                <p className="text-xl font-bold text-neutral-900 mt-1 tabular-nums">
                  {card.count.toLocaleString()}
                </p>
              </div>
              <div
                className={cn(
                  "p-2 rounded-md shrink-0",
                  card.bg,
                  card.color
                )}
              >
                <Icon className="size-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm bg-white font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0"
            />
          </div>

          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              options={PRODUCT_STATUS_OPTIONS}
              className="h-8 text-xs font-sans border-neutral-200 bg-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh products"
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
            <Link href="/admin/products/add">
              <Plus className="size-3.5 text-white" />
              Add Product
            </Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white font-sans text-neutral-850">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Product Name
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Category
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Gender
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Buying Price
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Regular Price
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Selling Price
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Discount
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Total Stock
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 font-sans">
              {loading ? (
                <TableBodySkeleton columns={PRODUCT_COLUMNS} rowCount={5} />
              ) : products.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-12 text-center text-neutral-400 font-sans text-sm"
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const margin =
                    product.sellingPrice > 0
                      ? (
                          ((product.sellingPrice - product.buyingPrice) /
                            product.sellingPrice) *
                          100
                        ).toFixed(0)
                      : "0";
                  
                  const totalStock = product.variants && product.variants.length > 0
                    ? product.variants.reduce((acc, v) => acc + (v.stock ?? 0), 0)
                    : (product.stock ?? 0);

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-neutral-50/40 transition-colors group"
                    >
                      {/* Name + image + margin / lot */}
                      <td className="px-4 py-3 font-sans max-w-[280px]">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveImageUrl(product.images[0])}
                              alt={product.name}
                              className="size-9 rounded object-cover border border-neutral-200 shadow-xs flex-shrink-0"
                              onError={(e) => {
                                e.currentTarget.src =
                                  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=150";
                              }}
                            />
                          ) : (
                            <div className="size-9 rounded bg-neutral-100 flex items-center justify-center border border-neutral-200 shadow-xs flex-shrink-0">
                              <Package className="size-4 text-neutral-400" />
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-neutral-900 leading-snug truncate">
                              {product.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[10px] text-neutral-400 font-medium font-sans">
                                margin {margin}%
                              </span>
                              {product.activeLotNumber && (
                                <>
                                  <span className="text-neutral-300">•</span>
                                  <span className="text-[9px] font-mono font-medium text-neutral-600 bg-neutral-100 border border-neutral-200/80 px-1 py-0.2 rounded">
                                    Lot #{product.activeLotNumber}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3 text-center font-sans text-neutral-800 font-semibold text-xs whitespace-nowrap">
                        {product.category?.name ?? (
                          <span className="text-neutral-300 font-light">—</span>
                        )}
                      </td>

                      {/* Gender */}
                      <td className="px-4 py-3 text-center font-sans text-neutral-600 text-xs whitespace-nowrap">
                        {product.gender ? (
                          <span className="capitalize">{product.gender.toLowerCase()}</span>
                        ) : (
                          <span className="text-neutral-300 font-light">—</span>
                        )}
                      </td>

                      {/* Buying price */}
                      <td className="px-4 py-3 text-center tabular-nums text-neutral-400 font-sans">
                        {product.buyingPrice ? fmt(product.buyingPrice) : "—"}
                      </td>

                      {/* Regular price */}
                      <td className="px-4 py-3 text-center tabular-nums text-neutral-950 font-sans font-medium">
                        {fmt(product.regularPrice)}
                      </td>

                      {/* Selling price */}
                      <td className="px-4 py-3 text-center tabular-nums text-neutral-950 font-sans font-semibold">
                        {fmt(product.sellingPrice)}
                      </td>

                      {/* Discount */}
                      <td className="px-4 py-3 text-center tabular-nums font-sans">
                        {product.discountRate > 0 ? (
                          <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded text-[11px] border border-emerald-100">
                            {product.discountRate}% Off
                          </span>
                        ) : (
                          <span className="text-neutral-400 font-light">
                            &mdash;
                          </span>
                        )}
                      </td>

                      {/* Total stock: Only show ML */}
                      <td className="px-4 py-3 text-center tabular-nums font-sans">
                        {(() => {
                          const remainingMl = Number(product.remainingMl ?? 0);
                          return (
                            <span
                              className={cn(
                                "font-semibold px-2.5 py-0.5 rounded-md text-xs border inline-flex items-center gap-1",
                                remainingMl <= 0
                                  ? "text-red-700 bg-red-50 border-red-150"
                                  : remainingMl <= 50
                                    ? "text-amber-700 bg-amber-50 border-amber-150"
                                    : "text-emerald-700 bg-emerald-50 border-emerald-150",
                              )}
                            >
                              {remainingMl} ML
                            </span>
                          );
                        })()}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 text-center font-sans">
                        <Badge
                          className={cn(
                            "font-sans border-none shadow-none font-bold text-[10px] uppercase tracking-wider py-0.5 px-2",
                            product.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : product.status === "POPULAR"
                                ? "bg-purple-50 text-purple-700"
                                : product.status === "STOCK_OUT"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-neutral-100 text-neutral-600",
                          )}
                        >
                          {product.status}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-center font-sans">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-white border border-neutral-200 font-sans text-neutral-800"
                          >
                            <DropdownMenuItem
                              className="font-sans cursor-pointer flex items-center gap-2 text-xs"
                              asChild
                            >
                              <a
                                href={`/shop/${product.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Eye className="size-3.5 text-neutral-500" />
                                View at Store
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-neutral-100" />
                            <DropdownMenuItem
                              className="font-sans cursor-pointer flex items-center gap-2 text-xs"
                              asChild
                            >
                              <Link href={`/admin/products/${product.id}/edit`}>
                                <Pencil className="size-3.5" />
                                Edit Details
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-neutral-100" />
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(product)}
                              className="font-sans cursor-pointer flex items-center gap-2 text-xs text-red-600 hover:text-red-700 focus:bg-red-50 focus:text-red-700"
                            >
                              <Trash2 className="size-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
          totalCount={totalProducts}
          itemCount={products.length}
          label="products"
        />
        <div ref={sentinelRef} className="h-4 w-full pointer-events-none" />
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !isMutating && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-md font-bold text-neutral-900">
              Delete &ldquo;{deleteTarget?.name}&rdquo;?
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              This will permanently delete the product and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4 font-sans">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="font-sans text-xs bg-red-600 hover:bg-red-700 text-white h-8 rounded-md flex items-center justify-center gap-1.5"
              onClick={handleDelete}
              disabled={isMutating}
            >
              {isMutating && (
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
