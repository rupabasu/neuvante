"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Product, getProductsAction } from "@/actions/products";
import { STANDARD_PERFUME_SIZES, PerfumeSizeRow } from "./types";
import { ChevronsUpDown, Check, Plus, Trash2, Loader2, Droplet } from "lucide-react";
import { formatPrice } from "@/data/products";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingBlockIndex: number | null;
  modalProductId: string;
  setModalProductId: (val: string) => void;
  modalProductName: string;
  setModalProductName: (val: string) => void;
  modalItems: PerfumeSizeRow[];
  setModalItems: React.Dispatch<React.SetStateAction<PerfumeSizeRow[]>>;
  allProducts: Product[];
  onSaveModalProduct: () => void;
}

export function InventoryProductModal({
  isOpen,
  onClose,
  editingBlockIndex,
  modalProductId,
  setModalProductId,
  modalProductName,
  setModalProductName,
  modalItems,
  setModalItems,
  allProducts: propProducts,
  onSaveModalProduct,
}: Props) {
  const [modalSearchActive, setModalSearchActive] = useState(false);
  const [productList, setProductList] = useState<Product[]>(propProducts);
  const [searchLoading, setSearchLoading] = useState(false);
  const [productSearch, setProductSearch] = useState("");

  useEffect(() => {
    if (propProducts && propProducts.length > 0) {
      setProductList(propProducts);
    }
  }, [propProducts]);

  useEffect(() => {
    if (isOpen && productList.length === 0) {
      setSearchLoading(true);
      getProductsAction({ limit: 500 })
        .then((res) => {
          if (res.success && res.data?.products) {
            setProductList(res.data.products);
          }
        })
        .finally(() => setSearchLoading(false));
    }
  }, [isOpen, productList.length]);

  const filteredProducts = productList.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const handleSelectProduct = (product: Product) => {
    const bPrice = product.buyingPrice ? Number(product.buyingPrice) : "";
    setModalProductId(product.id);
    setModalProductName(product.name);
    setModalItems((prev) =>
      prev.map((row) => ({
        ...row,
        unitPrice: row.unitPrice || bPrice,
      }))
    );
    setModalSearchActive(false);
    setProductSearch("");
  };

  const handleTogglePresetSize = (sizeMl: number) => {
    const isAlreadyAdded = modalItems.some(
      (r) => Number(r.bottleSizeMl) === sizeMl
    );

    if (isAlreadyAdded) {
      if (modalItems.length > 1) {
        setModalItems((prev) =>
          prev.filter((r) => Number(r.bottleSizeMl) !== sizeMl)
        );
      }
      return;
    }

    setModalItems((prev) => [
      ...prev,
      {
        bottleSizeMl: sizeMl,
        unitPrice: prev[0]?.unitPrice || "",
        quantity: 1,
      },
    ]);
  };

  const handleAddCustomRow = () => {
    setModalItems((prev) => [
      ...prev,
      {
        bottleSizeMl: 100,
        unitPrice: prev[0]?.unitPrice || "",
        quantity: 1,
      },
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    if (modalItems.length <= 1) {
      toast.error("At least one bottle size row is required.");
      return;
    }
    setModalItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (!modalProductName.trim() && !modalProductId) {
      toast.error("Please select or specify a perfume product.");
      return;
    }

    for (const row of modalItems) {
      if (!row.bottleSizeMl || Number(row.bottleSizeMl) <= 0) {
        toast.error("Please enter a valid bottle size in ml.");
        return;
      }
      if (!row.unitPrice || Number(row.unitPrice) <= 0) {
        toast.error("Please enter a valid buying price per bottle.");
        return;
      }
      if (!row.quantity || Number(row.quantity) < 1) {
        toast.error("Please enter a valid bottle quantity (min 1).");
        return;
      }
    }

    onSaveModalProduct();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-[4px] shadow-lg border border-neutral-200 font-sans max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-neutral-100 pb-3">
          <DialogTitle className="text-base font-bold text-neutral-900 flex items-center gap-2">
            <Droplet className="w-4 h-4 text-emerald-600" />
            {editingBlockIndex !== null
              ? "Edit Perfume in Consignment"
              : "Add Perfume to Consignment"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-3">
          {/* Product Autocomplete Picker */}
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
              Perfume Fragrance <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div
                onClick={() => setModalSearchActive(!modalSearchActive)}
                className="flex items-center justify-between border border-neutral-300 rounded-[4px] px-3 py-2 cursor-pointer bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-900"
              >
                <span>{modalProductName || "Select fragrance from catalog..."}</span>
                <ChevronsUpDown className="size-3.5 text-neutral-400" />
              </div>

              {modalSearchActive && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-[4px] shadow-md z-50 p-2 space-y-2">
                  <Input
                    placeholder="Search fragrance catalog..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="h-8 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[4px]"
                    autoFocus
                  />
                  <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100 text-xs">
                    {searchLoading ? (
                      <div className="p-3 text-center text-neutral-400 flex items-center justify-center gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" /> Loading products...
                      </div>
                    ) : filteredProducts.length > 0 ? (
                      filteredProducts.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => handleSelectProduct(p)}
                          className="p-2 hover:bg-neutral-50 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <span className="font-medium text-neutral-800">{p.name}</span>
                          {modalProductId === p.id && (
                            <Check className="size-3.5 text-emerald-600" />
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-2 text-center text-neutral-400">
                        No fragrances match search.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Bottle Size Presets */}
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
              Quick Bottle Size Presets (ml)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[30, 50, 100, 120, 200].map((sizeMl) => {
                const isActive = modalItems.some(
                  (r) => Number(r.bottleSizeMl) === sizeMl
                );
                return (
                  <button
                    key={sizeMl}
                    type="button"
                    onClick={() => handleTogglePresetSize(sizeMl)}
                    className={`px-3 py-1 text-xs font-medium rounded-[4px] border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-neutral-900 border-neutral-900 text-white"
                        : "bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    {sizeMl} ml
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottle Size Rows Table */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-neutral-700 block">
              Bottle Variants & Buying Costs
            </label>
            <div className="border border-neutral-200 rounded-[4px] overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-600">
                    <th className="py-2 px-3 w-28">Size (ml)</th>
                    <th className="py-2 px-3 text-right w-36">Buying Price / Bottle</th>
                    <th className="py-2 px-3 text-center w-24">Bottles (Qty)</th>
                    <th className="py-2 px-3 text-right">Cost / ml</th>
                    <th className="py-2 px-3 text-right w-32">Subtotal</th>
                    <th className="py-2 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 font-sans">
                  {modalItems.map((row, idx) => {
                    const rowCostPerMl =
                      Number(row.bottleSizeMl) > 0
                        ? (Number(row.unitPrice) || 0) / Number(row.bottleSizeMl)
                        : 0;
                    const rowTotal =
                      (Number(row.unitPrice) || 0) * (Number(row.quantity) || 0);

                    return (
                      <tr key={idx} className="hover:bg-neutral-50/50">
                        <td className="p-2">
                          <Input
                            type="number"
                            placeholder="100"
                            value={row.bottleSizeMl}
                            onChange={(e) => {
                              const val = e.target.value;
                              setModalItems((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, bottleSizeMl: val } : r
                                )
                              );
                            }}
                            className="h-8 text-xs font-mono border-neutral-300 rounded-[4px]"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            placeholder="৳ 0.00"
                            value={row.unitPrice}
                            onChange={(e) => {
                              const val = e.target.value;
                              setModalItems((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, unitPrice: val } : r
                                )
                              );
                            }}
                            className="h-8 text-xs font-mono text-right border-neutral-300 rounded-[4px]"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            min="1"
                            value={row.quantity}
                            onChange={(e) => {
                              const val = e.target.value;
                              setModalItems((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, quantity: val } : r
                                )
                              );
                            }}
                            className="h-8 text-xs font-mono text-center border-neutral-300 rounded-[4px]"
                          />
                        </td>
                        <td className="p-2 text-right font-mono text-neutral-500 text-[11px]">
                          {rowCostPerMl > 0
                            ? `৳${rowCostPerMl.toFixed(2)}/ml`
                            : "—"}
                        </td>
                        <td className="p-2 text-right font-mono font-medium text-neutral-900">
                          {formatPrice(rowTotal)}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="text-neutral-400 hover:text-red-500 transition cursor-pointer p-1"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddCustomRow}
              className="text-xs font-medium border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 h-8 rounded-[4px] gap-1 cursor-pointer"
            >
              <Plus size={13} /> Add Another Bottle Size
            </Button>
          </div>
        </div>

        <DialogFooter className="border-t border-neutral-100 pt-3 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs border-neutral-300 text-neutral-700 h-8 rounded-[4px]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="text-xs bg-neutral-900 hover:bg-black text-white font-medium h-8 px-4 rounded-[4px]"
          >
            {editingBlockIndex !== null ? "Update Fragrance" : "Add to Consignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
