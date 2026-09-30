import { TableSkeleton, type SkeletonColumn } from "@/components/loading/TableSkeleton";

const CATEGORY_COLUMNS: SkeletonColumn[] = [
  { type: "avatar-text" },
  { type: "badge" },
  { type: "badge", align: "right" },
  { type: "actions", align: "right" },
];

export default function CategoriesLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-6 w-28 bg-neutral-100 rounded" />
          <div className="h-4 w-64 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-28 bg-neutral-100 rounded" />
      </div>

      <div className="h-9 w-[400px] bg-neutral-100 border border-neutral-200 rounded-md" />

      <TableSkeleton
        columns={CATEGORY_COLUMNS}
        rowCount={4}
        headers={["Category", "Status", "Products", ""]}
      />
    </div>
  );
}
