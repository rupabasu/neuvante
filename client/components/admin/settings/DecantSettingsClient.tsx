"use client";

import React, { useState, useEffect } from "react";
import {
  DecantConfig,
  getDecantConfigsAction,
  createDecantConfigAction,
  updateDecantConfigAction,
  deleteDecantConfigAction,
} from "@/actions/decant-configs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Layers,
  RotateCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  initialConfigs?: DecantConfig[];
}

export function DecantSettingsClient({ initialConfigs }: Props) {
  const [configs, setConfigs] = useState<DecantConfig[]>(initialConfigs ?? []);
  const [loading, setLoading] = useState(!initialConfigs);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<DecantConfig | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [ml, setMl] = useState<string>("");
  const [bottlePrice, setBottlePrice] = useState<string>("");
  const [profitMargin, setProfitMargin] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  // Delete modal states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<DecantConfig | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchConfigs = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getDecantConfigsAction();
      if (res.success && Array.isArray(res.data)) {
        setConfigs(res.data);
      } else {
        setConfigs([]);
        if (res.error) toast.error(res.error);
      }
    } catch (err) {
      console.error("fetchConfigs error:", err);
      setConfigs([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchConfigs(true);
      toast.success("Decant settings refreshed");
    } catch {
      toast.error("Failed to refresh decant settings");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // Skip the redundant fetch on the very first mount when server-rendered
    // initial data was already provided; a manual refresh remounts this
    // component without initialConfigs, so it fetches fresh data as before.
    if (!initialConfigs) {
      fetchConfigs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setEditingConfig(null);
    setMl("");
    setBottlePrice("");
    setProfitMargin("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (config: DecantConfig) => {
    setEditingConfig(config);
    setMl(String(config.ml));
    setBottlePrice(String(config.bottlePrice));
    setProfitMargin(String(config.profitMargin));
    setIsActive(config.isActive);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mlNum = parseInt(ml, 10);
    const bottleNum = parseFloat(bottlePrice);
    const marginNum = parseFloat(profitMargin);

    if (isNaN(mlNum) || mlNum <= 0) {
      toast.error("Please enter a valid decant volume in ML");
      return;
    }
    if (isNaN(bottleNum) || bottleNum < 0) {
      toast.error("Please enter a valid bottle price");
      return;
    }
    if (isNaN(marginNum) || marginNum < 0) {
      toast.error("Please enter a valid profit margin percentage");
      return;
    }

    setSubmitting(true);
    if (editingConfig) {
      const res = await updateDecantConfigAction(editingConfig.id, {
        ml: mlNum,
        bottlePrice: bottleNum,
        profitMargin: marginNum,
        isActive,
      });
      if (res.success && res.data) {
        toast.success(`${mlNum}ml decant rule updated successfully`);
        setConfigs((prev) =>
          prev.map((c) => (c.id === editingConfig.id ? res.data! : c))
        );
        setModalOpen(false);
      } else {
        toast.error(res.error || "Failed to update decant rule");
      }
    } else {
      const res = await createDecantConfigAction({
        ml: mlNum,
        bottlePrice: bottleNum,
        profitMargin: marginNum,
        isActive,
      });
      if (res.success && res.data) {
        toast.success(`${mlNum}ml decant rule created successfully`);
        setConfigs((prev) => [...prev, res.data!].sort((a, b) => a.ml - b.ml));
        setModalOpen(false);
      } else {
        toast.error(res.error || "Failed to create decant rule");
      }
    }
    setSubmitting(false);
  };

  const handleToggleActive = async (config: DecantConfig) => {
    const newActiveState = !config.isActive;
    setConfigs((prev) =>
      prev.map((c) => (c.id === config.id ? { ...c, isActive: newActiveState } : c))
    );

    const res = await updateDecantConfigAction(config.id, {
      isActive: newActiveState,
    });

    if (!res.success) {
      toast.error("Failed to update status");
      setConfigs((prev) =>
        prev.map((c) => (c.id === config.id ? { ...c, isActive: !newActiveState } : c))
      );
    } else {
      toast.success(
        `${config.ml}ml decant ${newActiveState ? "enabled" : "disabled"}`
      );
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    const res = await deleteDecantConfigAction(itemToDelete.id);
    if (res.success) {
      toast.success(`${itemToDelete.ml}ml decant rule deleted`);
      setConfigs((prev) => prev.filter((c) => c.id !== itemToDelete.id));
      setDeleteModalOpen(false);
      setItemToDelete(null);
    } else {
      toast.error(res.error || "Failed to delete decant rule");
    }
    setDeleting(false);
  };

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold font-sans text-neutral-900">
            Decant Variant Settings
          </h2>
          <p className="text-xs font-sans text-neutral-500 mt-0.5">
            Configure decant sizes, empty bottle packaging costs, and profit margins for automated variant pricing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-9 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-[4px]"
            title="Refresh decant settings"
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
            onClick={openCreateModal}
            size="sm"
            className="gap-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium rounded-[4px] shadow-xs h-9 px-4 shrink-0"
          >
            <Plus className="size-4 text-white" />
            Add Decant Size
          </Button>
        </div>
      </div>

      {/* Decant Rules Table */}
      <Card className="border border-neutral-200 bg-white rounded-[4px] shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-neutral-50">
              <TableRow className="border-b border-neutral-200 hover:bg-transparent">
                <TableHead className="font-semibold text-xs text-neutral-600 font-sans uppercase tracking-wider py-3.5 pl-6">
                  Decant Size
                </TableHead>
                <TableHead className="font-semibold text-xs text-neutral-600 font-sans uppercase tracking-wider py-3.5">
                  Bottle Cost
                </TableHead>
                <TableHead className="font-semibold text-xs text-neutral-600 font-sans uppercase tracking-wider py-3.5">
                  Profit Margin
                </TableHead>
                <TableHead className="font-semibold text-xs text-neutral-600 font-sans uppercase tracking-wider py-3.5 text-center">
                  Active
                </TableHead>
                <TableHead className="font-semibold text-xs text-neutral-600 font-sans uppercase tracking-wider py-3.5 text-right pr-6">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array(3)
                  .fill(0)
                  .map((_, idx) => (
                    <TableRow key={idx} className="border-b border-neutral-100 animate-pulse hover:bg-transparent">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-2">
                          <Skeleton className="size-8 rounded-[4px] bg-neutral-200 shrink-0" />
                          <Skeleton className="h-4 w-20 rounded-[4px] bg-neutral-200" />
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <Skeleton className="h-4 w-16 rounded-[4px] bg-neutral-200" />
                      </TableCell>
                      <TableCell className="py-4">
                        <Skeleton className="h-5 w-14 rounded-[4px] bg-neutral-200" />
                      </TableCell>
                      <TableCell className="py-4 text-center">
                        <Skeleton className="h-5 w-9 rounded-[4px] mx-auto bg-neutral-200" />
                      </TableCell>
                      <TableCell className="py-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Skeleton className="size-8 rounded-[4px] bg-neutral-200" />
                          <Skeleton className="size-8 rounded-[4px] bg-neutral-200" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
              ) : !Array.isArray(configs) || configs.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="text-center py-12">
                    <Layers className="size-8 mx-auto text-neutral-300 mb-2" />
                    <p className="text-sm font-semibold text-neutral-700 font-sans">
                      No decant rules found
                    </p>
                    <p className="text-xs text-neutral-500 font-sans mt-0.5">
                      Click &ldquo;Add Decant Size&rdquo; to create your first rule.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                (Array.isArray(configs) ? configs : []).map((c) => (
                  <TableRow
                    key={c.id}
                    className="border-b border-neutral-100 hover:bg-neutral-50/80 transition-colors"
                  >
                    {/* Decant Size */}
                    <TableCell className="pl-6 py-4 font-sans font-bold text-neutral-900 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center size-8 rounded-[4px] bg-neutral-100 text-neutral-800 font-bold text-xs border border-neutral-200">
                          {c.ml}
                        </span>
                        <span>{c.ml} ml Decant</span>
                      </div>
                    </TableCell>

                    {/* Bottle Cost */}
                    <TableCell className="py-4 font-sans text-sm text-neutral-800 font-semibold">
                      ৳{c.bottlePrice.toLocaleString()}
                    </TableCell>

                    {/* Profit Margin */}
                    <TableCell className="py-4 font-sans text-sm text-emerald-700 font-semibold">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-emerald-50 border border-emerald-200 text-xs font-bold">
                        +{c.profitMargin}%
                      </span>
                    </TableCell>

                    {/* Active Status */}
                    <TableCell className="py-4 text-center">
                      <Switch
                        checked={c.isActive}
                        onCheckedChange={() => handleToggleActive(c)}
                        className="data-[state=checked]:bg-neutral-900 cursor-pointer"
                      />
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-4 text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(c)}
                          className="size-8 p-0 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer rounded-[4px]"
                        >
                          <Edit2 className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setItemToDelete(c);
                            setDeleteModalOpen(true);
                          }}
                          className="size-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer rounded-[4px]"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add / Edit Decant Rule Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="font-sans text-base font-bold text-neutral-900">
              {editingConfig ? `Edit ${editingConfig.ml}ml Decant Rule` : "Add New Decant Size"}
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              Set the decant size, empty bottle packaging cost, and profit margin percentage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {/* ML Size */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700 font-sans">
                Decant Volume (ML) *
              </Label>
              <div className="relative">
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={ml}
                  onChange={(e) => setMl(e.target.value)}
                  placeholder="e.g. 3, 5, 10, 15, 30"
                  className="font-sans text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 rounded-[4px]"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-semibold select-none">
                  ML
                </span>
              </div>
            </div>

            {/* Empty Bottle Cost */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700 font-sans">
                Empty Bottle & Packaging Cost (৳) *
              </Label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm select-none font-sans font-semibold">
                  ৳
                </span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bottlePrice}
                  onChange={(e) => setBottlePrice(e.target.value)}
                  placeholder="e.g. 39.00"
                  className="pl-6 font-sans text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 rounded-[4px]"
                  required
                />
              </div>
              <p className="text-[11px] text-neutral-400 font-sans">
                Cost of the empty glass vial, spray atomizer, and packaging box.
              </p>
            </div>

            {/* Profit Margin % */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700 font-sans">
                Profit Margin on Juice (%) *
              </Label>
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  value={profitMargin}
                  onChange={(e) => setProfitMargin(e.target.value)}
                  placeholder="e.g. 39"
                  className="font-sans text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 rounded-[4px]"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-semibold select-none">
                  %
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-sans">
                Percentage profit calculated strictly on the perfume liquid cost.
              </p>
            </div>

            {/* Active Switch */}
            <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold text-neutral-700 font-sans">
                  Active for Auto-Generation
                </Label>
                <p className="text-[11px] text-neutral-400 font-sans">
                  When enabled, this size will be generated automatically on product upload.
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                className="data-[state=checked]:bg-neutral-900 cursor-pointer"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-2.5 pt-4 border-t border-neutral-100 font-sans">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-9 rounded-[4px] cursor-pointer"
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="font-sans text-xs bg-neutral-900 hover:bg-neutral-800 text-white h-9 rounded-[4px] px-4 cursor-pointer font-semibold"
                disabled={submitting}
              >
                {submitting && <Loader2 className="size-3.5 animate-spin mr-1.5 text-white" />}
                {editingConfig ? "Save Changes" : "Create Rule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="sm:max-w-sm bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="font-sans text-base font-bold text-neutral-900">
              Delete {itemToDelete?.ml}ml Decant Rule?
            </DialogTitle>
            <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
              This will remove this decant size from automatic variant calculations. Existing products with this size will remain unaffected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2.5 sm:gap-2.5 mt-4 font-sans">
            <Button
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-[4px]"
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="font-sans text-xs bg-red-600 hover:bg-red-700 text-white h-8 rounded-[4px] flex items-center justify-center gap-1.5 cursor-pointer font-semibold"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-3 animate-spin text-white" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
