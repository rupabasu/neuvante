export default function ProductLoading() {
  return (
    <div className="min-h-screen bg-background animate-pulse font-sans">
      {/* Breadcrumbs skeleton */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-6">
        <div className="h-4 w-24 bg-neutral-200 rounded" />
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8 md:py-14">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 lg:gap-20">
          {/* Left Image Placeholder */}
          <div className="bg-neutral-100 aspect-square rounded-sm border border-neutral-200/50" />

          {/* Right Details Placeholder */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-3 w-20 bg-neutral-200 rounded" />
              <div className="h-10 w-3/4 bg-neutral-200 rounded" />
              <div className="h-4 w-32 bg-neutral-200 rounded" />
            </div>

            <div className="h-8 w-28 bg-neutral-200 rounded" />

            <div className="h-5 w-60 bg-neutral-200 rounded" />

            {/* Sizes skeleton */}
            <div className="space-y-3 pt-2">
              <div className="h-4 w-20 bg-neutral-200 rounded" />
              <div className="h-3 w-32 bg-neutral-200 rounded" />
              <div className="flex gap-2.5">
                <div className="h-12 w-28 bg-neutral-200 rounded-sm" />
                <div className="h-12 w-28 bg-neutral-200 rounded-sm" />
              </div>
            </div>

            {/* Quantity skeleton */}
            <div className="flex items-center gap-5 pt-2">
              <div className="h-4 w-16 bg-neutral-200 rounded" />
              <div className="h-10 w-32 bg-neutral-200 rounded" />
            </div>

            {/* Action buttons skeleton */}
            <div className="flex gap-3 pt-2">
              <div className="h-12 bg-neutral-200 rounded w-1/2" />
              <div className="h-12 bg-neutral-200 rounded w-1/2" />
            </div>

            <div className="h-4 w-20 bg-neutral-200 rounded" />

            {/* Authenticity Certificate banner skeleton */}
            <div className="h-16 bg-neutral-100 border-l-2 border-neutral-200 rounded-r w-full" />

            {/* Description skeleton */}
            <div className="space-y-3 pt-2">
              <div className="h-5 w-32 bg-neutral-200 rounded" />
              <div className="h-4 bg-neutral-200 rounded w-full" />
              <div className="h-4 bg-neutral-200 rounded w-5/6" />
              <div className="h-4 bg-neutral-200 rounded w-4/5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
