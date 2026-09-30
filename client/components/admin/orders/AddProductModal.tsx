"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  Minus,
  PackagePlus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
  ArrowLeft,
  Beaker,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, resolveImageUrl } from "@/lib/utils";
import { toast } from "sonner";
import { getProductsAction, type Product, type ProductVariant } from "@/actions/products";
import { getProductLotsAction, type ProductLotItem } from "@/actions/lots";

const parsePrice = (val: any): number => {
  if (val == null) return 0;
  const n = Number(val);
  return isNaN(n) ? 0 : n;
};

/**
 * Live availability for a product/variant, derived from the product's current
 * liquid volume and its own bottle size — never a fixed assumed bottle size, and
 * never the `stock` number stored on the variant row (which is only a snapshot
 * from whenever the product was last saved and drifts as orders are placed).
 */
export function getAvailableStock(product: Product, variant?: ProductVariant | null): number {
  const unitStock = Number(product.stock) || 0;
  const remainingMl = Number(product.remainingMl) || 0;
  // This product's own bottle size, falling back to its FULL variant's ml for
  // products whose fullBottleMl hasn't been set yet.
  const bottleMl =
    Number(product.fullBottleMl) ||
    Number(product.variants?.find((v) => v.type === "FULL")?.ml) ||
    0;

  // Full bottles: product.stock is recomputed server-side from the active lots.
  if (!variant || variant.type === "FULL") {
    if (unitStock > 0) return unitStock;
    return bottleMl > 0 && remainingMl > 0 ? Math.floor(remainingMl / bottleMl) : 0;
  }

  // Decants are poured on demand, so liquid is the only real constraint — the
  // variant's own `stock` column is a stale snapshot and is deliberately ignored.
  // If a product has whole bottles but no tracked liquid, those bottles are pourable.
  const variantMl = Number(variant.ml) || 0;
  if (variantMl <= 0) return 0;
  const pourableMl = remainingMl > 0 ? remainingMl : unitStock * bottleMl;
  return pourableMl > 0 ? Math.floor(pourableMl / variantMl) : 0;
}

/** A perfume is sellable when it has either whole bottles or any liquid left. */
export function isProductInStock(product: Product): boolean {
  return Number(product.remainingMl) > 0 || Number(product.stock) > 0;
}

/** Simulates the same FIFO consumption order used by the backend's deductFifoStock. */
function simulateFifoCost(
  lots: ProductLotItem[],
  activeLotItemId: string | null | undefined,
  ml: number
) {
  const eligible = lots.filter(
    (l) => (l.status === "ACTIVE" || l.status === "QUEUED") && Number(l.remainingMl) > 0
  );
  const active = eligible.find((l) => l.id === activeLotItemId || l.status === "ACTIVE");
  const rest = eligible
    .filter((l) => l.id !== active?.id)
    .sort((a, b) => new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime());
  const ordered = active ? [active, ...rest] : rest;

  let remaining = ml;
  let totalCost = 0;
  let mlUsed = 0;
  const lotsUsed: { lotNumber: string; ml: number }[] = [];

  for (const lot of ordered) {
    if (remaining <= 0) break;
    const avail = Number(lot.remainingMl);
    const take = Math.min(avail, remaining);
    if (take <= 0) continue;
    totalCost += take * Number(lot.costPerMl);
    mlUsed += take;
    lotsUsed.push({ lotNumber: lot.lotNumber, ml: take });
    remaining -= take;
  }

  return {
    totalCost,
    mlUsed,
    insufficient: remaining > 0,
    shortBy: remaining,
    costPerMl: mlUsed > 0 ? totalCost / mlUsed : 0,
    lotsUsed,
  };
}

export interface AddProductModalItem {
  key: string;
  name: string;
  imageUrl?: string;
  variantLabel?: string;
  quantity: number;
  price: number;
}

export interface AddProductModalResult {
  product: Product;
  variant: ProductVariant | null;
  customMl?: number;
  quantity: number;
  sellingPrice: number;
}

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  items: AddProductModalItem[];
  onAdd: (item: AddProductModalResult) => void;
  onRemoveItem: (key: string) => void;
}

export function AddProductModal({ open, onClose, items, onAdd, onRemoveItem }: AddProductModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);

  // Custom decant ml mode
  const [isCustomMl, setIsCustomMl] = useState(false);
  const [customMlInput, setCustomMlInput] = useState<string>("");
  const [productLots, setProductLots] = useState<ProductLotItem[]>([]);
  const [lotsLoading, setLotsLoading] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);

  // "Flight" animation of the configured item from the Add button into the list
  const [flyAnimating, setFlyAnimating] = useState(false);
  const [flyCoords, setFlyCoords] = useState<{
    top: number;
    left: number;
    width: number;
    deltaX: number;
    deltaY: number;
  } | null>(null);
  const [flyingItem, setFlyingItem] = useState<{
    name: string;
    imageUrl?: string;
    label?: string;
    price: number;
  } | null>(null);
  const [justAddedKey, setJustAddedKey] = useState<string | null>(null);

  /** Launches the ghost item flying from the Add button to the items panel. */
  function runFlyAnimation(item: { name: string; imageUrl?: string; label?: string; price: number }) {
    if (!addButtonRef.current || !rightPanelRef.current || !dialogRef.current) return;

    const btnRect = addButtonRef.current.getBoundingClientRect();
    const targetRect = rightPanelRef.current.getBoundingClientRect();
    const modalRect = dialogRef.current.getBoundingClientRect();

    const sourceX = btnRect.left - modalRect.left;
    const sourceY = btnRect.top - modalRect.top;
    const targetX = targetRect.left - modalRect.left + 24;
    const targetY = targetRect.top - modalRect.top + 70;

    setFlyCoords({
      top: sourceY,
      left: sourceX,
      width: btnRect.width,
      deltaX: targetX - sourceX,
      deltaY: targetY - sourceY,
    });
    setFlyingItem(item);
    setFlyAnimating(true);

    setTimeout(() => {
      setFlyAnimating(false);
      setFlyCoords(null);
      setFlyingItem(null);
    }, 540);
  }

  /** Briefly highlights the row the flying item lands on, timed to the flight. */
  function flashAdded(key: string) {
    setTimeout(() => setJustAddedKey(key), 380);
    setTimeout(() => setJustAddedKey(null), 1200);
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSelectedProduct(null);
      setSelectedVariant(null);
      setItemQty(1);
      setItemPrice(0);
      setIsCustomMl(false);
      setCustomMlInput("");
      setProductLots([]);
    }
  }, [open]);

  // Debounced search + initial catalog list
  useEffect(() => {
    if (!open) return;
    const query = searchQuery.trim();

    if (!query) {
      let active = true;
      setSearchLoading(true);
      getProductsAction({ page: 1, limit: 30 })
        .then((res) => {
          if (active && res.success && res.data) setSearchResults(res.data.products);
        })
        .catch((err) => console.error("Initial load products error:", err))
        .finally(() => {
          if (active) setSearchLoading(false);
        });
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await getProductsAction({ page: 1, limit: 25, search: query });
        setSearchResults(res.success && res.data ? res.data.products : []);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, open]);

  // Fetch lots once when custom-ml mode is entered for a product
  useEffect(() => {
    if (!isCustomMl || !selectedProduct) return;
    let active = true;
    setLotsLoading(true);
    getProductLotsAction(selectedProduct.id)
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const data = Array.isArray(res.data) ? res.data : (res.data as any).lots;
        setProductLots(data || []);
      })
      .catch((err) => console.error("Fetch product lots error:", err))
      .finally(() => {
        if (active) setLotsLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomMl, selectedProduct?.id]);

  const selectedProductInStock = selectedProduct ? isProductInStock(selectedProduct) : false;

  const customMlPreview = useMemo(() => {
    const ml = Number(customMlInput);
    if (!isCustomMl || !selectedProduct || !ml || ml <= 0) return null;
    return simulateFifoCost(productLots, selectedProduct.activeLotItemId, ml);
  }, [isCustomMl, selectedProduct, productLots, customMlInput]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setItemQty(1);
    setIsCustomMl(false);
    setCustomMlInput("");

    if (product.variants && product.variants.length > 0) {
      const firstAvailable =
        product.variants.find((v) => getAvailableStock(product, v) > 0) || product.variants[0];
      setSelectedVariant(firstAvailable);
      setItemPrice(parsePrice((firstAvailable as any).sellingPrice));
    } else {
      setSelectedVariant(null);
      setItemPrice(parsePrice(product.sellingPrice));
    }
  };

  const handleSelectVariant = (variant: ProductVariant) => {
    setIsCustomMl(false);
    setSelectedVariant(variant);
    setItemPrice(parsePrice((variant as any).sellingPrice));
  };

  const handleSelectCustomMl = () => {
    setIsCustomMl(true);
    setSelectedVariant(null);
    setItemPrice(0);
  };

  const handleAdd = () => {
    if (!selectedProduct) return;

    if (isCustomMl) {
      const ml = Number(customMlInput);
      if (!ml || ml <= 0) {
        toast.error("Please enter a valid custom ml amount.");
        return;
      }
      if (customMlPreview?.insufficient) {
        toast.error(
          `Not enough liquid in active/queued lots. Short by ${customMlPreview.shortBy.toFixed(1)}ml.`
        );
        return;
      }
      if (itemPrice <= 0) {
        toast.error("Please set a valid selling price greater than 0.");
        return;
      }
      runFlyAnimation({
        name: selectedProduct.name,
        imageUrl: selectedProduct.images?.[0],
        label: `${ml}ml Custom`,
        price: itemPrice,
      });
      flashAdded(`${selectedProduct.id}_custom_${ml}`);
      onAdd({
        product: selectedProduct,
        variant: null,
        customMl: ml,
        quantity: itemQty,
        sellingPrice: itemPrice,
      });
      toast.success(`Added "${selectedProduct.name} (${ml}ml Custom Decant)" to order.`);
      setCustomMlInput("");
      return;
    }

    if (itemPrice <= 0) {
      toast.error("Please set a valid selling price greater than 0.");
      return;
    }
    if (itemQty < 1) {
      toast.error("Quantity must be at least 1.");
      return;
    }
    const availableStock = getAvailableStock(selectedProduct, selectedVariant);
    if (availableStock <= 0) {
      toast.error("Selected product/variant is out of stock.");
      return;
    }

    runFlyAnimation({
      name: selectedProduct.name,
      imageUrl: selectedProduct.images?.[0],
      label: selectedVariant ? `${selectedVariant.ml}ml` : undefined,
      price: itemPrice,
    });
    flashAdded(
      selectedVariant ? `${selectedProduct.id}_${selectedVariant.id}` : selectedProduct.id
    );

    onAdd({
      product: selectedProduct,
      variant: selectedVariant,
      quantity: itemQty,
      sellingPrice: itemPrice,
    });

    const displayName = selectedVariant
      ? `${selectedProduct.name} (${selectedVariant.ml}ml)`
      : selectedProduct.name;
    toast.success(`Added "${displayName}" to order.`);
    setItemQty(1);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        ref={dialogRef}
        className="bg-white rounded-[4px] shadow-2xl w-full max-w-5xl h-[86vh] flex flex-col overflow-hidden border border-neutral-200 relative"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-[4px] bg-neutral-900 text-white flex items-center justify-center">
              <PackagePlus className="size-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Add Products to Order</h2>
              <p className="text-xs text-neutral-400">
                Search, select variant, configure selling price, and add items.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-[4px] border border-neutral-200 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          {/* LEFT PANEL */}
          <div className="lg:w-[52%] border-r border-neutral-200/80 flex flex-col overflow-hidden bg-white">
            <div className="p-4 border-b border-neutral-100 bg-white shrink-0">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search perfume by name, brand, or notes..."
                  value={searchQuery}
                  onFocus={() => {
                    if (selectedProduct) {
                      setSelectedProduct(null);
                      setSelectedVariant(null);
                    }
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (selectedProduct) {
                      setSelectedProduct(null);
                      setSelectedVariant(null);
                    }
                  }}
                  className="w-full h-10 pl-10 pr-9 bg-neutral-50/70 border border-neutral-200 rounded-[4px] text-sm text-neutral-900 focus:bg-white focus:border-neutral-900 focus:outline-none transition-all placeholder:text-neutral-400"
                />
                {searchLoading ? (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-neutral-400" />
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                      setSelectedProduct(null);
                      setSelectedVariant(null);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {selectedProduct ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-200">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      setSelectedVariant(null);
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 mb-1 cursor-pointer"
                  >
                    <ArrowLeft className="size-3.5" /> Back to search results
                  </button>

                  <div className="flex items-center gap-3 p-3 rounded-[4px] bg-neutral-50 border border-neutral-200/80">
                    {selectedProduct.images && selectedProduct.images[0] ? (
                      <img
                        src={resolveImageUrl(selectedProduct.images[0])}
                        alt={selectedProduct.name}
                        className="size-14 object-cover rounded-[4px] border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <div className="size-14 bg-neutral-150 rounded-[4px] flex items-center justify-center shrink-0">
                        <ShoppingBag className="size-6 text-neutral-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-neutral-900 truncate">
                        {selectedProduct.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 mt-0.5">
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold border",
                            selectedProductInStock
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          )}
                        >
                          {selectedProductInStock ? "In stock" : "Out of stock"}
                        </span>
                        <span>
                          {Number(selectedProduct.stock) || 0} full bottle
                          {Number(selectedProduct.stock) === 1 ? "" : "s"}
                        </span>
                        {Number(selectedProduct.remainingMl) > 0 && (
                          <span className="text-blue-600 font-semibold">
                            • {Math.round(Number(selectedProduct.remainingMl))} ML liquid available
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-neutral-800 mt-0.5">
                        Default Price: ৳{parsePrice(selectedProduct.sellingPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                      Select Variant <span className="text-red-500">*</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {selectedProduct.variants?.map((v) => {
                        const isSelected = !isCustomMl && selectedVariant?.id === v.id;
                        const availableStock = getAvailableStock(selectedProduct, v);
                        const isOutOfStock = availableStock <= 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => handleSelectVariant(v)}
                            className={cn(
                              "px-3 py-2 rounded-[4px] text-left border transition-all text-xs font-semibold cursor-pointer",
                              isSelected
                                ? "bg-neutral-900 text-white border-neutral-900 shadow-2xs"
                                : isOutOfStock
                                ? "bg-neutral-100 text-neutral-400 border-neutral-200 line-through opacity-50 cursor-not-allowed"
                                : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900"
                            )}
                          >
                            <div className="font-bold">
                              {v.ml}ml {v.type === "DECANT" ? "Decant" : "Full"}
                            </div>
                            <div
                              className={cn(
                                "text-[10px] mt-0.5",
                                isSelected ? "text-neutral-300" : "text-neutral-500"
                              )}
                            >
                              ৳{parsePrice((v as any).sellingPrice)} •{" "}
                              {availableStock > 0 ? `${availableStock} in stock` : "Out of stock"}
                            </div>
                          </button>
                        );
                      })}

                      {/* Custom Decant ML tile */}
                      <button
                        type="button"
                        onClick={handleSelectCustomMl}
                        className={cn(
                          "px-3 py-2 rounded-[4px] text-left border transition-all text-xs font-semibold cursor-pointer",
                          isCustomMl
                            ? "bg-neutral-900 text-white border-neutral-900 shadow-2xs"
                            : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900"
                        )}
                      >
                        <div className="font-bold flex items-center gap-1">
                          <Beaker className="size-3" /> Custom ML
                        </div>
                        <div
                          className={cn(
                            "text-[10px] mt-0.5",
                            isCustomMl ? "text-neutral-300" : "text-neutral-500"
                          )}
                        >
                          Manual decant amount
                        </div>
                      </button>
                    </div>
                  </div>

                  {isCustomMl && (
                    <div className="space-y-2 p-3 rounded-[4px] bg-purple-50/60 border border-purple-200">
                      <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                        Custom Decant Amount (ML) <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="number"
                        min="1"
                        step="0.1"
                        placeholder="e.g. 37"
                        value={customMlInput}
                        onChange={(e) => setCustomMlInput(e.target.value)}
                        className="h-9 text-sm font-bold bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px]"
                      />
                      {lotsLoading ? (
                        <p className="text-[11px] text-neutral-400 flex items-center gap-1">
                          <Loader2 className="size-3 animate-spin" /> Loading active lots...
                        </p>
                      ) : customMlPreview ? (
                        customMlPreview.insufficient ? (
                          <p className="text-[11px] font-semibold text-red-600">
                            Not enough stock in active/queued lots — short by{" "}
                            {customMlPreview.shortBy.toFixed(1)}ml.
                          </p>
                        ) : (
                          <p className="text-[11px] font-semibold text-purple-700">
                            Est. buying cost: ৳{customMlPreview.totalCost.toFixed(2)} (৳
                            {customMlPreview.costPerMl.toFixed(4)}/ml across{" "}
                            {customMlPreview.lotsUsed.length} lot
                            {customMlPreview.lotsUsed.length !== 1 ? "s" : ""})
                          </p>
                        )
                      ) : (
                        <p className="text-[11px] text-neutral-400">
                          Enter an ml amount to see the estimated buying cost.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                        Quantity
                      </label>
                      <div className="flex items-center border border-neutral-200 rounded-[4px] bg-white overflow-hidden shadow-2xs h-10">
                        <button
                          type="button"
                          onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                          className="px-3 h-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={itemQty}
                          onChange={(e) => setItemQty(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full text-center text-sm font-bold text-neutral-900 border-0 focus:ring-0 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (isCustomMl) {
                              setItemQty((q) => q + 1);
                              return;
                            }
                            const maxAvail = getAvailableStock(selectedProduct, selectedVariant);
                            setItemQty((q) => (maxAvail > 0 ? Math.min(q + 1, maxAvail) : q + 1));
                          }}
                          className="px-3 h-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                        Selling Price (৳)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                          ৳
                        </span>
                        <Input
                          type="number"
                          min="0"
                          onWheel={(e) => e.currentTarget.blur()}
                          value={itemPrice || ""}
                          onChange={(e) => setItemPrice(Number(e.target.value) || 0)}
                          className="pl-7 h-10 text-sm font-bold bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px] shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3">
                    <Button
                      ref={addButtonRef}
                      type="button"
                      onClick={handleAdd}
                      disabled={
                        itemPrice <= 0 ||
                        itemQty < 1 ||
                        (isCustomMl
                          ? !customMlInput || Number(customMlInput) <= 0 || !!customMlPreview?.insufficient
                          : !!(selectedProduct.variants && selectedProduct.variants.length > 0 && !selectedVariant))
                      }
                      className="w-full h-11 bg-neutral-900 hover:bg-black text-white rounded-[4px] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      <Plus className="size-4" /> Add to Order Items
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between pb-1 text-xs font-semibold text-neutral-500">
                    <span>
                      {searchQuery.trim()
                        ? `Search Results (${searchResults.length})`
                        : `All Available Products (${searchResults.length})`}
                    </span>
                    {searchLoading && (
                      <span className="flex items-center gap-1 text-[11px] text-neutral-400">
                        <Loader2 className="size-3 animate-spin" /> Loading...
                      </span>
                    )}
                  </div>

                  {searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleSelectProduct(product)}
                        className="flex items-center justify-between p-3 rounded-[4px] border border-neutral-200/70 hover:border-neutral-900 bg-white hover:bg-neutral-50/50 transition-all cursor-pointer group shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {product.images && product.images[0] ? (
                            <img
                              src={resolveImageUrl(product.images[0])}
                              alt={product.name}
                              className="size-11 object-cover rounded-[4px] border border-neutral-100 shrink-0"
                            />
                          ) : (
                            <div className="size-11 bg-neutral-100 rounded-[4px] flex items-center justify-center shrink-0">
                              <ShoppingBag className="size-4 text-neutral-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-neutral-900 truncate group-hover:text-black">
                              {product.name}
                            </h4>
                            <p className="text-[11px] text-neutral-500 mt-0.5">
                              <span
                                className={cn(
                                  "font-semibold",
                                  isProductInStock(product)
                                    ? "text-emerald-600"
                                    : "text-red-600"
                                )}
                              >
                                {isProductInStock(product) ? "In stock" : "Out of stock"}
                              </span>
                              {product.variants && product.variants.length > 0 && (
                                <span className="ml-1.5">
                                  • {product.variants.length} variant
                                  {product.variants.length > 1 ? "s" : ""}
                                </span>
                              )}
                              {Number(product.remainingMl) > 0 && (
                                <span className="ml-1.5 text-blue-600 font-medium">
                                  • {Math.round(Number(product.remainingMl))} ML liquid
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 ml-3">
                          <span className="text-xs font-bold text-neutral-900">
                            ৳{parsePrice(product.sellingPrice)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-[11px] font-semibold rounded-[4px] border-neutral-200 group-hover:border-neutral-900 group-hover:bg-neutral-900 group-hover:text-white transition-colors"
                          >
                            Select
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : searchLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center text-neutral-400">
                      <Loader2 className="size-6 animate-spin mb-2" />
                      <p className="text-xs font-medium">Loading products...</p>
                    </div>
                  ) : searchQuery.trim() ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <p className="text-sm font-semibold text-neutral-600">
                        No products found for &ldquo;{searchQuery}&rdquo;
                      </p>
                      <p className="text-xs text-neutral-400 mt-1">
                        Try searching with a different perfume name or keyword.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="size-12 rounded-[4px] bg-neutral-100 flex items-center justify-center text-neutral-400 mb-3">
                        <ShoppingBag className="size-5" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-800">No Products Available</p>
                      <p className="text-xs text-neutral-400 max-w-xs mt-1">
                        Add products in the catalog to select them for orders.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div
            ref={rightPanelRef}
            className="lg:w-[48%] bg-neutral-50/70 flex flex-col overflow-hidden relative"
          >
            <div className="p-4 border-b border-neutral-200/80 bg-neutral-50/90 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                  Items in Order
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-neutral-900 text-white rounded-[4px]">
                  {items.length}
                </span>
              </div>
              <span className="text-xs text-neutral-500 font-semibold">
                Subtotal: ৳{subtotal.toFixed(2)}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <ShoppingBag className="size-10 text-neutral-300 stroke-[1.5] mb-2" />
                  <p className="text-sm font-semibold text-neutral-600">No items added yet</p>
                  <p className="text-xs text-neutral-400 max-w-xs mt-1">
                    Search and configure products on the left side to add them here.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const lineTotal = item.price * item.quantity;
                  const isJustAdded = justAddedKey === item.key;
                  return (
                    <div
                      key={item.key}
                      style={{
                        animation: isJustAdded
                          ? "slideInRight 320ms cubic-bezier(0.16, 1, 0.3, 1), highlightFade 900ms ease-out"
                          : undefined,
                      }}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-[4px] border bg-white shadow-2xs transition-all gap-2",
                        isJustAdded
                          ? "border-emerald-400 bg-emerald-50/70"
                          : "border-neutral-200/80"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.imageUrl ? (
                          <img
                            src={resolveImageUrl(item.imageUrl)}
                            alt={item.name}
                            className="size-10 object-cover rounded-[4px] border border-neutral-100 shrink-0"
                          />
                        ) : (
                          <div className="size-10 bg-neutral-100 rounded-[4px] flex items-center justify-center shrink-0">
                            <ShoppingBag className="size-4 text-neutral-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-neutral-900 truncate" title={item.name}>
                            {item.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {item.variantLabel && (
                              <span className="px-1.5 py-0.2 bg-neutral-100 rounded-[4px] text-[9px] font-bold text-neutral-600">
                                {item.variantLabel}
                              </span>
                            )}
                            <span className="text-[11px] text-neutral-500 font-medium">
                              ৳{item.price} × {item.quantity}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold text-neutral-900 tabular-nums">
                          ৳{lineTotal.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          className="text-neutral-300 hover:text-red-500 p-1 rounded-[4px] hover:bg-red-50 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-neutral-200/80 bg-white shrink-0 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">
                  Selected Total
                </p>
                <p className="text-sm font-bold text-neutral-900 tabular-nums">
                  ৳{subtotal.toFixed(2)}
                </p>
              </div>
              <span className="text-xs text-neutral-500">
                {items.length} product{items.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-200/80 bg-white flex items-center justify-between shrink-0">
          <p className="text-xs text-neutral-500 hidden sm:block">
            Items configured here will sync directly to your manual order form.
          </p>
          <div className="flex items-center gap-3 ml-auto">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-10 px-4 rounded-[4px] text-xs font-semibold border-neutral-200 hover:bg-neutral-100"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={onClose}
              className="h-10 px-6 rounded-[4px] bg-neutral-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all"
            >
              Confirm Order Items
            </Button>
          </div>
        </div>

        {/* Ghost element that flies from the Add button into the items panel.
            Positioned absolute inside the dialog so the modal never shifts. */}
        {flyAnimating && flyCoords && flyingItem && (
          <div
            style={
              {
                position: "absolute",
                top: flyCoords.top,
                left: flyCoords.left,
                width: Math.min(flyCoords.width, 260),
                zIndex: 60,
                pointerEvents: "none",
                "--fly-dx": `${flyCoords.deltaX}px`,
                "--fly-dy": `${flyCoords.deltaY}px`,
              } as React.CSSProperties
            }
            className="animate-bird-flight bg-white rounded-[4px] border border-neutral-300 shadow-2xl p-2.5 flex items-center gap-2.5 pointer-events-none"
          >
            {flyingItem.imageUrl ? (
              <img
                src={resolveImageUrl(flyingItem.imageUrl)}
                alt={flyingItem.name}
                className="size-8 rounded-[4px] object-cover border border-neutral-100 shrink-0"
              />
            ) : (
              <div className="size-8 bg-neutral-100 rounded-[4px] flex items-center justify-center shrink-0">
                <ShoppingBag className="size-4 text-neutral-400" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-neutral-900 truncate">{flyingItem.name}</p>
              {flyingItem.label && (
                <p className="text-[10px] text-neutral-500 font-semibold">{flyingItem.label}</p>
              )}
            </div>
            <span className="text-xs font-bold text-neutral-900 shrink-0">
              ৳{flyingItem.price}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
