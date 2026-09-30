import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const CUSTOMER_COLUMNS: SkeletonColumn[] = [
  { type: "avatar-text" },
  { type: "badge" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "actions", align: "right" },
];

export default function CustomersLoading() {
  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="h-6 w-28 bg-neutral-100 rounded animate-pulse" />
          <div className="h-4 w-56 bg-neutral-100 rounded mt-2 animate-pulse" />
        </div>
        <div className="h-8 w-28 bg-neutral-100 rounded animate-pulse" />
      </div>

      <div className="h-8 w-60 bg-neutral-100 rounded animate-pulse" />

      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <table className="w-full text-sm bg-white font-sans">
          <tbody>
            <TableBodySkeleton columns={CUSTOMER_COLUMNS} rowCount={8} />
          </tbody>
        </table>
      </div>
    </div>
  );
}
