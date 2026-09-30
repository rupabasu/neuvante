"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Edit2, Package, Droplet } from "lucide-react";
import { formatPrice } from "@/data/products";
import { ProductBlock } from "./types";

interface Props {
  productBlocks: ProductBlock[];
  onOpenAddModal: () => void;
  onOpenEditModal: (index: number) => void;
  onRemoveBlock: (index: number) => void;
  calculateProductBlockSubtotal: (block: ProductBlock) => number;
}

export function ConsignmentProductListCard({
  productBlocks,
  onOpenAddModal,
  onOpenEditModal,
  onRemoveBlock,
  calculateProductBlockSubtotal,
}: Props) {
  return (
    <div className="bg-white border border-neutral-200 rounded-[4px] p-5 space-y-4 shadow-none font-sans">
      <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">
            Perfume Products & Bottle Batches
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Fragrances, bottle sizes (ml), and quantities in this consignment
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenAddModal}
          className="gap-1.5 cursor-pointer border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium h-8 px-3 rounded-[4px] shadow-none"
        >
          <Plus className="size-3.5" />
          Add Fragrance
        </Button>
      </div>

      {productBlocks.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 border border-dashed border-neutral-200 rounded-[4px] bg-neutral-50/50 text-center">
          <Droplet className="w-8 h-8 text-neutral-300 mb-2" />
          <p className="text-xs text-neutral-500 font-medium">
            No perfume products added to this consignment yet.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenAddModal}
            className="mt-3 h-8 text-xs font-medium border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 rounded-[4px] shadow-none gap-1.5 cursor-pointer"
          >
            <Plus size={13} /> Add Fragrance
          </Button>
        </div>
      ) : (
        <div className="space-y-4 font-sans">
          {productBlocks.map((block, pIdx) => {
            const productTotalBottles = block.items.reduce(
              (sum, r) => sum + (Number(r.quantity) || 0),
              0
            );
            const productTotalMl = block.items.reduce(
              (sum, r) =>
                sum + (Number(r.quantity) || 0) * (Number(r.bottleSizeMl) || 0),
              0
            );
            const productSubtotal = calculateProductBlockSubtotal(block);

            return (
              <div
                key={block.id || pIdx}
                className="border border-neutral-200 rounded-[4px] p-4 bg-white space-y-3 shadow-none"
              >
                {/* Product Header */}
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-neutral-900">
                      {block.productName || "Unnamed Fragrance"}
                    </span>
                    <span className="text-xs text-neutral-500 font-medium">
                      ({productTotalBottles} bottle{productTotalBottles !== 1 && "s"} • {productTotalMl} ml total)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => onRemoveBlock(pIdx)}
                      className="text-neutral-500 hover:text-red-600 transition cursor-pointer flex items-center gap-1 hover:underline"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                    <span className="text-neutral-300">|</span>
                    <button
                      type="button"
                      onClick={() => onOpenEditModal(pIdx)}
                      className="text-neutral-700 hover:text-neutral-900 font-semibold transition cursor-pointer flex items-center gap-1 hover:underline"
                    >
                      <Edit2 size={12} /> Edit
                    </button>
                  </div>
                </div>

                {/* Sub-table: Size rows */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-100 text-neutral-400 font-medium text-[11px]">
                        <th className="py-1.5 px-3">Bottle Size (ml)</th>
                        <th className="py-1.5 px-3 text-center">Bottles (Qty)</th>
                        <th className="py-1.5 px-3 text-right">Buying Price / Bottle</th>
                        <th className="py-1.5 px-3 text-right">Cost / ml</th>
                        <th className="py-1.5 px-3 text-right pr-4">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-50 font-sans">
                      {block.items.map((r, rIdx) => {
                        const rowTotal =
                          (Number(r.unitPrice) || 0) * (Number(r.quantity) || 0);
                        const rowCostPerMl =
                          Number(r.bottleSizeMl) > 0
                            ? (Number(r.unitPrice) || 0) / Number(r.bottleSizeMl)
                            : 0;

                        return (
                          <tr key={r.id || rIdx} className="hover:bg-neutral-50/50">
                            <td className="py-2 px-3 font-semibold text-neutral-800">
                              {r.bottleSizeMl} ml
                            </td>
                            <td className="py-2 px-3 text-center font-mono text-neutral-700">
                              {r.quantity}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-neutral-700">
                              {formatPrice(Number(r.unitPrice) || 0)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-neutral-500 text-[11px]">
                              ৳{rowCostPerMl.toFixed(2)}/ml
                            </td>
                            <td className="py-2 px-3 text-right pr-4 font-mono font-medium text-neutral-900">
                              {formatPrice(rowTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Block Footer Subtotal */}
                <div className="flex items-center justify-end border-t border-neutral-100 pt-2 text-xs text-neutral-600">
                  <span>Product Subtotal: </span>
                  <span className="font-bold text-neutral-900 font-mono ml-2">
                    {formatPrice(productSubtotal)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
