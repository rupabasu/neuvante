function ReviewRowSkeleton() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3">
        <div className="space-y-1.5 max-w-[200px]">
          <div className="h-3.5 bg-neutral-200 rounded w-28" />
          <div className="h-2.5 bg-neutral-100 rounded w-20" />
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="space-y-1.5">
          <div className="h-3.5 bg-neutral-200 rounded w-24" />
          <div className="h-2.5 bg-neutral-100 rounded w-36" />
        </div>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex items-center gap-0.5">
          {Array.from({ length: 5 }).map((_, s) => (
            <div key={s} className="size-3.5 rounded-full bg-neutral-200" />
          ))}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="space-y-1 max-w-xs md:max-w-sm">
          <div className="h-3.5 bg-neutral-200 rounded w-full" />
          <div className="h-3 bg-neutral-100 rounded w-4/5" />
        </div>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <div className="h-5 w-16 bg-neutral-200 rounded-full mx-auto" />
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-1">
          <div className="size-7 bg-neutral-200 rounded-md" />
          <div className="size-7 bg-neutral-200 rounded-md" />
          <div className="size-7 bg-neutral-200 rounded-md" />
        </div>
      </td>
    </tr>
  );
}

export default function ReviewsLoading() {
  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-pulse">
        <div>
          <div className="h-6 w-48 bg-neutral-100 rounded" />
          <div className="h-4 w-80 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-28 bg-neutral-100 rounded" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-lg border border-neutral-200 shadow-xs animate-pulse">
        <div className="h-8 w-72 bg-neutral-100 rounded" />
        <div className="h-8 w-40 bg-neutral-100 rounded" />
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Product
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Reviewer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Rating
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Comment
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {Array.from({ length: 6 }).map((_, i) => (
                <ReviewRowSkeleton key={i} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
