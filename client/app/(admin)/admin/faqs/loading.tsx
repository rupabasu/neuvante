import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const FAQ_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "text" },
  { type: "actions", align: "right" },
];

export default function FaqsLoading() {
  return (
    <div className="space-y-6 font-sans animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="h-6 w-20 bg-neutral-100 rounded" />
          <div className="h-4 w-80 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 bg-neutral-100 rounded-md" />
          <div className="h-8 w-24 bg-neutral-100 rounded-md" />
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white font-sans">
            <thead>
              <tr className="bg-neutral-50/50 border-b border-neutral-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Question
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Answer
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              <TableBodySkeleton columns={FAQ_COLUMNS} rowCount={5} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
