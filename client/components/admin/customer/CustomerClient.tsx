"use client";

import { useState, useCallback } from "react";
import { Search, Pencil, Trash2, Eye, ShieldCheck, ShieldAlert, RotateCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCustomersAction, type Customer } from "@/actions/customers";
import { toast } from "sonner";
import { TableBodySkeleton, type SkeletonColumn } from "@/components/loading/TableSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { InfiniteScrollStatus } from "@/components/ui/infinite-scroll-status";

const CUSTOMER_COLUMNS: SkeletonColumn[] = [
  { type: "avatar-text" },
  { type: "badge" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "actions", align: "right" },
];

interface CustomerClientProps {
  initialData?: Customer[] | null;
}

export function CustomerClient({ initialData = null }: CustomerClientProps) {
  const [customers, setCustomers] = useState<Customer[]>(initialData ?? []);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(15);
  const [loadingMore, setLoadingMore] = useState(false);

  // Load dynamic customer data from NestJS API via Server Action
  async function loadData(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await getCustomersAction();
      if (res.success && res.data) {
        setCustomers(res.data);
      } else {
        toast.error(res.error || "Failed to load customers");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred while fetching customers");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadData(true);
      toast.success("Customers refreshed");
    } catch {
      toast.error("Failed to refresh customers");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filter customers by search term (matches name or email)
  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const displayed = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + 15, filtered.length));
      setLoadingMore(false);
    }, 250);
  }, [loading, loadingMore, hasMore, filtered.length]);

  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    hasMore,
    isLoading: loading || loadingMore,
  });

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setVisibleCount(15);
  };

  // Helper to format dates cleanly (e.g., "May 2026")
  function formatJoinedDate(dateStr: string) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    } catch {
      return dateStr;
    }
  }

  // Helper to format last login
  function formatLastLogin(dateStr: string | null) {
    if (!dateStr) return "Never";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  // Helper to get initials for avatars
  function getInitials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  // Color generator for initials avatar to look beautiful and premium
  function getAvatarColor(id: string) {
    const colors = [
      "from-neutral-700 to-neutral-900 text-neutral-100",
      "from-zinc-700 to-zinc-900 text-zinc-100",
      "from-slate-700 to-slate-900 text-slate-100",
      "from-stone-700 to-neutral-900 text-neutral-100",
      "from-gray-700 to-gray-900 text-gray-100",
    ];
    // Hash based on string ID
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
            Customers
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Manage all registered customer accounts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh customers"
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

      <div className="flex items-center gap-3">
        <div className="relative w-60">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
          <Input
            placeholder="Search customers..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-8 h-8 text-sm bg-white font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0"
          />
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white font-sans text-neutral-850">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                    Customer
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                    Verification
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                    Joined
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                    Last Login
                  </th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 font-sans">
                {loading ? (
                  <TableBodySkeleton columns={CUSTOMER_COLUMNS} rowCount={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-neutral-400 font-sans text-sm"
                    >
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  displayed.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-neutral-50/40 transition-colors group"
                    >
                      {/* Name & Avatar */}
                      <td className="px-4 py-3 font-semibold text-neutral-900 font-sans">
                        <div className="flex items-center gap-3">
                          {user.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={user.image_url}
                              alt={user.name}
                              className="size-9 rounded-full object-cover border border-neutral-200 shadow-xs flex-shrink-0"
                            />
                          ) : (
                            <div
                              className={cn(
                                "size-9 rounded-full bg-gradient-to-br flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0",
                                getAvatarColor(user.id),
                              )}
                            >
                              {getInitials(user.name)}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-neutral-900 leading-snug truncate">
                              {user.name}
                            </span>
                            <span className="text-[11px] text-neutral-400 font-normal mt-0.5 truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status badge */}
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border",
                            user.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-250"
                              : "bg-red-50 text-red-700 border-red-250",
                          )}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Verification status */}
                      <td className="px-4 py-3 font-sans">
                        <div className="flex items-center gap-1.5 text-xs">
                          {user.is_verified ? (
                            <>
                              <ShieldCheck className="size-4 text-emerald-600" />
                              <span className="text-emerald-700 font-medium font-sans">Verified</span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="size-4 text-amber-500" />
                              <span className="text-amber-700 font-medium font-sans">Unverified</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Joined date */}
                      <td className="px-4 py-3 text-neutral-600 font-sans text-xs">
                        {formatJoinedDate(user.created_at)}
                      </td>

                      {/* Last login date */}
                      <td className="px-4 py-3 text-neutral-500 font-sans text-xs">
                        {formatLastLogin(user.last_login)}
                      </td>

                      {/* Action buttons */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            title="View details"
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            title="Edit customer"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-neutral-400 hover:text-red-600 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md shrink-0"
                            title="Delete customer"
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

        {/* Infinite scroll sentinel & status */}
        <div ref={sentinelRef} className="h-4" />
        <InfiniteScrollStatus
          loadingMore={loadingMore}
          hasMore={hasMore}
          totalCount={filtered.length}
          itemCount={displayed.length}
          label="customers"
        />
      </div>
    </div>
  );
}
