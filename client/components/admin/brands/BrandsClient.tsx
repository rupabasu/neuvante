"use client";

import React, { useState } from "react";
import { Brand, getBrandsAction, createBrandAction, updateBrandAction, deleteBrandAction } from "@/actions/brands";
import { toast } from "sonner";
import {
  Building2,
  Plus,
  Edit2,
  X,
  Check,
  Loader2,
  Trash2,
  ImageIcon,
  Search,
  RotateCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  initialBrands: Brand[];
}

export function BrandsClient({ initialBrands }: Props) {
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  // Add Form
  const [newName, setNewName] = useState("");
  const [newLogoUrl, setNewLogoUrl] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");

  // Delete State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    const res = await getBrandsAction();
    if (res.success && res.data?.data) {
      setBrands(res.data.data);
      toast.success("Brands refreshed");
    } else {
      toast.error(res.error || "Failed to refresh brands");
    }
    setIsRefreshing(false);
  };

  const filtered = brands.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  const handleCreate = async () => {
    if (!newName.trim()) return toast.error("Brand name is required");
    setLoading(true);
    const res = await createBrandAction(newName.trim(), newLogoUrl.trim() || undefined);
    if (res.success && res.data?.data) {
      toast.success(`Brand "${newName}" created!`);
      setBrands((prev) => [...prev, res.data.data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      setNewLogoUrl("");
      setShowAddForm(false);
    } else {
      toast.error(res.error || "Failed to create brand");
    }
    setLoading(false);
  };

  const handleUpdate = async () => {
    if (!editingId || !editName.trim()) return;
    setLoading(true);
    const res = await updateBrandAction(editingId, editName.trim(), editLogoUrl || null);
    if (res.success && res.data?.data) {
      toast.success("Brand updated!");
      setBrands((prev) =>
        prev.map((b) => (b.id === editingId ? { ...b, name: editName.trim(), logoUrl: editLogoUrl || null } : b))
      );
      setEditingId(null);
    } else {
      toast.error(res.error || "Failed to update brand");
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    const res = await deleteBrandAction(deleteId);
    if (res.success) {
      const deleted = brands.find((b) => b.id === deleteId);
      toast.success(`"${deleted?.name}" deleted. Products keep their data.`);
      setBrands((prev) => prev.filter((b) => b.id !== deleteId));
      setDeleteId(null);
    } else {
      toast.error(res.error || "Failed to delete brand");
    }
    setDeleteLoading(false);
  };

  const deletingBrand = brands.find((b) => b.id === deleteId);

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200/80 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
            Brands
            <span className="text-xs font-semibold px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-[4px]">
              {brands.length}
            </span>
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Manage perfume brand houses, designer labels, and artisanal perfumeries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="inline-flex items-center gap-1.5 border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold px-3 h-10 rounded-[4px] shadow-2xs transition-all cursor-pointer shrink-0"
            title="Refresh brands"
          >
            <RotateCw
              className={`w-3.5 h-3.5 text-neutral-600 transition-transform ${
                isRefreshing ? "animate-spin text-neutral-900" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider px-4 h-10 rounded-[4px] shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="size-4" />
            {showAddForm ? "Close Form" : "Add Brand"}
          </button>
        </div>
      </div>

      {/* Add Brand Form */}
      {showAddForm && (
        <Card className="p-5 border border-neutral-200 rounded-[4px] shadow-2xs bg-white animate-in fade-in slide-in-from-top-2 duration-200">
          <h3 className="text-sm font-bold text-neutral-900 mb-4 uppercase tracking-wide">
            Add New Brand
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-neutral-600 mb-1.5 block uppercase tracking-wider">
                Brand Name <span className="text-red-500">*</span>
              </label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="e.g. Lattafa, Armaf, Rasasi, Dior..."
                className="h-10 text-sm border-neutral-200 rounded-[4px] bg-neutral-50/50 focus:bg-white focus-visible:border-neutral-900 focus-visible:ring-0"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-neutral-600 mb-1.5 block uppercase tracking-wider">
                Logo URL (optional)
              </label>
              <Input
                value={newLogoUrl}
                onChange={(e) => setNewLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="h-10 text-sm border-neutral-200 rounded-[4px] bg-neutral-50/50 focus:bg-white focus-visible:border-neutral-900 focus-visible:ring-0"
              />
            </div>
          </div>
          {newLogoUrl && (
            <div className="mt-3 flex items-center gap-3">
              <img
                src={newLogoUrl}
                alt="Logo preview"
                className="size-12 object-contain rounded-[4px] border border-neutral-200 bg-neutral-50 p-1"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
              <span className="text-xs text-neutral-400 font-medium">Logo preview</span>
            </div>
          )}
          <div className="flex gap-2 mt-4 pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={handleCreate}
              disabled={loading || !newName.trim()}
              className="inline-flex items-center gap-1.5 bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider px-4 h-9 rounded-[4px] hover:bg-black disabled:opacity-50 transition-all cursor-pointer shadow-2xs"
            >
              {loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
              Create Brand
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 px-3 h-9 rounded-[4px] hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </Card>
      )}

      {/* Search & Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brands by name..."
            className="pl-9 h-10 text-sm border-neutral-200 bg-white rounded-[4px] focus-visible:border-neutral-900 focus-visible:ring-0"
          />
        </div>
        <span className="text-xs text-neutral-500 font-semibold tabular-nums hidden sm:block">
          {filtered.length} of {brands.length} brand{brands.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Brands List Table Container (Full Width) */}
      <div className="border border-neutral-200 rounded-[4px] shadow-2xs overflow-hidden bg-white">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-neutral-50 border-b border-neutral-200/80 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
          <div className="col-span-2 sm:col-span-1">Logo</div>
          <div className="col-span-6 sm:col-span-5">Brand Name</div>
          <div className="col-span-2 sm:col-span-3">Total Products</div>
          <div className="col-span-2 sm:col-span-3 text-right pr-2">Actions</div>
        </div>

        <div className="divide-y divide-neutral-100">
          {filtered.map((brand) => (
            <div
              key={brand.id}
              className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center hover:bg-neutral-50/60 transition-colors"
            >
              {editingId === brand.id ? (
                // Edit Row
                <>
                  <div className="col-span-2 sm:col-span-1">
                    {editLogoUrl ? (
                      <img
                        src={editLogoUrl}
                        alt=""
                        className="size-10 rounded-[4px] object-contain border border-neutral-200 bg-neutral-50 p-1"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="size-10 rounded-[4px] bg-neutral-100 flex items-center justify-center border border-neutral-200">
                        <ImageIcon className="size-4 text-neutral-400" />
                      </div>
                    )}
                  </div>
                  <div className="col-span-5 sm:col-span-4">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                      className="h-9 text-sm border-neutral-300 rounded-[4px]"
                      autoFocus
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-4">
                    <Input
                      value={editLogoUrl}
                      onChange={(e) => setEditLogoUrl(e.target.value)}
                      placeholder="Logo URL..."
                      className="h-9 text-sm border-neutral-300 rounded-[4px]"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={handleUpdate}
                      disabled={loading}
                      className="size-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-[4px] flex items-center justify-center transition-colors cursor-pointer"
                      title="Save changes"
                    >
                      {loading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Check className="size-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="size-8 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-[4px] flex items-center justify-center transition-colors cursor-pointer"
                      title="Cancel"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </>
              ) : (
                // View Row
                <>
                  <div className="col-span-2 sm:col-span-1">
                    {brand.logoUrl ? (
                      <img
                        src={brand.logoUrl}
                        alt={brand.name}
                        className="size-10 rounded-[4px] object-contain border border-neutral-200 bg-neutral-50 p-1"
                      />
                    ) : (
                      <div className="size-10 rounded-[4px] bg-neutral-100 border border-neutral-200 flex items-center justify-center text-xs font-bold text-neutral-600 uppercase">
                        {brand.name[0]}
                      </div>
                    )}
                  </div>
                  <div className="col-span-6 sm:col-span-5 min-w-0">
                    <p className="font-bold text-sm text-neutral-900 truncate">
                      {brand.name}
                    </p>
                    <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                      /{brand.slug}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <Badge
                      variant="outline"
                      className="text-xs border-neutral-200 text-neutral-700 bg-neutral-50 font-semibold shadow-none rounded-[4px]"
                    >
                      {brand._count?.products ?? 0} product{brand._count?.products !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(brand.id);
                        setEditName(brand.name);
                        setEditLogoUrl(brand.logoUrl || "");
                      }}
                      className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-[4px] transition-colors cursor-pointer"
                      title="Edit brand"
                    >
                      <Edit2 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(brand.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-[4px] transition-colors cursor-pointer"
                      title="Delete brand"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <Building2 className="size-10 text-neutral-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-neutral-700">
                {search.trim()
                  ? `No brands matching "${search}"`
                  : "No brands yet. Click \"Add Brand\" to get started."}
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Brands help categorize perfumes by design house or manufacture.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-md bg-white border border-neutral-200 rounded-[4px] shadow-xl font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 font-bold text-base">
              <Trash2 className="size-5" /> Delete &ldquo;{deletingBrand?.name}&rdquo;?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-neutral-500 mt-1">
            This will remove the brand. Any products currently assigned to this brand will keep their data but lose the brand link.
          </p>
          <div className="flex gap-2.5 mt-4 pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteId(null)}
              className="flex-1 text-xs font-semibold text-neutral-700 border border-neutral-200 px-4 h-9 rounded-[4px] hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteLoading}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-red-600 text-white text-xs font-bold uppercase tracking-wider px-4 h-9 rounded-[4px] hover:bg-red-700 disabled:opacity-50 transition-all cursor-pointer shadow-2xs"
            >
              {deleteLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Delete Brand
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
