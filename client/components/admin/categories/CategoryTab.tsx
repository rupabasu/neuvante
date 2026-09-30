"use client";

import { useState } from "react";
import { Plus, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { CategoryTable, type CategoryRow } from "./CategoryTable";
import { CategoryModal } from "./CategoryModal";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/actions/categories";
import { toast } from "sonner";

interface CategoryTabProps {
  rows: CategoryRow[];
  subCategories?: CategoryRow[];
  showParent?: boolean;
  parentOptions?: { id: string; name: string }[];
  searchPlaceholder: string;
  addLabel: string;
  onRefresh: () => void;
}
 
export function CategoryTab({
  rows,
  subCategories,
  showParent,
  parentOptions,
  searchPlaceholder,
  addLabel,
  onRefresh,
}: CategoryTabProps) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const filtered = rows.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleSave(data: {
    name: string;
    slug: string;
    imageUrl?: string;
    status: "ACTIVE" | "POPULAR" | "DRAFT";
    parentId?: string;
  }) {
    setIsMutating(true);
    const toastId = toast.loading(
      editing ? "Saving changes..." : "Creating category...",
    );
    try {
      let res;
      if (editing) {
        res = await updateCategoryAction(editing.id, {
          name: data.name,
          slug: data.slug,
          imageUrl: data.imageUrl ?? null,
          parentId: data.parentId ?? null,
          status: data.status,
        });
      } else {
        res = await createCategoryAction(data);
      }

      if (res.success) {
        toast.success(
          editing ? "Category updated successfully!" : "Category created successfully!",
          { id: toastId },
        );
        onRefresh();
        setModalOpen(false);
      } else {
        toast.error(`Failed: ${res.error || "Something went wrong"}`, {
          id: toastId,
        });
      }
    } catch (err) {
      console.error("Error saving category:", err);
      toast.error("An unexpected error occurred. Please try again.", {
        id: toastId,
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsMutating(true);
    const toastId = toast.loading("Deleting category...");
    try {
      const res = await deleteCategoryAction(deleteTarget.id);
      if (res.success) {
        toast.success("Category deleted successfully!", { id: toastId });
        onRefresh();
        setDeleteTarget(null);
      } else {
        toast.error(`Failed: ${res.error || "Something went wrong"}`, {
          id: toastId,
        });
      }
    } catch (err) {
      console.error("Error deleting category:", err);
      toast.error("An unexpected error occurred. Please try again.", {
        id: toastId,
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="relative w-60">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-white font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0"
          />
        </div>
        <Button
          size="sm"
          className="gap-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium rounded-md shadow-xs h-8 px-3"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          disabled={isMutating}
        >
          <Plus className="size-3.5 text-white" />
          {addLabel}
        </Button>
      </div>

      <CategoryTable
        rows={filtered}
        subCategories={subCategories}
        showParent={showParent}
        onEdit={(row) => {
          setEditing(row);
          setModalOpen(true);
        }}
        onDelete={(row) => setDeleteTarget(row)}
      />

      <CategoryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editing={editing}
        parentOptions={parentOptions}
        isSubCategory={editing ? !!editing.parentId : !!showParent}
      />

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !isMutating && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-md font-bold text-neutral-900">
              Delete &ldquo;{deleteTarget?.name}&rdquo;?
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              This cannot be undone. Linked products will become uncategorized.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2.5 sm:gap-2.5 mt-4 font-sans">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="font-sans text-xs bg-red-600 hover:bg-red-700 text-white h-8 rounded-md flex items-center justify-center gap-1.5"
              onClick={handleDelete}
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="size-3 animate-spin text-white" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
