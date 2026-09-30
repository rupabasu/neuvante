"use client";

import { cn } from "@/lib/utils";

export interface SkeletonColumn {
  /** Column type determines the skeleton layout in the cell */
  type: "text" | "avatar-text" | "image-text" | "badge" | "actions" | "button";
  /** Optional extra classes for td (e.g. alignment or widths) */
  className?: string;
  /** Alignment of content inside the skeleton cell */
  align?: "left" | "right" | "center";
}

interface TableBodySkeletonProps {
  columns: SkeletonColumn[];
  rowCount?: number;
}

/**
 * Reusable body skeleton that renders table <tr> elements.
 * Best used inside an existing <table> -> <tbody> element to avoid layout shift.
 */
export function TableBodySkeleton({ columns, rowCount = 5 }: TableBodySkeletonProps) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rIdx) => (
        <tr key={rIdx} className="animate-pulse">
          {columns.map((col, cIdx) => {
            const alignClass =
              col.align === "right"
                ? "text-right"
                : col.align === "center"
                ? "text-center"
                : "text-left";

            return (
              <td
                key={cIdx}
                className={cn("px-4 py-3 whitespace-nowrap", alignClass, col.className)}
              >
                {col.type === "avatar-text" && (
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-full bg-neutral-200 flex-shrink-0 animate-pulse" />
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="h-3.5 bg-neutral-200 rounded w-24" />
                      <div className="h-3 bg-neutral-100 rounded w-32" />
                    </div>
                  </div>
                )}

                {col.type === "image-text" && (
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded bg-neutral-200 flex-shrink-0 animate-pulse" />
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="h-3.5 bg-neutral-200 rounded w-28" />
                      <div className="h-3 bg-neutral-100 rounded w-20" />
                    </div>
                  </div>
                )}

                {col.type === "text" && (
                  <div
                    className={cn(
                      "h-4 bg-neutral-200 rounded w-20",
                      col.align === "right" && "ml-auto",
                      col.align === "center" && "mx-auto"
                    )}
                  />
                )}

                {col.type === "badge" && (
                  <div
                    className={cn(
                      "h-5 bg-neutral-200 rounded-full w-14 border border-neutral-200/55",
                      col.align === "right" && "ml-auto",
                      col.align === "center" && "mx-auto"
                    )}
                  />
                )}

                {col.type === "button" && (
                  <div
                    className={cn(
                      "size-7 bg-neutral-200 rounded-md",
                      col.align === "right" && "ml-auto",
                      col.align === "center" && "mx-auto"
                    )}
                  />
                )}

                {col.type === "actions" && (
                  <div
                    className={cn(
                      "flex items-center gap-1.5",
                      col.align === "right" && "justify-end",
                      col.align === "center" && "justify-center"
                    )}
                  >
                    <div className="size-7 bg-neutral-200 rounded-md" />
                    <div className="size-7 bg-neutral-200 rounded-md" />
                  </div>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

interface TableSkeletonProps extends TableBodySkeletonProps {
  headers?: string[];
  showParent?: boolean;
}

/**
 * Reusable full table skeleton including the header and outer wrapper.
 * Best used when the table is not rendered at all during load.
 */
export function TableSkeleton({ columns, rowCount = 5, headers }: TableSkeletonProps) {
  return (
    <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white animate-pulse">
      <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white font-sans text-neutral-850">
          {headers && (
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className={cn(
                      "px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase whitespace-nowrap",
                      i === headers.length - 1 && "text-right"
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-neutral-200 font-sans">
            <TableBodySkeleton columns={columns} rowCount={rowCount} />
          </tbody>
        </table>
      </div>
    </div>
  );
}
