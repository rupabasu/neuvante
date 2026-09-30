"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FaqModal, type FaqItem } from "./FaqModal";
import {
  getAdminFaqsAction,
  createFaqAction,
  updateFaqAction,
  deleteFaqAction,
} from "@/actions/faqs";
import { toast } from "sonner";

function FaqsTableSkeleton({ rowCount = 5 }: { rowCount?: number }) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, idx) => (
        <tr key={idx} className="animate-pulse">
          {/* Question */}
          <td className="px-4 py-3.5 w-80 max-w-xs">
            <div className="space-y-1.5">
              <div className="h-4 bg-neutral-200 rounded w-52" />
              <div className="h-3 bg-neutral-100 rounded w-32" />
            </div>
          </td>

          {/* Answer */}
          <td className="px-4 py-3.5 max-w-md">
            <div className="space-y-1.5">
              <div className="h-3.5 bg-neutral-200 rounded w-full" />
              <div className="h-3 bg-neutral-100 rounded w-4/5" />
            </div>
          </td>

          {/* Actions */}
          <td className="px-4 py-3.5 text-right">
            <div className="flex items-center justify-end gap-1">
              <div className="size-8 bg-neutral-200 rounded-md" />
              <div className="size-8 bg-neutral-200 rounded-md" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}

interface Props {
  initialFaqs?: FaqItem[];
}

export function FaqsClient({ initialFaqs = [] }: Props) {
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);
  const [mutating, setMutating] = useState(false);

  async function loadFaqs(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await getAdminFaqsAction();
      if (res.success && res.data) {
        // Map database question/answer to UI title/description
        const mapped = res.data.map((f) => ({
          id: f.id,
          title: f.question,
          description: f.answer,
        }));
        setFaqs(mapped);
      } else {
        toast.error(res.error || "Failed to load FAQs");
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadFaqs(true);
      toast.success("FAQs refreshed");
    } catch {
      toast.error("Failed to refresh FAQs");
    } finally {
      setIsRefreshing(false);
    }
  };

  async function handleSave(data: Omit<FaqItem, "id">) {
    setMutating(true);
    const toastId = toast.loading(editing ? "Saving changes..." : "Adding FAQ...");
    try {
      if (editing) {
        const res = await updateFaqAction(editing.id, {
          question: data.title,
          answer: data.description,
        });
        if (res.success) {
          toast.success("FAQ updated successfully!", { id: toastId });
          setModalOpen(false);
          loadFaqs();
        } else {
          toast.error(res.error || "Failed to update FAQ", { id: toastId });
        }
      } else {
        const res = await createFaqAction({
          question: data.title,
          answer: data.description,
          displayOrder: faqs.length + 1,
          isActive: true,
        });
        if (res.success) {
          toast.success("FAQ added successfully!", { id: toastId });
          setModalOpen(false);
          loadFaqs();
        } else {
          toast.error(res.error || "Failed to add FAQ", { id: toastId });
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setMutating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setMutating(true);
    const toastId = toast.loading("Deleting FAQ...");
    try {
      const res = await deleteFaqAction(deleteTarget.id);
      if (res.success) {
        toast.success("FAQ deleted successfully!", { id: toastId });
        setDeleteTarget(null);
        loadFaqs();
      } else {
        toast.error(res.error || "Failed to delete FAQ", { id: toastId });
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className="space-y-6 font-sans text-neutral-800">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">FAQs</h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Manage frequently asked questions shown on the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh FAQs"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-600 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            className="gap-1.5 cursor-pointer bg-black text-white hover:bg-neutral-900 font-sans h-8 px-3"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            disabled={loading || mutating}
          >
            <Plus className="size-3.5" />
            Add FAQ
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 overflow-hidden bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white font-sans">
            <thead>
              <tr className="bg-neutral-50/50 border-b border-neutral-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider whitespace-nowrap">
                  Question
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider whitespace-nowrap">
                  Answer
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading ? (
                <FaqsTableSkeleton rowCount={5} />
              ) : faqs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-neutral-400 font-sans">
                    No FAQs yet. Click "Add FAQ" to create one.
                  </td>
                </tr>
              ) : (
                faqs.map((faq) => (
                  <tr
                    key={faq.id}
                    className="hover:bg-neutral-50/40 transition-colors group"
                  >
                    <td className="px-4 py-3 font-semibold text-neutral-900 font-sans w-80 max-w-xs truncate">{faq.title}</td>
                    <td className="px-4 py-3 text-neutral-600 font-sans max-w-md truncate">
                      {faq.description}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={mutating}
                          onClick={() => {
                            setEditing(faq);
                            setModalOpen(true);
                          }}
                          className="text-neutral-400 hover:text-black cursor-pointer h-8 w-8 p-0 hover:bg-neutral-100 rounded-md transition-colors"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={mutating}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer h-8 w-8 p-0 hover:bg-neutral-100 rounded-md transition-colors"
                          onClick={() => setDeleteTarget(faq)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-neutral-200 px-4 py-2.5 bg-white">
          <span className="text-xs text-neutral-500 font-sans">
            {faqs.length} questions
          </span>
        </div>
      </div>

      <FaqModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editing={editing}
      />

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !mutating && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 rounded-xl p-6 font-sans text-neutral-800 shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans text-neutral-900 text-lg font-bold">
              Delete &ldquo;{deleteTarget?.title}&rdquo;?
            </DialogTitle>
            <DialogDescription className="font-sans text-sm text-neutral-500 mt-1">
              This will permanently delete this FAQ item. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer font-sans text-xs h-9 border-neutral-200"
              disabled={mutating}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="cursor-pointer font-sans text-xs h-9"
              onClick={handleDelete}
              disabled={mutating}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
