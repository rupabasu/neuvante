export default function ProfileLoading() {
  return (
    <div className="space-y-5 animate-pulse font-sans">
      <div className="rounded-sm bg-white p-5 sm:p-6 border border-neutral-200 space-y-5 shadow-none">
        <div className="h-5 w-40 bg-neutral-200 rounded-sm" />
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-neutral-200" />
          <div className="h-7 w-28 bg-neutral-200 rounded-full" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="h-3 w-16 bg-neutral-200 rounded-sm" />
              <div className="h-9 bg-neutral-200 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
