function ProductCardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse font-sans">
      <div className="aspect-[4/5] rounded-sm bg-neutral-100 border border-neutral-200/50 w-full" />
      <div className="space-y-2.5">
        <div className="h-3 w-1/3 bg-neutral-200 rounded" />
        <div className="h-5 w-3/4 bg-neutral-200 rounded" />
        <div className="h-4 w-1/4 bg-neutral-200 rounded" />
        <div className="flex gap-1.5 pt-1">
          <div className="h-4.5 w-12 bg-neutral-200 rounded-sm" />
          <div className="h-4.5 w-12 bg-neutral-200 rounded-sm" />
          <div className="h-4.5 w-10 bg-neutral-200 rounded-sm" />
        </div>
      </div>
    </div>
  );
}

export default function ShopLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-cream py-16 md:py-20 border-b border-border/50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 text-center animate-pulse">
          <div className="h-3 w-24 bg-neutral-200 rounded mx-auto mb-3" />
          <div className="h-10 w-64 bg-neutral-200 rounded mx-auto mb-3" />
          <div className="h-4 w-80 bg-neutral-200 rounded mx-auto" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
        <div className="bg-card p-6 border border-border/40 rounded-sm min-h-[300px] flex flex-col justify-center">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
            {Array.from({ length: 8 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
