"use client";

import React, { useState } from "react";
import {
  FragranceAttributesData,
  getFragranceAttributesAction,
  createSeasonAction,
  updateSeasonAction,
  deleteSeasonAction,
  createOccasionAction,
  updateOccasionAction,
  deleteOccasionAction,
  createScentProfileAction,
  updateScentProfileAction,
  deleteScentProfileAction,
} from "@/actions/fragrance-attributes";
import { toast } from "sonner";
import {
  Plus,
  Edit2,
  X,
  Check,
  Loader2,
  Trash2,
  Sun,
  Calendar,
  Sparkles,
  Search,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  initialData: FragranceAttributesData;
}

export function FragranceAttributesClient({ initialData }: Props) {
  const [data, setData] = useState<FragranceAttributesData>(initialData);
  const [activeTab, setActiveTab] = useState<"seasons" | "occasions" | "scentProfiles">("seasons");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    const res = await getFragranceAttributesAction();
    if (res.success && res.data) {
      setData(res.data);
      toast.success("Fragrance attributes refreshed");
    } else {
      toast.error(res.error || "Failed to refresh attributes");
    }
    setIsRefreshing(false);
  };
  
  // New Item State
  const [newItemName, setNewItemName] = useState("");

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  // Delete State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const getActions = () => {
    switch (activeTab) {
      case "seasons":
        return { create: createSeasonAction, update: updateSeasonAction, delete: deleteSeasonAction };
      case "occasions":
        return { create: createOccasionAction, update: updateOccasionAction, delete: deleteOccasionAction };
      case "scentProfiles":
        return { create: createScentProfileAction, update: updateScentProfileAction, delete: deleteScentProfileAction };
    }
  };

  const handleCreate = async () => {
    if (!newItemName.trim()) return;
    setLoading(true);
    const { create } = getActions();
    const res = await create(newItemName.trim());
    if (res.success && res.data?.data) {
      toast.success("Added successfully");
      setData((prev) => ({
        ...prev,
        [activeTab]: [...prev[activeTab], res.data.data],
      }));
      setNewItemName("");
    } else {
      toast.error(res.error || "Failed to add");
    }
    setLoading(false);
  };

  const handleUpdate = async () => {
    if (!editingId || !editName.trim()) return;
    setLoading(true);
    const { update } = getActions();
    const res = await update(editingId, editName.trim());
    
    if (res.success && res.data?.data) {
      toast.success("Updated successfully");
      setData((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].map((item) =>
          item.id === editingId ? { ...item, name: res.data.data.name } : item
        ),
      }));
      setEditingId(null);
    } else {
      toast.error(res.error || "Failed to update");
    }
    setLoading(false);
  };

  const executeDelete = async (cascade: boolean) => {
    if (!itemToDelete) return;
    setDeleteLoading(true);
    const { delete: deleteAction } = getActions();
    const res = await deleteAction(itemToDelete.id, cascade);
    
    if (res.success) {
      toast.success(cascade ? `"${itemToDelete.name}" deleted and removed from all products` : `"${itemToDelete.name}" deleted`);
      setData((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].filter((item) => item.id !== itemToDelete.id),
      }));
      setDeleteModalOpen(false);
    } else {
      toast.error(res.error || "Failed to delete");
    }
    setDeleteLoading(false);
    setItemToDelete(null);
  };

  const items = data[activeTab] || [];
  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const tabMeta = {
    seasons: {
      label: "Seasons",
      singular: "Season",
      icon: Sun,
      description: "Recommended seasons (e.g. Summer, Winter, Spring, Fall, All Seasons)",
    },
    occasions: {
      label: "Occasions",
      singular: "Occasion",
      icon: Calendar,
      description: "Wearing occasions (e.g. Daily Wear, Evening, Date Night, Office)",
    },
    scentProfiles: {
      label: "Scent Profiles",
      singular: "Scent Profile",
      icon: Sparkles,
      description: "Fragrance olfactory families (e.g. Woody, Citrus, Oriental, Floral, Fresh)",
    },
  };

  const currentMeta = tabMeta[activeTab];

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900">
            Fragrance Attributes
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Manage seasons, occasions, and scent profile tags used across perfume products.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
          className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md shrink-0"
          title="Refresh fragrance attributes"
        >
          <RotateCw
            className={cn(
              "w-3.5 h-3.5 text-neutral-600 transition-transform",
              isRefreshing && "animate-spin text-neutral-900"
            )}
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-neutral-200">
        {(["seasons", "occasions", "scentProfiles"] as const).map((tab) => {
          const meta = tabMeta[tab];
          const Icon = meta.icon;
          const count = data[tab]?.length || 0;
          const isActive = activeTab === tab;

          return (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setSearchQuery("");
                setEditingId(null);
              }}
              className={`flex items-center gap-2 pb-3 px-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
                isActive
                  ? "border-neutral-900 text-neutral-900"
                  : "border-transparent text-neutral-400 hover:text-neutral-700"
              }`}
            >
              <Icon className="size-4" />
              <span>{meta.label}</span>
              <span
                className={`text-[11px] font-bold px-1.5 py-0.2 rounded-[4px] ${
                  isActive
                    ? "bg-neutral-900 text-white"
                    : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content Card (Full Width) */}
      <Card className="p-6 border border-neutral-200 shadow-xs bg-white rounded-[4px]">
        <div className="space-y-6">
          {/* Header Description & Actions Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                {currentMeta.label}
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                {currentMeta.description}
              </p>
            </div>

            {/* Quick Filter Search */}
            {items.length > 5 && (
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
                <input
                  type="text"
                  placeholder={`Search ${currentMeta.label.toLowerCase()}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-neutral-50 border border-neutral-200 rounded-[4px] text-neutral-900 focus:bg-white focus:border-neutral-900 focus:outline-none transition-colors"
                />
              </div>
            )}
          </div>

          {/* Add New Attribute Row */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`Enter new ${currentMeta.singular.toLowerCase()} name...`}
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              className="flex h-10 w-full rounded-[4px] border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 transition-colors"
              disabled={loading}
            />
            <button
              onClick={handleCreate}
              disabled={loading || !newItemName.trim()}
              className="inline-flex items-center justify-center rounded-[4px] text-xs font-bold uppercase tracking-wider transition-colors bg-neutral-900 text-white hover:bg-black h-10 px-5 disabled:opacity-50 cursor-pointer shrink-0 shadow-xs"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-1.5" />
              )}
              Add {currentMeta.singular}
            </button>
          </div>

          {/* Attributes List */}
          <div className="border border-neutral-200 rounded-[4px] divide-y divide-neutral-100 overflow-hidden bg-white shadow-2xs">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3.5 hover:bg-neutral-50/70 transition-colors"
              >
                {editingId === item.id ? (
                  <div className="flex items-center gap-2 w-full max-w-md">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                      className="flex h-9 w-full rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900"
                      autoFocus
                    />
                    <button
                      onClick={handleUpdate}
                      className="size-9 bg-neutral-900 text-white hover:bg-black rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
                      title="Save"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="size-9 border border-neutral-200 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer"
                      title="Cancel"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="size-2 rounded-[4px] bg-neutral-400" />
                      <span className="font-semibold text-sm text-neutral-900">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingId(item.id);
                          setEditName(item.name);
                        }}
                        className="p-2 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-[4px] transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setItemToDelete(item);
                          setDeleteModalOpen(true);
                        }}
                        className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-[4px] transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {filteredItems.length === 0 && (
              <div className="p-12 text-center text-neutral-400 text-sm">
                {searchQuery.trim()
                  ? `No attributes matching "${searchQuery}".`
                  : `No ${currentMeta.label.toLowerCase()} found. Add your first one above.`}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border border-neutral-200 rounded-[4px] shadow-xl font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-neutral-900 font-bold text-base">
              <Trash2 className="h-5 w-5 text-red-600" />
              Delete &ldquo;{itemToDelete?.name}&rdquo;?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-neutral-500 mb-4">
            Choose how to handle products that use this {currentMeta.singular.toLowerCase()}:
          </p>

          <div className="grid gap-3">
            <div
              onClick={() => !deleteLoading && executeDelete(false)}
              className={`border border-neutral-200 rounded-[4px] p-4 cursor-pointer hover:border-neutral-900 hover:bg-neutral-50 transition-all shadow-2xs ${
                deleteLoading ? "opacity-50 pointer-events-none" : ""
              }`}
            >
              <h4 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                🗑️ Delete only from attribute list
              </h4>
              <p className="text-xs text-neutral-400 mt-1">
                Remove from this list. Existing products keep &ldquo;{itemToDelete?.name}&rdquo; in their saved data.
              </p>
            </div>

            <div
              onClick={() => !deleteLoading && executeDelete(true)}
              className={`border border-neutral-200 rounded-[4px] p-4 cursor-pointer hover:border-red-600 hover:bg-red-50/40 transition-all shadow-2xs ${
                deleteLoading ? "opacity-50 pointer-events-none" : ""
              }`}
            >
              <h4 className="font-bold text-sm text-red-600 flex items-center gap-2">
                🧹 Delete & remove from all products
              </h4>
              <p className="text-xs text-neutral-400 mt-1">
                Permanently remove from this list AND strip it from every product that currently uses it.
              </p>
            </div>
          </div>
          {deleteLoading && (
            <div className="flex justify-center py-2">
              <Loader2 className="h-6 w-6 animate-spin text-neutral-900" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
