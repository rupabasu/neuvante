export default function EditExpenseLoading() {
  return (
    <div className="space-y-6 font-sans animate-pulse">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="size-8 bg-neutral-200 rounded-[4px]" />
          <div className="space-y-2">
            <div className="h-5 w-32 bg-neutral-200 rounded" />
            <div className="h-3 w-64 bg-neutral-200 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 bg-neutral-200 rounded-[4px]" />
          <div className="h-8 w-28 bg-neutral-200 rounded-[4px]" />
        </div>
      </div>

      <div className="border border-neutral-200 rounded-lg max-w-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-9 bg-neutral-200 rounded-[4px]" />
          <div className="h-9 bg-neutral-200 rounded-[4px]" />
        </div>
        <div className="h-9 bg-neutral-200 rounded-[4px]" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-9 bg-neutral-200 rounded-[4px]" />
          <div className="h-9 bg-neutral-200 rounded-[4px]" />
        </div>
        <div className="h-16 bg-neutral-200 rounded-[4px]" />
      </div>
    </div>
  );
}
