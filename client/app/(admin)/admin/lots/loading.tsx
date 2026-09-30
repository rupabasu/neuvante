import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const LOT_COLUMNS: SkeletonColumn[] = [
  { type: "image-text" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "badge" },
  { type: "button", align: "right" },
];

export default function LotsLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="h-7 w-56 bg-neutral-100 rounded" />
          <div className="h-4 w-80 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-24 bg-neutral-100 rounded-[6px]" />
          <div className="h-9 w-36 bg-neutral-100 rounded-[6px]" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[90px] bg-white border border-neutral-200/80 rounded-[8px] shadow-sm"
          />
        ))}
      </div>

      <div className="h-[62px] bg-white border border-neutral-200/80 rounded-[8px] shadow-sm" />

      <div className="bg-white border border-neutral-200/80 rounded-[8px] shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <tbody>
            <TableBodySkeleton columns={LOT_COLUMNS} rowCount={8} />
          </tbody>
        </table>
      </div>
    </div>
  );
}
