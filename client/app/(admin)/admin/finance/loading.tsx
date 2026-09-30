export default function FinanceLoading() {
  return (
    <div className="flex-1 flex flex-col gap-6 font-sans animate-pulse">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="h-5 w-40 bg-neutral-100 rounded" />
          <div className="h-4 w-96 bg-neutral-100 rounded" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-24 bg-neutral-100 rounded-md" />
          <div className="h-8 w-28 bg-neutral-100 rounded-md" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-[4px] border border-neutral-200/80 bg-white shadow-xs"
          />
        ))}
      </div>

      {/* Tabs bar */}
      <div className="h-10 w-full sm:w-fit bg-neutral-100 rounded-lg" />

      {/* Tab content placeholder */}
      <div className="h-64 rounded-[4px] border border-neutral-200/80 bg-white shadow-xs" />
    </div>
  );
}
