import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const OWED_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "text", align: "center" },
  { type: "text", align: "right" },
];

const UNPAID_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "text" },
  { type: "text", align: "right" },
  { type: "text" },
  { type: "button", align: "right" },
];

export default function DuesLoading() {
  return (
    <div className="flex-1 flex flex-col gap-6 font-sans animate-pulse">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="h-5 w-24 bg-neutral-100 rounded" />
          <div className="h-4 w-80 bg-neutral-100 rounded" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-24 bg-neutral-100 rounded-md" />
          <div className="h-8 w-32 bg-neutral-100 rounded-md" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-[4px] border border-neutral-200/80 bg-white shadow-xs"
          />
        ))}
      </div>

      {/* Tables */}
      <div className="space-y-6">
        <div className="rounded-[4px] border border-neutral-200/80 bg-white shadow-xs overflow-hidden">
          <div className="h-11 border-b border-neutral-200/80 bg-neutral-50/50" />
          <table className="w-full text-sm">
            <tbody>
              <TableBodySkeleton columns={OWED_COLUMNS} rowCount={3} />
            </tbody>
          </table>
        </div>

        <div className="rounded-[4px] border border-neutral-200/80 bg-white shadow-xs overflow-hidden">
          <div className="h-14 border-b border-neutral-200/80 bg-neutral-50/50" />
          <table className="w-full text-sm">
            <tbody>
              <TableBodySkeleton columns={UNPAID_COLUMNS} rowCount={4} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
