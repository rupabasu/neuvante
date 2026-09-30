import { Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState, Fragment } from "react";
 
export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  status: "ACTIVE" | "POPULAR" | "DRAFT";
  parent?: string; // only for sub-categories
  parentId?: string | null;
  productCount: number;
};
 
interface CategoryTableProps {
  rows: CategoryRow[];
  subCategories?: CategoryRow[];
  showParent?: boolean;
  onEdit: (row: CategoryRow) => void;
  onDelete: (row: CategoryRow) => void;
}
 
export function CategoryTable({
  rows,
  subCategories,
  showParent,
  onEdit,
  onDelete,
}: CategoryTableProps) {
  const [expandedParentIds, setExpandedParentIds] = useState<Record<string, boolean>>({});
 
  const toggleExpand = (parentId: string) => {
    setExpandedParentIds((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };
 
  // Grayscale gradients to use for category placeholders
  const gradients = [
    "from-neutral-800 to-neutral-950",
    "from-zinc-700 to-zinc-900",
    "from-slate-700 to-slate-900",
    "from-neutral-700 to-neutral-850",
    "from-gray-800 to-black",
  ];
 
  const getGradient = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % gradients.length;
    return gradients[index];
  };
 
  return (
    <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
      <table className="w-full text-sm font-sans text-neutral-800">
        <thead>
          <tr className="border-b border-neutral-200 bg-neutral-50/50">
            <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
              Category
            </th>
            {showParent ? (
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Parent
              </th>
            ) : (
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Sub-categories
              </th>
            )}
            <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
              Status
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
              Products
            </th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 font-sans">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-4 py-10 text-center text-neutral-400 font-sans"
              >
                Nothing here yet.
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const childSubCategories = subCategories
                ? subCategories.filter((sub) => sub.parentId === row.id)
                : [];
              return (
                <Fragment key={row.id}>
                  <tr className="hover:bg-neutral-50/40 transition-colors group">
                    {/* Image + Name + Slug block */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex items-center gap-3">
                        {row.imageUrl ? (
                          <img
                            src={row.imageUrl}
                            alt={row.name}
                            className="size-10 rounded-full object-cover border border-neutral-200 shadow-xs flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              const sibling = e.currentTarget.nextElementSibling as HTMLElement;
                              if (sibling) sibling.style.display = "flex";
                            }}
                          />
                        ) : null}
                        
                        {/* Fallback visual avatar placeholder */}
                        <div
                          className={cn(
                            "size-10 rounded-full flex items-center justify-center text-white font-bold text-sm uppercase shadow-xs bg-gradient-to-br flex-shrink-0",
                            getGradient(row.id)
                          )}
                          style={{ display: row.imageUrl ? "none" : "flex" }}
                        >
                          {row.name.charAt(0)}
                        </div>
 
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-neutral-900 leading-snug truncate">
                            {row.name}
                          </span>
                          <span className="text-[11px] text-neutral-400 font-mono mt-0.5 select-all truncate leading-none">
                            {row.slug}
                          </span>
                        </div>
                      </div>
                    </td>
 
                    {showParent ? (
                      <td className="px-4 py-3 text-neutral-500 font-sans font-medium">
                        {row.parent ?? "—"}
                      </td>
                    ) : (
                      <td className="px-4 py-3 font-sans">
                        {childSubCategories.length > 0 ? (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              toggleExpand(row.id);
                            }}
                            className="text-left text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 flex items-center gap-1 cursor-pointer select-none bg-neutral-100 hover:bg-neutral-200/60 px-2.5 py-1 rounded-md w-fit transition-colors"
                          >
                            {expandedParentIds[row.id] ? (
                              <>
                                <span>Hide ({childSubCategories.length})</span>
                                <ChevronUp className="size-3" />
                              </>
                            ) : (
                              <>
                                <span>View ({childSubCategories.length})</span>
                                <ChevronDown className="size-3" />
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-neutral-400 font-medium">—</span>
                        )}
                      </td>
                    )}
 
                    {/* Status Column */}
                    <td className="px-4 py-3">
                      <Badge
                        className={cn(
                          "font-sans font-semibold px-2.5 py-0.5 text-[11px] rounded-full border shadow-none transition-all duration-300 hover:scale-105 hover:shadow-xs",
                          row.status === "ACTIVE" &&
                            "bg-emerald-50 text-emerald-700 border-emerald-250 hover:bg-emerald-100/50",
                          row.status === "POPULAR" &&
                            "bg-amber-50/70 text-amber-800 border-amber-250 hover:bg-amber-100/50",
                          row.status === "DRAFT" &&
                            "bg-neutral-100 text-neutral-600 border-neutral-250 hover:bg-neutral-200/50"
                        )}
                      >
                        {row.status}
                      </Badge>
                    </td>
 
                    {/* Products Count Column */}
                    <td className="px-4 py-3 text-right">
                      <Badge className="font-sans bg-neutral-100 text-neutral-800 border-none shadow-none hover:bg-neutral-150 font-semibold px-2 py-0.5 rounded">
                        {row.productCount}
                      </Badge>
                    </td>
 
                    {/* Actions Column */}
                    <td className="px-4 py-3 text-right">
                      <div className={cn("flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity")}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onEdit(row)}
                          className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md"
                          title="Edit"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-neutral-400 hover:text-red-650 cursor-pointer h-7 w-7 p-0 hover:bg-red-50 hover:text-red-600 rounded-md"
                          onClick={() => onDelete(row)}
                          title="Delete"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  
                  {/* Nested Sub-categories Table */}
                  {expandedParentIds[row.id] && childSubCategories.length > 0 && (
                    <tr className="bg-neutral-50/25">
                      <td
                        colSpan={5}
                        className="px-6 py-4 border-b border-neutral-200"
                      >
                        <div className="rounded-xl border border-neutral-200 overflow-hidden bg-white shadow-xs">
                          <table className="w-full text-xs font-sans text-neutral-800">
                            <thead>
                              <tr className="bg-neutral-50/70 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider text-[10px]">
                                <th className="px-4 py-2 text-left font-semibold">Sub-category</th>
                                <th className="px-4 py-2 text-left font-semibold">Status</th>
                                <th className="px-4 py-2 text-right font-semibold">Products</th>
                                <th className="px-4 py-2" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200">
                              {childSubCategories.map((sub) => (
                                <tr key={sub.id} className="hover:bg-neutral-50/40 transition-colors">
                                  <td className="px-4 py-2.5">
                                    <div className="flex items-center gap-3">
                                      {sub.imageUrl ? (
                                        <img
                                          src={sub.imageUrl}
                                          alt={sub.name}
                                          className="size-8 rounded-full object-cover border border-neutral-200 shadow-xs flex-shrink-0"
                                          onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                            const sibling = e.currentTarget.nextElementSibling as HTMLElement;
                                            if (sibling) sibling.style.display = "flex";
                                          }}
                                        />
                                      ) : null}
                                      <div
                                        className={cn(
                                          "size-8 rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs bg-gradient-to-br flex-shrink-0",
                                          getGradient(sub.id)
                                        )}
                                        style={{ display: sub.imageUrl ? "none" : "flex" }}
                                      >
                                        {sub.name.charAt(0)}
                                      </div>
                                      <div className="flex flex-col min-w-0">
                                        <span className="font-semibold text-neutral-900 truncate">
                                          {sub.name}
                                        </span>
                                        <span className="text-[10px] text-neutral-400 font-mono select-all truncate mt-0.5">
                                          {sub.slug}
                                        </span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <Badge
                                      className={cn(
                                        "font-sans font-semibold px-2 py-0.5 text-[10px] rounded-full border shadow-none",
                                        sub.status === "ACTIVE" && "bg-emerald-50 text-emerald-700 border-emerald-250",
                                        sub.status === "POPULAR" && "bg-amber-50/70 text-amber-800 border-amber-250",
                                        sub.status === "DRAFT" && "bg-neutral-100 text-neutral-600 border-neutral-250"
                                      )}
                                    >
                                      {sub.status}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <Badge className="font-sans bg-neutral-100 text-neutral-800 border-none shadow-none font-semibold px-2 py-0.5 rounded">
                                      {sub.productCount}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <div className="flex items-center justify-end gap-1">
                                      <Button
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() => onEdit(sub)}
                                        className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-6 w-6 p-0 hover:bg-neutral-100 rounded-md"
                                        title="Edit"
                                      >
                                        <Pencil className="size-3" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon-xs"
                                        className="text-neutral-400 hover:text-red-650 cursor-pointer h-6 w-6 p-0 hover:bg-red-50 hover:text-red-600 rounded-md"
                                        onClick={() => onDelete(sub)}
                                        title="Delete"
                                      >
                                        <Trash2 className="size-3" />
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

