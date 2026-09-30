"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/common/form/FormField";

export type FaqItem = {
  id: string;
  title: string;
  description: string;
};

interface FaqModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<FaqItem, "id">) => void;
  editing?: FaqItem | null;
}

export function FaqModal({ open, onClose, onSave, editing }: FaqModalProps) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");

  // Synchronize state when the modal opens or editing object changes
  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDescription(editing?.description ?? "");
    }
  }, [open, editing]);

  const isValid = title.trim() && description.trim();

  function handleSave() {
    if (!isValid) return;
    onSave({ title: title.trim(), description: description.trim() });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        key={open ? (editing?.id ?? "new") : "closed"}
        className="sm:max-w-md bg-white border border-neutral-200 rounded-xl p-6 font-sans text-neutral-800"
      >
        <DialogHeader>
          <DialogTitle className="font-sans text-neutral-900 text-lg font-bold">{editing ? "Edit FAQ" : "New FAQ"}</DialogTitle>
          <DialogDescription className="font-sans text-sm text-neutral-500">
            {editing
              ? "Update the question and answer."
              : "Add a new frequently asked question."}
          </DialogDescription>
        </DialogHeader>

        <Separator className="bg-neutral-100" />

        <div className="space-y-4">
          <FormField label="Question" required>
            <Input
              placeholder="e.g. Are all your perfumes authentic?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-white border-neutral-200 focus-visible:border-neutral-950 focus-visible:ring-0 font-sans text-neutral-800 h-9 text-sm"
            />
          </FormField>

          <FormField label="Answer" required>
            <textarea
              rows={4}
              placeholder="Write the answer here..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-sm shadow-xs outline-none focus-visible:border-neutral-950 focus-visible:ring-0 resize-none font-sans text-neutral-800"
            />
          </FormField>
        </div>

        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} className="cursor-pointer font-sans text-xs h-9 border-neutral-200">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid} className="bg-black text-white hover:bg-neutral-900 cursor-pointer font-sans text-xs h-9">
            {editing ? "Save Changes" : "Add FAQ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
