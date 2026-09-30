"use client";

import { useState } from "react";
import { Plus, Search, Loader2, RefreshCw, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { TableSkeleton, type SkeletonColumn } from "@/components/loading/TableSkeleton";
import { CouponTable } from "./CouponTable";
import { CouponModal } from "./CouponModal";
import {
  getCouponsAction,
  createCouponAction,
  updateCouponAction,
  deleteCouponAction,
  type Coupon,
} from "@/actions/coupons";
import { toast } from "sonner";

const COUPON_COLUMNS: SkeletonColumn[] = [
  { type: "text" }, // Coupon Code
  { type: "badge" }, // Discount
  { type: "text" }, // Requirements
  { type: "text" }, // Validity
  { type: "text" }, // Usage
  { type: "badge" }, // Status
  { type: "actions", align: "right" },
];

interface CouponsClientProps {
  initialCoupons?: Coupon[] | null;
}

export function CouponsClient({ initialCoupons = null }: CouponsClientProps) {
  const [allCoupons, setAllCoupons] = useState<Coupon[]>(initialCoupons ?? []);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    initialCoupons ? null : "Failed to load coupons",
  );

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  // Load all coupons from the database
  async function loadData(silent = false) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await getCouponsAction();
      if (res.success && res.data) {
        setAllCoupons(res.data);
      } else {
        setError(res.error || "Failed to load coupons");
      }
    } catch (err) {
      console.error("loadData coupons error:", err);
      setError("An unexpected error occurred while loading coupons");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadData(true);
      toast.success("Coupons refreshed");
    } catch {
      toast.error("Failed to refresh coupons");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filter coupons based on search string
  const filteredCoupons = allCoupons.filter((c) =>
    c.code.toLowerCase().includes(search.toLowerCase())
  );

  // Create or Update coupon handler
  async function handleSave(data: {
    code: string;
    discountType: "PERCENTAGE" | "FLAT";
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    startsAt: string;
    expiresAt: string;
    usageLimitTotal: number | null;
    isActive: boolean;
  }) {
    setIsMutating(true);
    const toastId = toast.loading(
      editing ? "Saving changes..." : "Creating coupon..."
    );
    try {
      let res;
      if (editing) {
        res = await updateCouponAction(editing.id, data);
      } else {
        res = await createCouponAction(data);
      }

      if (res.success) {
        toast.success(
          editing ? "Coupon updated successfully!" : "Coupon created successfully!",
          { id: toastId }
        );
        loadData();
        setModalOpen(false);
      } else {
        toast.error(`Failed: ${res.error || "Something went wrong"}`, {
          id: toastId,
        });
      }
    } catch (err) {
      console.error("Error saving coupon:", err);
      toast.error("An unexpected error occurred. Please try again.", {
        id: toastId,
      });
    } finally {
      setIsMutating(false);
    }
  }

  // Delete coupon handler
  async function handleDelete() {
    if (!deleteTarget) return;
    setIsMutating(true);
    const toastId = toast.loading("Deleting coupon...");
    try {
      const res = await deleteCouponAction(deleteTarget.id);
      if (res.success) {
        toast.success("Coupon deleted successfully!", { id: toastId });
        loadData();
        setDeleteTarget(null);
      } else {
        toast.error(`Failed: ${res.error || "Something went wrong"}`, {
          id: toastId,
        });
      }
    } catch (err) {
      console.error("Error deleting coupon:", err);
      toast.error("An unexpected error occurred. Please try again.", {
        id: toastId,
      });
    } finally {
      setIsMutating(false);
    }
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50/50 p-6 text-center max-w-md mx-auto mt-16 font-sans">
        <h3 className="font-semibold text-red-800 text-base">Failed to load coupons</h3>
        <p className="text-sm text-red-600 mt-1.5">{error}</p>
        <Button
          onClick={() => loadData()}
          className="mt-5 bg-neutral-900 hover:bg-neutral-800 text-white font-sans text-xs px-4 py-2 rounded-md font-semibold cursor-pointer shadow-xs gap-1.5 flex items-center justify-center mx-auto"
          size="sm"
        >
          <RefreshCw className="size-3" />
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
            Coupons
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Manage promotional, flat, and percentage discount coupons.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh coupons"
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

      {/* Filters and Add Button */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
          <Input
            placeholder="Search coupon code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-white font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0"
          />
        </div>
        <Button
          size="sm"
          className="gap-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium rounded-md shadow-xs h-8 px-3"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          disabled={loading || isMutating}
        >
          <Plus className="size-3.5 text-white" />
          Add Coupon
        </Button>
      </div>

      {/* Main List Table / Skeleton */}
      {loading ? (
        <TableSkeleton
          columns={COUPON_COLUMNS}
          rowCount={4}
          headers={["Coupon Code", "Discount", "Requirements", "Validity", "Usage", "Status", ""]}
        />
      ) : (
        <CouponTable
          rows={filteredCoupons}
          onEdit={(row) => {
            setEditing(row);
            setModalOpen(true);
          }}
          onDelete={(row) => setDeleteTarget(row)}
        />
      )}

      {/* Edit / Create Form Modal */}
      <CouponModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editing={editing}
      />

      {/* Delete Confirmation Alert */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !isMutating && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-md font-bold text-neutral-900">
              Delete &ldquo;{deleteTarget?.code}&rdquo;?
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              Are you sure you want to delete this coupon? This action is permanent and cannot be undone. Expired or invalid coupons will no longer be redeemable.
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
              className="font-sans text-xs bg-red-650 hover:bg-red-700 text-white h-8 rounded-md flex items-center justify-center gap-1.5 animate-pulse-once"
              onClick={handleDelete}
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="size-3 animate-spin text-white" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
