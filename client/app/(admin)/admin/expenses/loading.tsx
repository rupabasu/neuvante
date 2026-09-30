import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const EXPENSE_COLUMNS: SkeletonColumn[] = [
  { type: "text" }, // Date
  { type: "badge" }, // Category
  { type: "badge" }, // Cost Type
  { type: "text", className: "w-full" }, // Description / Notes
  { type: "text", align: "right" }, // Amount
  { type: "actions", align: "center" }, // Actions
];

export default function ExpensesLoading() {
  return (
    <div className="w-full space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5 animate-pulse">
        <div>
          <div className="h-6 w-28 bg-neutral-100 rounded" />
          <div className="h-3.5 w-96 max-w-full bg-neutral-100 rounded mt-2.5" />
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-24 bg-neutral-100 rounded-[4px]" />
          <div className="h-9 w-32 bg-neutral-100 rounded-[4px]" />
          <div className="h-9 w-52 bg-neutral-100 rounded-[4px]" />
        </div>
      </div>

      {/* KPI Cards: 3 fixed summary cards + category cards, all same size */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="border border-neutral-200 bg-white p-3 rounded-[4px] h-[64px] flex flex-col justify-between"
          >
            <div className="h-2.5 w-16 bg-neutral-100 rounded" />
            <div className="h-4 w-14 bg-neutral-150 rounded" />
            <div className="h-2.5 w-10 bg-neutral-100 rounded" />
          </div>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 animate-pulse">
        <div className="h-9 w-full max-w-sm bg-neutral-100 rounded-[4px]" />
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 w-44 bg-neutral-100 rounded-[4px]" />
          <div className="h-9 w-36 bg-neutral-100 rounded-[4px]" />
          <div className="h-9 w-36 bg-neutral-100 rounded-[4px]" />
        </div>
      </div>

      {/* Expenses Data Table */}
      <div className="border border-neutral-200 rounded-[4px] overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold text-neutral-600">
                <th className="py-3 px-4 w-32">Date</th>
                <th className="py-3 px-4 w-40">Category</th>
                <th className="py-3 px-4 w-28">Cost Type</th>
                <th className="py-3 px-4">Description / Notes</th>
                <th className="py-3 px-4 text-right w-36">Amount</th>
                <th className="py-3 px-4 text-center w-32">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-sans">
              <TableBodySkeleton columns={EXPENSE_COLUMNS} rowCount={8} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
