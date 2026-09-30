function StatCardSkeleton() {
  return (
    <div className="border-[0.5px] border-neutral-200/40 shadow-xs bg-white rounded-[4px] py-4 px-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-3 w-20 bg-neutral-100 rounded" />
          <div className="h-7 w-16 mt-1.5 bg-neutral-100 rounded animate-pulse" />
        </div>
        <div className="size-9 rounded-lg bg-neutral-100" />
      </div>
    </div>
  );
}

function TableCardSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="border-[0.5px] border-neutral-200/40 shadow-xs bg-white rounded-[4px] overflow-hidden">
      <div className="h-10 bg-neutral-50/50 border-b-[0.5px] border-neutral-200/40" />
      <div className="divide-y-[0.5px] divide-neutral-200/40">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-4 py-3">
            <div className="h-4 bg-neutral-100 rounded animate-pulse w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboardLoading() {
  return (
    <div className="space-y-6 font-sans animate-pulse">
      <div>
        <div className="h-6 w-32 bg-neutral-100 rounded" />
        <div className="h-4 w-64 bg-neutral-100 rounded mt-2" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <TableCardSkeleton rows={5} />
        <TableCardSkeleton rows={5} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <TableCardSkeleton rows={3} />
        <TableCardSkeleton rows={4} />
      </div>
    </div>
  );
}
