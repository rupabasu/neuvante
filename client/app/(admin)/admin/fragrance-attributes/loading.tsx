export default function FragranceAttributesLoading() {
  return (
    <div className="w-full space-y-6 font-sans animate-pulse">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="h-5 w-56 bg-neutral-100 rounded" />
          <div className="h-4 w-96 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-24 bg-neutral-100 rounded-md shrink-0" />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-neutral-200 pb-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-4 w-24 bg-neutral-100 rounded" />
        ))}
      </div>

      {/* Content Card */}
      <div className="p-6 border border-neutral-200 shadow-xs bg-white rounded-[4px] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
          <div>
            <div className="h-4 w-32 bg-neutral-100 rounded" />
            <div className="h-3 w-72 bg-neutral-100 rounded mt-2" />
          </div>
        </div>

        <div className="h-10 w-full bg-neutral-100 rounded-[4px]" />

        <div className="border border-neutral-200 rounded-[4px] divide-y divide-neutral-100 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between p-3.5">
              <div className="h-4 w-40 bg-neutral-100 rounded" />
              <div className="flex items-center gap-1">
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
