import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const DECANT_COLUMNS: SkeletonColumn[] = [
  { type: "image-text" },
  { type: "text" },
  { type: "badge" },
  { type: "badge", align: "center" },
  { type: "actions", align: "right" },
];

export default function SettingsLoading() {
  return (
    <div className="w-full space-y-6 font-sans animate-pulse">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="h-6 w-24 bg-neutral-100 rounded" />
          <div className="h-4 w-96 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-24 bg-neutral-100 rounded-md" />
      </div>

      {/* Sidebar + Content layout */}
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-start">
        <div className="bg-white border border-neutral-200 rounded-[4px] p-3 shadow-xs space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 bg-neutral-100 rounded-[4px]" />
          ))}
        </div>

        <div className="min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div className="h-4 w-48 bg-neutral-100 rounded" />
            <div className="h-9 w-36 bg-neutral-100 rounded-[4px]" />
          </div>

          <div className="border border-neutral-200 bg-white rounded-[4px] shadow-xs overflow-hidden">
            <div className="h-11 border-b border-neutral-200 bg-neutral-50" />
            <table className="w-full text-sm">
              <tbody>
                <TableBodySkeleton columns={DECANT_COLUMNS} rowCount={3} />
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
