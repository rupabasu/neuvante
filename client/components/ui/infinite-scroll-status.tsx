"use client";

import { Loader2 } from "lucide-react";

interface InfiniteScrollStatusProps {
  loadingMore: boolean;
  hasMore: boolean;
  totalCount: number;
  itemCount: number;
  label?: string;
}

export function InfiniteScrollStatus({
  loadingMore,
  hasMore,
  totalCount,
  itemCount,
  label = "items",
}: InfiniteScrollStatusProps) {
  if (itemCount === 0) return null;

  return (
    <div className="border-t border-neutral-200/80 bg-white font-sans">
      {loadingMore && (
        <div className="py-3 px-4 flex items-center justify-center gap-2 bg-neutral-50/80 text-xs font-semibold text-neutral-700 animate-in fade-in duration-200">
          <Loader2 className="size-4 animate-spin text-neutral-900" />
          <span>Loading more {label}...</span>
        </div>
      )}
      {!hasMore && totalCount > 0 && !loadingMore && (
        <div className="py-2.5 px-4 text-center text-[11px] font-medium text-neutral-400 bg-neutral-50/30">
          All {totalCount} {label} loaded
        </div>
      )}
    </div>
  );
}
