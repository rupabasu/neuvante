export default function BrandsLoading() {
  return (
    <div className="w-full space-y-6 font-sans animate-pulse">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200/80 pb-5">
        <div>
          <div className="h-6 w-32 bg-neutral-100 rounded" />
          <div className="h-3.5 w-72 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 w-24 bg-neutral-100 rounded-[4px]" />
          <div className="h-10 w-28 bg-neutral-100 rounded-[4px]" />
        </div>
      </div>

      {/* Search bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="h-10 w-full max-w-sm bg-neutral-100 rounded-[4px]" />
        <div className="h-4 w-24 bg-neutral-100 rounded hidden sm:block" />
      </div>

      {/* Table */}
      <div className="border border-neutral-200 rounded-[4px] shadow-2xs overflow-hidden bg-white">
        <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-neutral-50 border-b border-neutral-200/80">
          <div className="col-span-2 sm:col-span-1 h-3 bg-neutral-200 rounded" />
          <div className="col-span-6 sm:col-span-5 h-3 bg-neutral-200 rounded" />
          <div className="col-span-2 sm:col-span-3 h-3 bg-neutral-200 rounded" />
          <div className="col-span-2 sm:col-span-3 h-3 bg-neutral-200 rounded" />
        </div>
        <div className="divide-y divide-neutral-100">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center"
            >
              <div className="col-span-2 sm:col-span-1">
                <div className="size-10 rounded-[4px] bg-neutral-100" />
              </div>
              <div className="col-span-6 sm:col-span-5 space-y-1.5">
                <div className="h-3.5 w-32 bg-neutral-100 rounded" />
                <div className="h-2.5 w-20 bg-neutral-100 rounded" />
              </div>
              <div className="col-span-2 sm:col-span-3">
                <div className="h-5 w-20 bg-neutral-100 rounded" />
              </div>
              <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-1">
                <div className="size-8 bg-neutral-100 rounded-[4px]" />
                <div className="size-8 bg-neutral-100 rounded-[4px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
