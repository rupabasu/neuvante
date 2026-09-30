"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/common/form/FormField";
import type { CategoryRow } from "./CategoryTable";

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    slug: string;
    imageUrl?: string;
    status: "ACTIVE" | "POPULAR" | "DRAFT";
    parentId?: string;
  }) => void;
  editing?: CategoryRow | null;
  // pass categories list only when this is a sub-category modal
  parentOptions?: { id: string; name: string }[];
  isSubCategory?: boolean;
}

function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function CategoryModal({
  open,
  onClose,
  onSave,
  editing,
  parentOptions,
  isSubCategory = false,
}: CategoryModalProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [slug, setSlug] = useState(editing?.slug ?? "");
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "POPULAR" | "DRAFT">(editing?.status ?? "DRAFT");

  // Determine initial parent category if we are in subcategory mode
  const getInitialParentId = () => {
    if (editing?.parentId) return editing.parentId;
    if (editing?.parent && parentOptions) {
      const match = parentOptions.find((p) => p.name === editing.parent);
      if (match) return match.id;
    }
    return "";
  };
  const [parentId, setParentId] = useState(getInitialParentId());

  // Synchronize state when the modal opens or editing object changes
  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setSlug(editing?.slug ?? "");
      setImageUrl(editing?.imageUrl ?? "");
      setStatus(editing?.status ?? "DRAFT");
      if (editing?.parentId) {
        setParentId(editing.parentId);
      } else if (editing?.parent && parentOptions) {
        const match = parentOptions.find((p) => p.name === editing.parent);
        setParentId(match ? match.id : "");
      } else {
        setParentId("");
      }
    }
  }, [open, editing, parentOptions]);

  const isValid = name.trim() && slug.trim() && (!isSubCategory || parentId);

  function handleNameChange(val: string) {
    setName(val);
    if (!editing) setSlug(toSlug(val));
  }

  function handleSave() {
    if (!isValid) return;
    onSave({
      name: name.trim(),
      slug: slug.trim(),
      imageUrl: imageUrl.trim() || undefined,
      status,
      parentId: isSubCategory ? (parentId || undefined) : undefined,
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        key={open ? (editing?.id ?? "new") : "closed"}
        className="sm:max-w-md bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg"
      >
        <DialogHeader>
          <DialogTitle className="font-sans text-md font-bold text-neutral-900">
            {editing ? "Edit" : "New"}{" "}
            {isSubCategory ? "Sub-category" : "Category"}
          </DialogTitle>
          <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
            {editing
              ? "Update the details below."
              : "Fill in the details to create one."}
          </DialogDescription>
        </DialogHeader>

        <Separator className="bg-neutral-150" />

        <div className="space-y-4 font-sans">
          {isSubCategory && (
            <FormField label="Parent Category" required>
              <Select
                value={parentId}
                onValueChange={(val) => setParentId(val)}
              >
                <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-800 outline-none focus:ring-0 focus:border-neutral-900">
                  <SelectValue placeholder="Select a category…" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-800">
                  {parentOptions!.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="cursor-pointer">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          )}

          <FormField label="Name" required>
            <Input
              placeholder={isSubCategory ? "e.g. Free Range Eggs" : "e.g. Eggs"}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
            />
          </FormField>

          <FormField label="Slug" hint="Auto-generated. Edit if needed.">
            <Input
              placeholder="e.g. free-range-eggs"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
            />
          </FormField>

          <FormField label="Image URL" hint="Provide a link to an image for this category.">
            <Input
              placeholder="https://example.com/image.jpg"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
            />
            {imageUrl && (
              <div className="mt-2 flex items-center gap-3 p-2 border border-neutral-200 rounded-md bg-neutral-50/50">
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="size-12 rounded-md object-cover border border-neutral-300 shadow-2xs flex-shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="text-xs text-neutral-500 truncate">Image URL preview</span>
              </div>
            )}
          </FormField>

          <FormField label="Status" required>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as "ACTIVE" | "POPULAR" | "DRAFT")}
            >
              <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-800 outline-none focus:ring-0 focus:border-neutral-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-800">
                <SelectItem value="DRAFT" className="cursor-pointer">DRAFT (Hidden)</SelectItem>
                <SelectItem value="ACTIVE" className="cursor-pointer">ACTIVE (Visible)</SelectItem>
                <SelectItem value="POPULAR" className="cursor-pointer">POPULAR (Visible & Featured)</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-4 font-sans">
          <Button
            variant="outline"
            onClick={onClose}
            className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isValid}
            className="font-sans text-xs bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-100 disabled:text-neutral-400 text-white h-8 rounded-md"
          >
            {editing ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
