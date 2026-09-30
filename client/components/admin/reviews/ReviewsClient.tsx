"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Search, Pencil, Trash2, Check, X, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { ReviewModal } from "./ReviewModal";
import {
  getAdminReviewsAction,
  updateAdminReviewAction,
  deleteAdminReviewAction,
  type AdminReview,
  type AdminReviewsResponse,
} from "@/actions/reviews";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className={cn(
            "text-sm font-semibold",
            s <= rating ? "text-amber-400" : "text-neutral-200"
          )}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function ReviewsTableSkeleton({ rowCount = 6 }: { rowCount?: number }) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, idx) => (
        <tr key={idx} className="animate-pulse">
          {/* Product */}
          <td className="px-4 py-3">
            <div className="space-y-1.5 max-w-[200px]">
              <div className="h-3.5 bg-neutral-200 rounded w-28" />
              <div className="h-2.5 bg-neutral-100 rounded w-20" />
            </div>
          </td>

          {/* Reviewer */}
          <td className="px-4 py-3">
            <div className="space-y-1.5">
              <div className="h-3.5 bg-neutral-200 rounded w-24" />
              <div className="h-2.5 bg-neutral-100 rounded w-36" />
            </div>
          </td>

          {/* Rating */}
          <td className="px-4 py-3 whitespace-nowrap">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, s) => (
                <div key={s} className="size-3.5 rounded-full bg-neutral-200" />
              ))}
            </div>
          </td>

          {/* Comment */}
          <td className="px-4 py-3">
            <div className="space-y-1 max-w-xs md:max-w-sm">
              <div className="h-3.5 bg-neutral-200 rounded w-full" />
              <div className="h-3 bg-neutral-100 rounded w-4/5" />
            </div>
          </td>

          {/* Status */}
          <td className="px-4 py-3 text-center whitespace-nowrap">
            <div className="h-5 w-16 bg-neutral-200 rounded-full mx-auto" />
          </td>

          {/* Actions */}
          <td className="px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-1">
              <div className="size-7 bg-neutral-200 rounded-md" />
              <div className="size-7 bg-neutral-200 rounded-md" />
              <div className="size-7 bg-neutral-200 rounded-md" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}

interface ReviewsClientProps {
  initialData?: AdminReviewsResponse | null;
}

export function ReviewsClient({ initialData = null }: ReviewsClientProps) {
  const [reviews, setReviews] = useState<AdminReview[]>(initialData?.reviews ?? []);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(initialData?.meta.total ?? 0);
  const [page, setPage] = useState(initialData?.meta.page ?? 1);
  const [totalPages, setTotalPages] = useState(initialData?.meta.totalPages ?? 1);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminReview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const hasMore = page < totalPages;

  // Fetch reviews from API
  async function loadReviews(targetPage: number, isAppend: boolean = false, isSilent: boolean = false) {
    if (isAppend) {
      setLoadingMore(true);
    } else if (!isSilent) {
      setLoading(true);
    }
    const filterStatus = statusFilter === "ALL" ? undefined : statusFilter;
    try {
      const res = await getAdminReviewsAction({
        page: targetPage,
        limit: 15,
        search: debouncedSearch || undefined,
        status: filterStatus,
      });

      if (res.success && res.data) {
        if (isAppend) {
          setReviews((prev) => {
            const existingIds = new Set(prev.map((r) => r.id));
            const newItems = res.data.reviews.filter((r) => !existingIds.has(r.id));
            return [...prev, ...newItems];
          });
        } else {
          setReviews(res.data.reviews);
        }
        setPage(targetPage);
        setTotal(res.data.meta.total);
        setTotalPages(res.data.meta.totalPages);
      } else {
        toast.error(res.error || "Failed to load reviews");
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to load reviews");
    } finally {
      if (!isSilent) setLoading(false);
      setLoadingMore(false);
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadReviews(1, false, true);
      toast.success("Reviews refreshed");
    } catch {
      toast.error("Failed to refresh reviews");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load reviews on filter/debounced search change (skip the initial mount,
  // since first-page data already arrived via the initialData prop)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialData) {
        toast.error("Failed to load reviews");
      }
      return;
    }
    loadReviews(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading && !loadingMore) {
      loadReviews(page + 1, true);
    }
  }, [hasMore, loading, loadingMore, page, debouncedSearch, statusFilter]);

  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    hasMore,
    isLoading: loading || loadingMore,
  });

  // Handle Edit/Save review details
  async function handleSave(data: {
    reviewerName: string;
    reviewerEmail?: string;
    rating: number;
    comment?: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
  }) {
    if (!editing) return;

    setActionLoading(editing.id);
    const res = await updateAdminReviewAction(editing.id, data);

    if (res.success && res.data) {
      toast.success("Review updated successfully!");
      setReviews((prev) =>
        prev.map((r) => (r.id === editing.id ? { ...r, ...data } : r)),
      );
    } else {
      toast.error(res.error || "Failed to update review");
    }
    setActionLoading(null);
  }

  // Quick action: Change status (e.g. Quick Approve)
  async function handleStatusChange(reviewId: string, newStatus: "APPROVED" | "REJECTED" | "PENDING") {
    setActionLoading(reviewId);
    const res = await updateAdminReviewAction(reviewId, { status: newStatus });

    if (res.success) {
      toast.success(`Review set to ${newStatus.toLowerCase()}!`);
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status: newStatus } : r)),
      );
    } else {
      toast.error(res.error || "Failed to change review status");
    }
    setActionLoading(null);
  }

  // Handle delete confirmation
  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    setActionLoading(deleteTarget.id);
    const res = await deleteAdminReviewAction(deleteTarget.id);

    if (res.success) {
      toast.success("Review deleted successfully");
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setDeleteTarget(null);
    } else {
      toast.error(res.error || "Failed to delete review");
    }
    setActionLoading(null);
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
            Reviews Management
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Moderate, update, or remove customer reviews across all products.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh reviews"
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
      </div>

      {/* toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-lg border border-neutral-200 shadow-xs">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
            <Input
              placeholder="Search reviewer or comment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm bg-white border-neutral-200 font-sans text-neutral-800 focus-visible:border-neutral-900 focus-visible:ring-0"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 font-sans whitespace-nowrap">Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="h-8 rounded-md border border-neutral-200 bg-white px-2.5 text-xs outline-none focus-visible:border-neutral-900 font-sans text-neutral-800"
            >
              <option value="ALL">All Reviews</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* table */}
      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Product
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Reviewer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Rating
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Comment
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading ? (
                <ReviewsTableSkeleton rowCount={6} />
              ) : reviews.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-16 text-center text-neutral-400 font-sans text-sm"
                  >
                    No customer reviews found matching these filters.
                  </td>
                </tr>
              ) : (
                reviews.map((review) => (
                  <tr
                    key={review.id}
                    className="hover:bg-neutral-50/40 transition-colors group"
                  >
                    {/* Product Name */}
                    <td className="px-4 py-3">
                      <div className="max-w-[200px] truncate">
                        <span className="font-semibold text-neutral-900 text-sm font-sans">
                          {review.product?.name || "Unknown Product"}
                        </span>
                        <span className="block text-[10px] text-neutral-400 font-mono mt-0.5 truncate">
                          ID: {review.productId}
                        </span>
                      </div>
                    </td>

                    {/* Reviewer Details */}
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-medium text-neutral-900 block text-sm font-sans">{review.reviewerName}</span>
                        {review.reviewerEmail && (
                          <span className="text-xs text-neutral-400 block font-mono">{review.reviewerEmail}</span>
                        )}
                      </div>
                    </td>

                    {/* Star Rating */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StarDisplay rating={review.rating} />
                    </td>

                    {/* Truncated Comment */}
                    <td className="px-4 py-3 text-neutral-500 max-w-xs md:max-w-sm truncate text-sm font-sans">
                      {review.comment || <span className="italic text-neutral-300">No comment provided.</span>}
                    </td>

                    {/* Approval Status Badge */}
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {review.status === "APPROVED" && (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200/50 hover:bg-emerald-50 font-sans text-[10px] px-2.5 py-0.5 font-bold uppercase tracking-wider rounded-full">
                          Approved
                        </Badge>
                      )}
                      {review.status === "PENDING" && (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200/50 hover:bg-amber-50 font-sans text-[10px] px-2.5 py-0.5 font-bold uppercase tracking-wider rounded-full">
                          Pending
                        </Badge>
                      )}
                      {review.status === "REJECTED" && (
                        <Badge className="bg-red-50 text-red-700 border-red-200/50 hover:bg-red-50 font-sans text-[10px] px-2.5 py-0.5 font-bold uppercase tracking-wider rounded-full">
                          Rejected
                        </Badge>
                      )}
                    </td>

                    {/* Action Panel */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Quick Approve */}
                        {review.status !== "APPROVED" && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={actionLoading === review.id}
                            onClick={() => handleStatusChange(review.id, "APPROVED")}
                            className="text-neutral-400 hover:text-emerald-600 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            title="Quick Approve"
                          >
                            <Check className="size-3.5" />
                          </Button>
                        )}

                        {/* Quick Reject */}
                        {review.status === "PENDING" && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={actionLoading === review.id}
                            onClick={() => handleStatusChange(review.id, "REJECTED")}
                            className="text-neutral-400 hover:text-red-600 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            title="Quick Reject"
                          >
                            <X className="size-3.5" />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={actionLoading === review.id}
                          onClick={() => {
                            setEditing(review);
                            setModalOpen(true);
                          }}
                          className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                          title="Edit Details"
                        >
                          <Pencil className="size-3.5" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={actionLoading === review.id}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                          onClick={() => setDeleteTarget(review)}
                          title="Delete Review"
                        >
                          <Trash2 className="size-3.5" />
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
          totalCount={total}
          itemCount={reviews.length}
          label="reviews"
        />
        <div ref={sentinelRef} className="h-4 w-full pointer-events-none" />

      </div>

      <ReviewModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
        editing={editing}
      />

      {/* Delete confirm dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200">
          <DialogHeader>
            <DialogTitle className="font-sans text-neutral-900">{`Delete review by "${deleteTarget?.reviewerName}"?`}</DialogTitle>
            <DialogDescription className="font-sans text-sm text-neutral-500">
              This will permanently remove the review from the product page. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} className="cursor-pointer font-sans">
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={actionLoading === deleteTarget?.id}
              onClick={handleDeleteConfirm}
              className="cursor-pointer font-sans"
            >
              {actionLoading === deleteTarget?.id ? "Deleting..." : "Permanently Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
