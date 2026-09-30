export function ProductFormSkeleton() {
    return (
      <div className="space-y-6 animate-pulse font-sans">
        {/* page header skeleton - sticky top bar */}
        <div className="sticky top-0 z-30 -mt-6 -mx-6 px-6 pt-6 pb-4 bg-gray-100/95 backdrop-blur-md border-b border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-md bg-neutral-200" />
              <div className="space-y-1.5">
                <div className="h-6 w-44 bg-neutral-200 rounded-md" />
                <div className="h-3.5 w-64 bg-neutral-100 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-20 bg-neutral-100 rounded-md border border-neutral-200" />
              <div className="h-8 w-28 bg-neutral-200 rounded-md" />
            </div>
          </div>
        </div>

        {/* two-column layout skeleton */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_500px]">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Basic Info Skeleton */}
            <div className="border border-neutral-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center" />
                <div className="space-y-1.5">
                  <div className="h-4 w-36 bg-neutral-200 rounded" />
                  <div className="h-3 w-52 bg-neutral-100 rounded" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                <div className="h-9 w-full bg-neutral-100 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-32 bg-neutral-200 rounded" />
                <div className="h-24 w-full bg-neutral-100 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-28 bg-neutral-200 rounded" />
                <div className="h-40 w-full bg-neutral-100 rounded-md" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-20 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
              </div>
            </div>

            {/* Pricing & Stock Card Skeleton */}
            <div className="border border-neutral-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 bg-neutral-200 rounded" />
                  <div className="h-3 w-48 bg-neutral-100 rounded" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
              </div>
            </div>

            {/* Liquid Stock & Lots Card Skeleton */}
            <div className="border border-neutral-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center" />
                <div className="space-y-1.5">
                  <div className="h-4 w-44 bg-neutral-200 rounded" />
                  <div className="h-3 w-56 bg-neutral-100 rounded" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="h-16 bg-neutral-50 border border-neutral-200/60 rounded-lg p-3 space-y-1.5">
                  <div className="h-3 w-16 bg-neutral-200 rounded" />
                  <div className="h-5 w-20 bg-neutral-200 rounded" />
                </div>
                <div className="h-16 bg-neutral-50 border border-neutral-200/60 rounded-lg p-3 space-y-1.5">
                  <div className="h-3 w-16 bg-neutral-200 rounded" />
                  <div className="h-5 w-20 bg-neutral-200 rounded" />
                </div>
                <div className="h-16 bg-neutral-50 border border-neutral-200/60 rounded-lg p-3 space-y-1.5">
                  <div className="h-3 w-16 bg-neutral-200 rounded" />
                  <div className="h-5 w-20 bg-neutral-200 rounded" />
                </div>
              </div>
              <div className="h-28 bg-neutral-50/50 rounded-lg border border-dashed border-neutral-200 p-4 space-y-2">
                <div className="h-3.5 w-32 bg-neutral-200 rounded" />
                <div className="h-3 w-full bg-neutral-100 rounded" />
                <div className="h-3 w-2/3 bg-neutral-100 rounded" />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">
            {/* Product Media Card Skeleton */}
            <div className="border border-neutral-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center" />
                <div className="space-y-1.5">
                  <div className="h-4 w-28 bg-neutral-200 rounded" />
                  <div className="h-3 w-40 bg-neutral-100 rounded" />
                </div>
              </div>
              <div className="h-40 w-full rounded-lg border-2 border-dashed border-neutral-200 bg-neutral-50/60 flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-full bg-neutral-200/80" />
                <div className="h-3.5 w-40 bg-neutral-200/70 rounded" />
                <div className="h-2.5 w-24 bg-neutral-100 rounded" />
              </div>
            </div>

            {/* Organization Card Skeleton */}
            <div className="border border-neutral-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 bg-neutral-200 rounded" />
                  <div className="h-3 w-48 bg-neutral-100 rounded" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-16 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-20 bg-neutral-200 rounded" />
                  <div className="h-9 w-full bg-neutral-100 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-28 bg-neutral-200 rounded" />
                  <div className="h-16 w-full bg-neutral-100 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
}
