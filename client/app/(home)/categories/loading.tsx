export default function CategoriesLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
      <div className="text-center max-w-xl mx-auto">
        <div className="h-3 w-24 bg-neutral-200 rounded mx-auto" />
        <div className="h-10 w-64 bg-neutral-200 rounded mx-auto mt-3" />
        <div className="h-4 w-52 bg-neutral-200 rounded mx-auto mt-3" />
      </div>

      <div className="mt-16 space-y-16">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="space-y-6">
            <div className="flex items-center justify-between border-b border-secondary pb-4">
              <div className="h-8 w-40 bg-neutral-200 rounded" />
              <div className="h-4 w-28 bg-neutral-200 rounded" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  className="rounded-[1.5rem] aspect-[3/4] bg-neutral-100 border border-neutral-200/50"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
