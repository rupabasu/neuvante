import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const ORDER_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "avatar-text" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "badge" },
  { type: "text", align: "right" },
  { type: "text", align: "right" },
  { type: "badge" },
  { type: "actions", align: "right" },
];

export default function OrdersLoading() {
  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-6 w-24 bg-neutral-100 rounded animate-pulse" />
          <div className="h-4 w-56 bg-neutral-100 rounded mt-2 animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 bg-neutral-100 rounded animate-pulse" />
          <div className="h-8 w-32 bg-neutral-100 rounded animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="h-[72px] rounded-lg border border-neutral-200 bg-white shadow-2xs animate-pulse"
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="h-8 w-60 bg-neutral-100 rounded animate-pulse" />
        <div className="h-8 w-36 bg-neutral-100 rounded animate-pulse" />
        <div className="h-8 w-48 bg-neutral-100 rounded animate-pulse" />
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <table className="w-full text-sm bg-white font-sans">
          <tbody>
            <TableBodySkeleton columns={ORDER_COLUMNS} rowCount={8} />
          </tbody>
        </table>
      </div>
    </div>
  );
}
