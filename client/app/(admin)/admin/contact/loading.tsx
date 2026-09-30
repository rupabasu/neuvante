import {
  TableBodySkeleton,
  type SkeletonColumn,
} from "@/components/loading/TableSkeleton";

const CONTACT_COLUMNS: SkeletonColumn[] = [
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "text" },
  { type: "actions", align: "right" },
];

export default function ContactLoading() {
  return (
    <div className="space-y-6 font-sans animate-pulse">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="h-6 w-56 bg-neutral-100 rounded" />
          <div className="h-4 w-96 bg-neutral-100 rounded mt-2" />
        </div>
        <div className="h-8 w-24 bg-neutral-100 rounded-md" />
      </div>

      {/* Toolbar */}
      <div className="h-[68px] bg-white rounded-lg border border-neutral-200 shadow-xs" />

      {/* Table */}
      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Sender
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Message
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              <TableBodySkeleton columns={CONTACT_COLUMNS} rowCount={6} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
