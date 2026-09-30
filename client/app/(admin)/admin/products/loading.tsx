import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const PRODUCT_COLUMNS: SkeletonColumn[] = [
  { type: "image-text" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "text", align: "center" },
  { type: "badge", align: "center" },
  { type: "badge", align: "center" },
  { type: "badge", align: "center" },
  { type: "button", align: "right" },
];

export default function ProductsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
          Products
        </h1>
        <p className="text-sm font-sans text-neutral-500 mt-0.5">
          Manage your product inventory and pricing.
        </p>
      </div>

      <div className="space-y-4 font-sans animate-pulse">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-[70px] rounded-lg border border-neutral-200 bg-white shadow-xs"
            />
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="h-8 w-64 bg-neutral-100 rounded" />
          <div className="h-8 w-40 bg-neutral-100 rounded" />
        </div>

        <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
          <table className="w-full text-sm bg-white font-sans">
            <tbody>
              <TableBodySkeleton columns={PRODUCT_COLUMNS} rowCount={8} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
