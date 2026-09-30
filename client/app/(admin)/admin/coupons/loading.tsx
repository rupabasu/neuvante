import { TableSkeleton, type SkeletonColumn } from "@/components/loading/TableSkeleton";

const COUPON_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "badge" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "badge" },
  { type: "actions", align: "right" },
];

export default function CouponsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="h-6 w-24 bg-neutral-100 rounded" />
          <div className="h-4 w-72 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-28 bg-neutral-100 rounded" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="h-8 w-64 bg-neutral-100 rounded" />
        <div className="h-8 w-32 bg-neutral-100 rounded" />
      </div>

      <TableSkeleton
        columns={COUPON_COLUMNS}
        rowCount={4}
        headers={["Coupon Code", "Discount", "Requirements", "Validity", "Usage", "Status", ""]}
      />
    </div>
  );
}
