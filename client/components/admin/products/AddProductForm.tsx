"use client";

import { type Brand } from "@/actions/brands";
import { type Category } from "@/actions/categories";
import { type DecantConfig } from "@/actions/decant-configs";
import { type FragranceAttributesData } from "@/actions/fragrance-attributes";
import {
  getProductLotsAction,
  mergeLotItemAction,
  setActiveLotItemAction,
  type ProductLotItem,
} from "@/actions/lots";
import {
  createProductAction,
  getProductAction,
  updateProductAction,
  type Product,
} from "@/actions/products";
import { FormField } from "@/components/common/form/FormField";
import { SectionHeader } from "@/components/common/form/SectionHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  BarChart2,
  DollarSign,
  Droplet,
  GitMerge,
  ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RichTextEditor } from "./RichTextEditor";

export function parsePrismaDecimal(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  if (typeof val === "object") {
    if (typeof val.toNumber === "function") {
      return val.toNumber();
    }
    if (
      val.d &&
      Array.isArray(val.d) &&
      val.e !== undefined &&
      val.s !== undefined
    ) {
      const sign = val.s;
      const exponent = val.e;
      let digitsStr = String(val.d[0]);
      for (let i = 1; i < val.d.length; i++) {
        digitsStr += String(val.d[i]).padStart(7, "0");
      }
      const num = parseFloat(digitsStr);
      if (isNaN(num)) return 0;
      return (
        sign *
        (num / Math.pow(10, digitsStr.length - 1)) *
        Math.pow(10, exponent)
      );
    }
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * PreviewVariant — used exclusively in the Generate Variants modal.
 * Size variants are strictly DECANTS ONLY (Full presentation is configured in Pricing section).
 */
interface PreviewVariant {
  rowId: string;
  ml: number | string;
  type: "DECANT";
  bottlePrice: number | string;
  profitMargin: number | string;
  buyingPrice: number;
  regularPrice: number | string;
  sellingPrice: number;
}

/**
 * LocalVariant — Size Variants table state + backend payload source.
 * Size variants are strictly DECANTS ONLY.
 */
interface LocalVariant {
  ml: number;
  type: "DECANT";
  buyingPrice: number;
  regularPrice: number;
  sellingPrice: number;
  stock: number;
  bottlePrice: number;
  profitMargin: number;
}

// ---------------------------------------------------------------------------
// Price calculation helpers
// ---------------------------------------------------------------------------

/**
 * FORMULA FOR DECANTS:
 *    juiceCost    = juiceCostPerMl × ml
 *    buyingPrice  = juiceCost + bottlePrice
 *    sellingPrice = juiceCost + (juiceCost × profitMargin / 100) + bottlePrice
 *    regularPrice = round(sellingPrice × 1.15)
 *
 *  Profit margin is applied strictly to perfume juice cost — never to empty bottlePrice.
 */
function recalcPreviewRow(
  row: PreviewVariant,
  juiceCostPerMl: number,
): PreviewVariant {
  const ml = Number(row.ml) || 0;
  const bottlePrice = Number(row.bottlePrice) || 0;
  const profitMargin = Number(row.profitMargin) || 0;

  const juiceCost = juiceCostPerMl * ml;
  const buyingPrice = Math.ceil(juiceCost + bottlePrice);
  const sellingPrice = Math.ceil(
    juiceCost + (juiceCost * profitMargin) / 100 + bottlePrice,
  );
  const regularPrice = Math.ceil(sellingPrice * 1.15);
  return { ...row, buyingPrice, sellingPrice, regularPrice };
}

function recalcLocalVariant(
  v: LocalVariant,
  juiceCostPerMl: number,
): LocalVariant {
  const ml = v.ml || 0;
  const bottlePrice = v.bottlePrice || 0;
  const profitMargin = v.profitMargin || 0;

  const juiceCost = juiceCostPerMl * ml;
  const buyingPrice = Math.ceil(juiceCost + bottlePrice);
  const sellingPrice = Math.ceil(
    juiceCost + (juiceCost * profitMargin) / 100 + bottlePrice,
  );
  const regularPrice = Math.ceil(sellingPrice * 1.15);
  return { ...v, buyingPrice, sellingPrice, regularPrice };
}

// ---------------------------------------------------------------------------
// Bottle price resolver
// ---------------------------------------------------------------------------
/**
 * Given a target ml and the list of active decant configs, finds the best
 * matching bottle price using this priority:
 *   1. Exact match (config.ml === targetMl)
 *   2. Nearest lower  (largest config.ml that is still < targetMl)
 *   3. Nearest higher (smallest config.ml that is still > targetMl)
 *
 * Returns null if decantConfigs is empty.
 * Only considers configs where isActive === true.
 */
function resolveBottlePrice(
  targetMl: number,
  decantConfigs: DecantConfig[],
): number | null {
  const active = decantConfigs.filter((c) => c.isActive);
  if (active.length === 0) return null;

  // 1. Exact match
  const exact = active.find((c) => c.ml === targetMl);
  if (exact) return Number(exact.bottlePrice);

  // 2. Nearest lower (largest ml that is < targetMl)
  const lowers = active.filter((c) => c.ml < targetMl);
  if (lowers.length > 0) {
    const nearest = lowers.reduce((best, c) => (c.ml > best.ml ? c : best));
    return Number(nearest.bottlePrice);
  }

  // 3. Nearest higher (smallest ml that is > targetMl)
  const uppers = active.filter((c) => c.ml > targetMl);
  if (uppers.length > 0) {
    const nearest = uppers.reduce((best, c) => (c.ml < best.ml ? c : best));
    return Number(nearest.bottlePrice);
  }

  return null;
}

// Option sets
const UNIT_OPTIONS = [
  { value: "PCS", label: "Pieces (PCS)" },
  { value: "KG", label: "Kilograms (KG)" },
  { value: "G", label: "Grams (G)" },
  { value: "DOZEN", label: "Dozen" },
] as const;

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft — hidden from store" },
  { value: "ACTIVE", label: "Active — visible in store" },
  { value: "POPULAR", label: "Popular — visible & featured" },
  { value: "STOCK_OUT", label: "Stock Out — out of stock" },
] as const;

const BADGE_OPTIONS = [
  { value: "NONE", label: "No Badge" },
  { value: "NEW_ARRIVAL", label: "New Arrival" },
  { value: "BEST_SELLING", label: "Best Selling" },
] as const;

interface MediaItem {
  id: string;
  url: string;
  file?: File;
}

interface InitialFormState {
  name: string;
  slug: string;
  categoryId: string;
  subCategoryId: string;
  description: string;
  shortDescription: string;
  tags: string[];
  buyingPrice: string;
  sellingPrice: string;
  regularPrice: string;
  discountRate: string;
  profitMargin: string;
  stock: string;
  unit: "KG" | "G" | "DOZEN" | "PCS";
  mediaItems: MediaItem[];
  status: "ACTIVE" | "POPULAR" | "DRAFT" | "STOCK_OUT";
  badge: "BEST_SELLING" | "NEW_ARRIVAL" | "NONE";
  isFeatured: boolean;
  metaTitle: string;
  metaDescription: string;
  seasons: string[];
  occasions: string[];
  scentProfile: string[];
  concentration: string;
  brandId: string;
  genders: string[];
  remainingMl: number;
  totalMlPurchased: number;
  totalMlSold: number;
  activeLotItemId: string | null;
  productLots: ProductLotItem[];
  fullBottleMl: string;
  sellFullBottle: boolean;
  variants: LocalVariant[];
}

/**
 * Derives the entire edit-mode initial form state in one pass from the
 * server-fetched product/decant-configs/lots (already resolved by page.tsx,
 * no network calls here). Kept as a pure function so it can be used as a
 * lazy `useState` initializer — the form renders fully populated on the
 * very first client render instead of showing an empty form and then
 * filling in after a client-side fetch waterfall.
 */
function computeInitialFormState(
  p: Product,
  decantConfigs: DecantConfig[],
  lots: ProductLotItem[],
): InitialFormState {
  const parsedRemaining = parsePrismaDecimal((p as any).remainingMl);
  const parsedPurchased = parsePrismaDecimal((p as any).totalMlPurchased);
  const parsedSold = parsePrismaDecimal((p as any).totalMlSold);

  let profitMargin: string;
  if (
    p.profitMargin !== undefined &&
    p.profitMargin !== null &&
    Number(p.profitMargin) !== 0
  ) {
    profitMargin = String(p.profitMargin);
  } else if (
    p.buyingPrice &&
    Number(p.buyingPrice) > 0 &&
    p.sellingPrice &&
    Number(p.sellingPrice) > 0
  ) {
    const b = Number(p.buyingPrice);
    const s = Number(p.sellingPrice);
    const m = Math.round(((s - b) / b) * 10000) / 100;
    profitMargin = Number.isInteger(m) ? String(m) : m.toFixed(2);
  } else if (p.profitMargin !== undefined && p.profitMargin !== null) {
    profitMargin = String(p.profitMargin);
  } else {
    profitMargin = "";
  }

  // Resolve lots: remaining/purchased ml, active lot's bottle size
  let remainingMl = parsedRemaining;
  let totalMlPurchased = parsedPurchased;
  let fullBottleMl = "100";
  const activeItem = lots.find((item) => item.id === p.activeLotItemId);
  if (activeItem?.bottleSizeMl) {
    fullBottleMl = String(activeItem.bottleSizeMl);
  }
  // The product's own stored bottle size (once set) is authoritative over the
  // active-lot guess above — it's the only value that survives for decant-only
  // products that never generate a FULL variant.
  if (p.fullBottleMl && Number(p.fullBottleMl) > 0) {
    fullBottleMl = String(p.fullBottleMl);
  }
  const availableLots = lots.filter(
    (l) => l.status === "ACTIVE" || l.status === "QUEUED",
  );
  const totalLotRemaining = availableLots.reduce(
    (sum, l) => sum + (Number(l.remainingMl) || 0),
    0,
  );
  const totalLotPurchased = lots.reduce(
    (sum, l) => sum + (Number(l.initialTotalMl) || 0),
    0,
  );
  if (totalLotRemaining > 0 || parsedRemaining === 0) {
    remainingMl = totalLotRemaining;
  }
  if (totalLotPurchased > 0 || parsedPurchased === 0) {
    totalMlPurchased = totalLotPurchased;
  }

  // Check if FULL variant exists
  const hasFull = p.variants?.some((v: any) => v.type === "FULL");
  const sellFullBottle =
    p.variants && p.variants.length > 0 ? Boolean(hasFull) : true;

  // Load Size Variants: Strictly DECANTS ONLY
  const prodRemainingMl = Number((p as any).remainingMl || 0);
  const variants: LocalVariant[] =
    p.variants
      ?.filter((v: any) => v.type === "DECANT")
      .map((v: any) => {
        const config = decantConfigs.find((c: any) => c.ml === v.ml);
        const bp =
          v.bottlePrice !== undefined &&
          v.bottlePrice !== null &&
          parsePrismaDecimal(v.bottlePrice) > 0
            ? parsePrismaDecimal(v.bottlePrice)
            : config
              ? Number(config.bottlePrice)
              : 0;
        const pm =
          v.profitMargin !== undefined &&
          v.profitMargin !== null &&
          parsePrismaDecimal(v.profitMargin) > 0
            ? parsePrismaDecimal(v.profitMargin)
            : config
              ? Number(config.profitMargin)
              : 0;

        const calculatedStock =
          v.stock !== undefined && v.stock !== null && v.stock > 0
            ? v.stock
            : prodRemainingMl > 0 && v.ml > 0
              ? Math.floor(prodRemainingMl / v.ml)
              : 0;

        return {
          ml: v.ml,
          type: "DECANT" as const,
          buyingPrice: v.buyingPrice
            ? Math.ceil(parsePrismaDecimal(v.buyingPrice))
            : 0,
          regularPrice: Math.ceil(parsePrismaDecimal(v.regularPrice)),
          sellingPrice: Math.ceil(parsePrismaDecimal(v.sellingPrice)),
          stock: calculatedStock,
          bottlePrice: bp,
          profitMargin: pm,
        };
      }) ?? [];

  return {
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    subCategoryId: p.subCategoryId ?? "",
    description: p.description,
    shortDescription: p.shortDescription ?? "",
    tags: p.tags ?? [],
    buyingPrice: p.buyingPrice ? String(p.buyingPrice) : "",
    sellingPrice: String(p.sellingPrice),
    regularPrice: String(p.regularPrice),
    discountRate: p.discountRate ? String(p.discountRate) : "",
    profitMargin,
    stock: String(p.stock),
    unit: p.unit ?? "PCS",
    mediaItems: (p.images ?? []).map((img, idx) => ({
      id: `remote-${idx}`,
      url: img,
    })),
    status: p.status,
    badge: p.badge ?? "NONE",
    isFeatured: p.isFeatured,
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    seasons: p.seasons ?? [],
    occasions: p.occasions ?? [],
    scentProfile: p.scentProfile ?? [],
    concentration: p.concentration ?? "",
    brandId: p.brandId ?? "",
    genders: p.gender ? p.gender.split(",").map((s: string) => s.trim()) : [],
    remainingMl,
    totalMlPurchased,
    totalMlSold: parsedSold,
    activeLotItemId: p.activeLotItemId || null,
    productLots: lots,
    fullBottleMl,
    sellFullBottle,
    variants,
  };
}

interface AddProductFormProps {
  productId?: string;
  initialCategories?: Category[];
  initialBrands?: Brand[];
  initialAttributesData?: FragranceAttributesData;
  initialDecantConfigs?: DecantConfig[];
  initialProduct?: Product | null;
  initialLots?: ProductLotItem[];
}

export function AddProductForm({
  productId,
  initialCategories = [],
  initialBrands = [],
  initialAttributesData,
  initialDecantConfigs = [],
  initialProduct = null,
  initialLots = [],
}: AddProductFormProps) {
  const router = useRouter();

  // Edit mode: derive the entire initial form state once from server-fetched
  // data (no client-side fetch waterfall). Stays `null` in "add" mode.
  const [initial] = useState<InitialFormState | null>(() =>
    productId && initialProduct
      ? computeInitialFormState(initialProduct, initialDecantConfigs, initialLots)
      : null,
  );

  // Basic Info States
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [subCategoryId, setSubCategoryId] = useState(initial?.subCategoryId ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState("");

  // Pricing States
  const [buyingPrice, setBuyingPrice] = useState(initial?.buyingPrice ?? "");
  const [sellingPrice, setSellingPrice] = useState(initial?.sellingPrice ?? "");
  const [regularPrice, setRegularPrice] = useState(initial?.regularPrice ?? "");
  const [discountRate, setDiscountRate] = useState(initial?.discountRate ?? "");
  const [profitMargin, setProfitMargin] = useState(initial?.profitMargin ?? "");

  // Inventory & Shipping States
  const [stock, setStock] = useState(initial?.stock ?? "");
  const [unit, setUnit] = useState<"KG" | "G" | "DOZEN" | "PCS">(initial?.unit ?? "PCS");

  // Media States
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(initial?.mediaItems ?? []);
  const [imageInput, setImageInput] = useState("");

  // Visibility & Badge States
  const [status, setStatus] = useState<
    "ACTIVE" | "POPULAR" | "DRAFT" | "STOCK_OUT"
  >(initial?.status ?? "ACTIVE");
  const [badge, setBadge] = useState<"BEST_SELLING" | "NEW_ARRIVAL" | "NONE">(
    initial?.badge ?? "NONE",
  );
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isStockOutModalOpen, setIsStockOutModalOpen] = useState(false);

  // SEO States
  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription ?? "");

  // Fragrance Attributes State
  const [attributesData, setAttributesData] = useState<FragranceAttributesData>(
    initialAttributesData ?? { seasons: [], occasions: [], scentProfiles: [] },
  );
  const [seasons, setSeasons] = useState<string[]>(initial?.seasons ?? []);
  const [occasions, setOccasions] = useState<string[]>(initial?.occasions ?? []);
  const [scentProfile, setScentProfile] = useState<string[]>(initial?.scentProfile ?? []);
  const [concentration, setConcentration] = useState(initial?.concentration ?? "");
  const [genders, setGenders] = useState<string[]>(initial?.genders ?? []);

  // Brand State
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [brandId, setBrandId] = useState(initial?.brandId ?? "");

  // Full Bottle ML & Decant Rules
  const [fullBottleMl, setFullBottleMl] = useState(initial?.fullBottleMl ?? "100");
  const [sellFullBottle, setSellFullBottle] = useState(initial?.sellFullBottle ?? true);
  const [decantConfigs, setDecantConfigs] = useState<DecantConfig[]>(initialDecantConfigs);

  // Generate Variants Preview Modal State
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [previewVariants, setPreviewVariants] = useState<PreviewVariant[]>([]);

  // Variants State (Decants Only)
  const [variants, setVariants] = useState<LocalVariant[]>(initial?.variants ?? []);

  // Product Lots & Liquid Inventory State
  const [productLots, setProductLots] = useState<ProductLotItem[]>(initial?.productLots ?? []);
  const [showConsumedLots, setShowConsumedLots] = useState(false);
  const [lotUpdatedNotice, setLotUpdatedNotice] = useState(false);
  const [remainingMl, setRemainingMl] = useState<number>(initial?.remainingMl ?? 0);
  const [totalMlPurchased, setTotalMlPurchased] = useState<number>(initial?.totalMlPurchased ?? 0);
  const [totalMlSold, setTotalMlSold] = useState<number>(initial?.totalMlSold ?? 0);
  const [activeLotItemId, setActiveLotItemId] = useState<string | null>(initial?.activeLotItemId ?? null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Merge Lot Modal State
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [mergeSourceItem, setMergeSourceItem] = useState<ProductLotItem | null>(
    null,
  );
  const [mergeTargetItemId, setMergeTargetItemId] = useState("");

  // API Lists and Loaders
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [saving, setSaving] = useState(false);

  // Edit mode: if the server-side product fetch failed, bounce back to the list
  useEffect(() => {
    if (productId && !initialProduct) {
      toast.error("Failed to load product details");
      router.push("/admin/products");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle Tags
  function addTag(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase();
      if (val && !tags.includes(val)) setTags((p) => [...p, val]);
      setTagInput("");
    }
  }

  function removeTag(t: string) {
    setTags((p) => p.filter((x) => x !== t));
  }

  // Handle Image URLs
  function addImageUrl() {
    const url = imageInput.trim();
    if (!url) return;
    if (mediaItems.some((item) => item.url === url)) {
      toast.error("Image URL is already added");
      return;
    }
    setMediaItems((prev) => [...prev, { id: `manual-${Date.now()}`, url }]);
    setImageInput("");
  }

  function removeMediaItem(id: string) {
    setMediaItems((prev) => {
      const itemToRemove = prev.find((item) => item.id === id);
      if (itemToRemove?.url.startsWith("blob:")) {
        URL.revokeObjectURL(itemToRemove.url);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  // Profit Margin & Pricing Calculation Handlers
  function handleProfitMarginChange(val: string) {
    setProfitMargin(val);
    const margin = parseFloat(val);
    const buy = parseFloat(buyingPrice);
    if (!isNaN(margin) && !isNaN(buy) && buy > 0) {
      const calculated = buy * (1 + margin / 100);
      const rounded = Math.round(calculated * 100) / 100;
      const finalSelling = Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(2);
      setSellingPrice(finalSelling);
      setRegularPrice(String(Math.round(rounded + 300)));
      setLotUpdatedNotice(false);
    }
  }

  function handleBuyingPriceChange(val: string) {
    setBuyingPrice(val);
    const buy = parseFloat(val);
    const margin = parseFloat(profitMargin);
    if (!isNaN(margin) && !isNaN(buy) && buy > 0) {
      const calculated = buy * (1 + margin / 100);
      const rounded = Math.round(calculated * 100) / 100;
      const finalSelling = Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(2);
      setSellingPrice(finalSelling);
      setRegularPrice(String(Math.round(rounded + 300)));
      setLotUpdatedNotice(false);
    } else if (!isNaN(buy) && buy > 0 && sellingPrice) {
      const sell = parseFloat(sellingPrice);
      if (!isNaN(sell) && sell > 0) {
        const m = ((sell - buy) / buy) * 100;
        const roundedMargin = Math.round(m * 100) / 100;
        setProfitMargin(
          Number.isInteger(roundedMargin)
            ? String(roundedMargin)
            : roundedMargin.toFixed(2),
        );
      }
    }
  }

  function handleSellingPriceChange(val: string) {
    setSellingPrice(val);
    setLotUpdatedNotice(false);
    const sell = parseFloat(val);
    if (!isNaN(sell) && sell > 0) {
      setRegularPrice(String(Math.round(sell + 300)));
    }
    const buy = parseFloat(buyingPrice);
    if (!isNaN(sell) && !isNaN(buy) && buy > 0) {
      const m = ((sell - buy) / buy) * 100;
      const roundedMargin = Math.round(m * 100) / 100;
      setProfitMargin(
        Number.isInteger(roundedMargin)
          ? String(roundedMargin)
          : roundedMargin.toFixed(2),
      );
    } else if (!val) {
      setProfitMargin("");
    }
  }

  // Set Active Lot
  async function handleSetActiveLot(lotItem: ProductLotItem) {
    const unitBuyingPrice = Number(lotItem.unitBuyingPrice) || 0;
    const bottleSizeMl = Number(lotItem.bottleSizeMl) || 100;

    // ONLY update Buying Price & bottle size! PRESERVE Selling Price, Regular Price, and Profit Margin!
    setBuyingPrice(String(unitBuyingPrice));
    setFullBottleMl(String(bottleSizeMl));
    setActiveLotItemId(lotItem.id);
    setLotUpdatedNotice(false);

    // ONLY update decant buying prices without touching selling price or profit margins
    syncDecantBuyingPricesOnly(unitBuyingPrice, bottleSizeMl);

    if (productId) {
      setActionLoadingId(lotItem.id);
      try {
        const res = await setActiveLotItemAction(productId, lotItem.id);
        if (res.success) {
          toast.success(
            `Lot #${lotItem.lotNumber || ""} set as active! Buying cost updated. Selling price unchanged.`,
          );
          // Refresh lots list
          const lotsRes = await getProductLotsAction(productId);
          const loadedLots: ProductLotItem[] = Array.isArray(lotsRes.data)
            ? lotsRes.data
            : Array.isArray((lotsRes.data as any)?.lots)
              ? (lotsRes.data as any).lots
              : [];
          if (lotsRes.success) {
            setProductLots(loadedLots);
            const availableLots = loadedLots.filter(
              (l) => l.status === "ACTIVE" || l.status === "QUEUED",
            );
            const totalLotRemaining = availableLots.reduce(
              (sum, l) => sum + (Number(l.remainingMl) || 0),
              0,
            );
            setRemainingMl(totalLotRemaining);
          }
        } else {
          toast.error(res.error || "Failed to set active lot");
        }
      } catch (err: any) {
        toast.error(err.message || "Failed to set active lot");
      } finally {
        setActionLoadingId(null);
      }
    } else {
      toast.success(
        `Lot #${lotItem.lotNumber || ""} selected! Buying cost updated. Selling price unchanged.`,
      );
    }
  }

  // Open Merge Modal
  function handleOpenMergeModal(item: ProductLotItem) {
    setMergeSourceItem(item);
    const otherLots = productLots.filter(
      (l) =>
        l.id !== item.id && l.status !== "CONSUMED" && l.status !== "PENDING",
    );
    setMergeTargetItemId(otherLots.length > 0 ? otherLots[0].id : "");
    setMergeModalOpen(true);
  }

  // Execute Merge
  async function handleExecuteMerge() {
    if (!mergeSourceItem || !mergeTargetItemId) {
      toast.error("Please select a target lot to merge into");
      return;
    }
    setActionLoadingId(mergeSourceItem.id);
    try {
      const res = await mergeLotItemAction(
        mergeSourceItem.id,
        mergeTargetItemId,
      );
      if (res.success) {
        toast.success(res.data?.message || "Successfully merged lots");
        setMergeModalOpen(false);
        setMergeSourceItem(null);
        if (productId) {
          const [lotsRes, prodRes] = await Promise.all([
            getProductLotsAction(productId),
            getProductAction(productId),
          ]);
          const loadedLots: ProductLotItem[] = Array.isArray(lotsRes.data)
            ? lotsRes.data
            : Array.isArray((lotsRes.data as any)?.lots)
              ? (lotsRes.data as any).lots
              : [];
          if (lotsRes.success) setProductLots(loadedLots);
          if (prodRes.success && prodRes.data) {
            setRemainingMl(Number(prodRes.data.remainingMl) || 0);
          }
        }
      } else {
        toast.error(res.error || "Failed to merge lots");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to merge lots");
    } finally {
      setActionLoadingId(null);
    }
  }

  // Automated Size Variants Generator - opens Preview Modal (Decants Only)
  function handleGenerateVariants() {
    const bPrice = parseFloat(buyingPrice);
    const bottleMl = parseInt(fullBottleMl, 10);

    if (isNaN(bPrice) || bPrice <= 0) {
      toast.error("Please enter a valid Buying Price in Pricing section");
      return;
    }
    if (isNaN(bottleMl) || bottleMl <= 0) {
      toast.error("Please enter a valid Full Bottle Size (ML)");
      return;
    }

    const safeConfigs = Array.isArray(decantConfigs) ? decantConfigs : [];
    const activeConfigs = safeConfigs.filter((c) => c.isActive);

    if (activeConfigs.length === 0) {
      toast.error("No active decant rules found in Decant Settings");
      return;
    }

    const juiceCostPerMl = bPrice / bottleMl;

    // Size variants are strictly DECANTS ONLY, sorted ascending by ml (round to top integer)
    const generatedDecants: PreviewVariant[] = activeConfigs
      .slice()
      .sort((a, b) => a.ml - b.ml)
      .map((config) => {
        const ml = config.ml;
        const bp = Number(config.bottlePrice) || 0;
        const pm = Number(config.profitMargin) || 0;
        const juiceCost = juiceCostPerMl * ml;
        const buyingPrice = Math.ceil(juiceCost + bp);
        const sellingPrice = Math.ceil(juiceCost + (juiceCost * pm) / 100 + bp);
        const regularPrice = Math.ceil(sellingPrice * 1.15);
        return {
          rowId: crypto.randomUUID(),
          ml,
          type: "DECANT" as const,
          bottlePrice: bp,
          profitMargin: pm,
          buyingPrice,
          regularPrice,
          sellingPrice,
        };
      });

    setPreviewVariants(generatedDecants);
    setVariantModalOpen(true);
  }

  // Core Sync Price helper — recalculates all decants based on buying price & bottle size (strictly round to top integer)
  function syncDecantPrices(
    bPrice: number,
    bottleMl: number,
    showToast = true,
  ) {
    if (isNaN(bPrice) || bPrice <= 0 || isNaN(bottleMl) || bottleMl <= 0) {
      return;
    }

    const juiceCostPerMl = bPrice / bottleMl;
    const safeConfigs = Array.isArray(decantConfigs) ? decantConfigs : [];

    if (variants.length === 0) {
      const activeConfigs = safeConfigs.filter((c) => c.isActive);
      if (activeConfigs.length > 0) {
        const newVars: LocalVariant[] = activeConfigs
          .slice()
          .sort((a, b) => a.ml - b.ml)
          .map((config) => {
            const ml = config.ml;
            const bp = Number(config.bottlePrice) || 0;
            const pm = Number(config.profitMargin) || 0;
            const juiceCost = juiceCostPerMl * ml;
            const buyingPrice = Math.ceil(juiceCost + bp);
            const sellingPrice = Math.ceil(
              juiceCost + (juiceCost * pm) / 100 + bp,
            );
            const regularPrice = Math.ceil(sellingPrice * 1.15);
            return {
              ml,
              type: "DECANT" as const,
              buyingPrice,
              sellingPrice,
              regularPrice,
              stock:
                remainingMl > 0 && ml > 0 ? Math.floor(remainingMl / ml) : 0,
              bottlePrice: bp,
              profitMargin: pm,
            };
          });
        setVariants(newVars);
        if (showToast)
          toast.success(
            `Generated & synced ${newVars.length} decant variants!`,
          );
      }
      return;
    }

    const updated = variants.map((v) => {
      const config = safeConfigs.find((c) => c.ml === v.ml);
      const bp = v.bottlePrice || (config ? Number(config.bottlePrice) : 0);
      const pm = v.profitMargin || (config ? Number(config.profitMargin) : 0);
      const juiceCost = juiceCostPerMl * v.ml;
      const buying = Math.ceil(juiceCost + bp);
      const selling = Math.ceil(juiceCost + (juiceCost * pm) / 100 + bp);
      const regular = Math.ceil(selling * 1.15);
      return {
        ...v,
        bottlePrice: bp,
        profitMargin: pm,
        buyingPrice: buying,
        sellingPrice: selling,
        regularPrice: regular,
        stock:
          v.stock !== undefined && v.stock !== null && v.stock > 0
            ? v.stock
            : remainingMl > 0 && v.ml > 0
              ? Math.floor(remainingMl / v.ml)
              : 0,
      };
    });

    setVariants(updated);
    if (showToast) {
      toast.success(
        `Synced ${updated.length} decants to ৳${bPrice} / ${bottleMl}ml (৳${Math.ceil(juiceCostPerMl * 100) / 100}/ml juice)`,
      );
    }
  }

  // Updates ONLY decant buying prices without touching customer-facing selling prices or profit margins
  function syncDecantBuyingPricesOnly(bPrice: number, bottleMl: number) {
    if (isNaN(bPrice) || bPrice <= 0 || isNaN(bottleMl) || bottleMl <= 0) {
      return;
    }

    const juiceCostPerMl = bPrice / bottleMl;
    const safeConfigs = Array.isArray(decantConfigs) ? decantConfigs : [];

    const updated = variants.map((v) => {
      const config = safeConfigs.find((c) => c.ml === v.ml);
      const bp = v.bottlePrice || (config ? Number(config.bottlePrice) : 0);
      const juiceCost = juiceCostPerMl * v.ml;
      const buying = Math.ceil(juiceCost + bp);

      return {
        ...v,
        bottlePrice: bp,
        buyingPrice: buying,
        stock:
          v.stock !== undefined && v.stock !== null && v.stock > 0
            ? v.stock
            : remainingMl > 0 && v.ml > 0
              ? Math.floor(remainingMl / v.ml)
              : 0,
      };
    });

    setVariants(updated);
  }

  // "Sync Price" button handler — explicitly recalculates selling prices based on current buying price & margins
  function handleSyncPrice() {
    const bPrice = parseFloat(buyingPrice);
    const bottleMl = parseInt(fullBottleMl, 10);

    if (isNaN(bPrice) || bPrice <= 0) {
      toast.error("Please enter a valid Buying Price in Pricing section");
      return;
    }
    if (isNaN(bottleMl) || bottleMl <= 0) {
      toast.error("Please enter a valid Full Bottle Size (ML)");
      return;
    }

    // Also update full bottle master selling price if margin is set
    const margin = parseFloat(profitMargin) || 0;
    if (margin > 0) {
      const calculated = bPrice * (1 + margin / 100);
      const rounded = Math.round(calculated * 100) / 100;
      const finalSelling = Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(2);
      setSellingPrice(finalSelling);
      setRegularPrice(String(Math.round(rounded + 300)));
    }

    syncDecantPrices(bPrice, bottleMl, true);
  }

  // Confirm variants — validate, dedupe, sort, apply
  function handleConfirmGeneratedVariants() {
    for (let idx = 0; idx < previewVariants.length; idx++) {
      const pv = previewVariants[idx];
      const ml = Number(pv.ml);
      const sp = Number(pv.sellingPrice);
      const rp = Number(pv.regularPrice);
      const label = `${ml}ml Decant`;

      if (!ml || ml <= 0 || isNaN(ml)) {
        toast.error(
          `Row ${idx + 1} (${label}): Size (ml) must be greater than 0.`,
        );
        return;
      }
      if (!sp || sp <= 0 || isNaN(sp)) {
        toast.error(
          `Row ${idx + 1} (${label}): Selling Price must be greater than 0.`,
        );
        return;
      }
      if (rp > 0 && sp > rp) {
        toast.error(
          `Row ${idx + 1} (${label}): Selling Price cannot exceed Regular Price.`,
        );
        return;
      }
    }

    // Duplicate check
    const seen = new Set<number>();
    for (let idx = 0; idx < previewVariants.length; idx++) {
      const pv = previewVariants[idx];
      const ml = Number(pv.ml);
      if (seen.has(ml)) {
        toast.error(`Duplicate size: ${ml}ml. Remove the duplicate.`);
        return;
      }
      seen.add(ml);
    }

    // Sort decants ascending by ml
    const sorted = [...previewVariants].sort(
      (a, b) => Number(a.ml) - Number(b.ml),
    );

    const updatedVariants: LocalVariant[] = sorted.map((pv) => {
      const existing = variants.find((v) => v.ml === Number(pv.ml));
      const calculatedStock =
        existing && existing.stock > 0
          ? existing.stock
          : remainingMl > 0 && Number(pv.ml) > 0
            ? Math.floor(remainingMl / Number(pv.ml))
            : 0;

      return {
        ml: Number(pv.ml) || 0,
        type: "DECANT" as const,
        buyingPrice: Number(pv.buyingPrice) || 0,
        regularPrice: Number(pv.regularPrice) || 0,
        sellingPrice: Number(pv.sellingPrice) || 0,
        stock: calculatedStock,
        bottlePrice: Number(pv.bottlePrice) || 0,
        profitMargin: Number(pv.profitMargin) || 0,
      };
    });

    setVariants(updatedVariants);
    setVariantModalOpen(false);
    toast.success(
      `Applied ${updatedVariants.length} decant variants to product!`,
    );
  }

  // Auto-fill slug from name if not in edit mode
  useEffect(() => {
    if (!productId && name) {
      const generatedSlug = name
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
      setSlug(generatedSlug);
    }
  }, [name, productId]);

  // Categories Categorization
  const parentCategories = categories.filter((c) => !c.parentId);
  const subCategories = categories.filter((c) => c.parentId === categoryId);

  // Shared juice-cost-per-ml (used by variants table recalc)
  const bPriceNum = parseFloat(buyingPrice) || 0;
  const bottleMlNum = parseInt(fullBottleMl, 10) || 100;
  const juiceCostPerMl = bottleMlNum > 0 ? bPriceNum / bottleMlNum : 0;

  // Submit Handler
  async function handleSubmit() {
    if (!name.trim()) return toast.error("Product Name is required");
    if (!categoryId) return toast.error("Category is required");
    const plainDesc = description.replace(/<[^>]*>/g, "").trim();
    if (!plainDesc) return toast.error("Description is required");
    if (!sellingPrice) return toast.error("Selling Price is required");

    const finalSellingPrice = parseFloat(sellingPrice);
    if (isNaN(finalSellingPrice) || finalSellingPrice <= 0) {
      return toast.error(
        "Please enter a valid Selling Price (must be greater than 0) before saving.",
      );
    }

    const finalRegularPrice =
      regularPrice && parseFloat(regularPrice) > 0
        ? parseFloat(regularPrice)
        : Math.round(finalSellingPrice + 300);

    setSaving(true);
    setLotUpdatedNotice(false);
    const toastId = toast.loading(
      productId ? "Updating product..." : "Publishing product...",
    );

    try {
      // 1. Prepare product images list
      const uploadedImages = mediaItems.map((item) => item.url);

      // Compute strictly full unopened bottles available
      const bottleSize = parseInt(fullBottleMl, 10) || 100;
      const fullBottlesAvailable =
        productLots.length > 0
          ? productLots
              .filter((l) => l.status === "ACTIVE" || l.status === "QUEUED")
              .reduce(
                (sum, item) =>
                  sum +
                  (item.bottleSizeMl > 0
                    ? Math.floor(
                        Number(item.remainingMl || 0) / item.bottleSizeMl,
                      )
                    : 0),
                0,
              )
          : remainingMl > 0 && bottleSize > 0
            ? Math.floor(remainingMl / bottleSize)
            : stock
              ? parseInt(stock, 10)
              : 0;

      // 2. Prepare payload with uploaded URLs
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        categoryId,
        subCategoryId: subCategoryId || undefined,
        description: description.trim(),
        shortDescription: shortDescription.trim() || undefined,
        tags,
        regularPrice: finalRegularPrice,
        sellingPrice: finalSellingPrice,
        buyingPrice: buyingPrice ? parseFloat(buyingPrice) : undefined,
        profitMargin: profitMargin ? parseFloat(profitMargin) : undefined,
        discountRate: discountRate ? parseFloat(discountRate) : undefined,
        stock: sellFullBottle ? fullBottlesAvailable : 0,
        fullBottleMl: bottleSize,
        unit,
        images: uploadedImages,
        status,
        badge: badge === "NONE" ? undefined : badge,
        isFeatured,
        metaTitle: metaTitle.trim() || undefined,
        metaDescription: metaDescription.trim() || undefined,
        seasons,
        occasions,
        scentProfile,
        concentration: concentration.trim() || undefined,
        gender: genders.length > 0 ? genders.join(", ") : undefined,
        brandId: brandId || undefined,
        variants: (() => {
          const decants = variants.map((v) => {
            const sP = Math.ceil(parsePrismaDecimal(v.sellingPrice));
            const rP =
              v.regularPrice !== undefined &&
              v.regularPrice !== null &&
              !isNaN(parsePrismaDecimal(v.regularPrice)) &&
              parsePrismaDecimal(v.regularPrice) > 0
                ? Math.ceil(parsePrismaDecimal(v.regularPrice))
                : sP;
            const bP =
              v.buyingPrice !== undefined &&
              v.buyingPrice !== null &&
              !isNaN(parsePrismaDecimal(v.buyingPrice))
                ? Math.ceil(parsePrismaDecimal(v.buyingPrice))
                : 0;

            const autoStock =
              v.stock !== undefined && v.stock !== null && v.stock > 0
                ? parseInt(v.stock as any, 10)
                : remainingMl > 0 && v.ml > 0
                  ? Math.floor(remainingMl / v.ml)
                  : 0;

            return {
              ml: parseInt(v.ml as any, 10) || 0,
              type: "DECANT" as const,
              buyingPrice: bP,
              regularPrice: rP,
              sellingPrice: sP,
              bottlePrice: parsePrismaDecimal(v.bottlePrice) || 0,
              profitMargin: parsePrismaDecimal(v.profitMargin) || 0,
              stock: autoStock,
            };
          });

          const result: Array<{
            ml: number;
            type: "FULL" | "DECANT";
            buyingPrice: number;
            regularPrice: number;
            sellingPrice: number;
            bottlePrice?: number;
            profitMargin?: number;
            stock: number;
          }> = [...decants];

          if (sellFullBottle) {
            result.unshift({
              ml: bottleSize,
              type: "FULL",
              buyingPrice: buyingPrice ? Math.ceil(parseFloat(buyingPrice)) : 0,
              regularPrice: finalRegularPrice,
              sellingPrice: finalSellingPrice,
              bottlePrice: 0,
              profitMargin: profitMargin ? parseFloat(profitMargin) : 0,
              stock: fullBottlesAvailable,
            });
          }

          return result.length > 0 ? result : undefined;
        })(),
      };

      // Client-side variants validation with clear field-specific messages
      if (payload.variants) {
        for (let idx = 0; idx < payload.variants.length; idx++) {
          const v = payload.variants[idx];
          if (v.ml <= 0 || isNaN(v.ml)) {
            toast.error(
              `Variant ${idx + 1}: "Size (ml)" is required. Please enter a valid size.`,
              { id: toastId },
            );
            setSaving(false);
            return;
          }
          if (v.sellingPrice <= 0 || isNaN(v.sellingPrice)) {
            toast.error(
              `Variant ${idx + 1}: "Selling Price" is required. Please enter a valid price.`,
              { id: toastId },
            );
            setSaving(false);
            return;
          }
          if (v.regularPrice > 0 && v.sellingPrice > v.regularPrice) {
            toast.error(
              `Variant ${idx + 1}: Selling Price cannot be greater than Regular Price.`,
              { id: toastId },
            );
            setSaving(false);
            return;
          }
        }
      }

      const res = productId
        ? await updateProductAction(productId, payload)
        : await createProductAction(payload);

      if (res.success) {
        toast.success(
          productId
            ? "Product updated successfully!"
            : "Product published successfully!",
          { id: toastId },
        );
        router.push("/admin/products");
      } else {
        toast.error(`Failed: ${res.error || "Unable to save product"}`, {
          id: toastId,
        });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "An unexpected error occurred", {
        id: toastId,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* page header - sticky top bar */}
      <div className="sticky top-0 z-30 -mt-6 -mx-6 px-6 pt-6 pb-4 bg-gray-100/95 backdrop-blur-md border-b border-neutral-200/80 shadow-2xs transition-all">
        <div className="flex items-center justify-between font-sans">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => router.back()}
              className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-8 w-8 rounded-md hover:bg-neutral-200 shrink-0"
              disabled={saving}
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
                {productId ? "Edit Product" : "Add Product"}
              </h1>
              <p className="text-sm font-sans text-neutral-500 mt-0.5">
                {productId
                  ? "Modify the product details below."
                  : "Fill in the details below to list a new product."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              className="flex items-center gap-1 cursor-pointer font-sans text-sm border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-700 h-8 rounded-md"
              disabled={saving}
            >
              <ArrowLeft className="w-4 h-4 text-neutral-500" />
              Discard
            </Button>

            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium h-8 px-3 rounded-md shadow-xs"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Upload className="w-4 h-4 text-white" />
              )}
              {productId ? "Save Changes" : "Publish Product"}
            </Button>
          </div>
        </div>
      </div>

      {/* two-column layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_500px] font-sans">
        {/* ── LEFT COLUMN ── */}
        <div className="space-y-5">
          {/* Basic Info */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={Package}
              title="Basic Information"
              description="Name, description and categorization"
            />
            <CardContent className="pt-5 space-y-4">
              <FormField label="Product Name" required>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                />
              </FormField>

              <FormField label="Short Description">
                <RichTextEditor
                  value={shortDescription}
                  onChange={setShortDescription}
                  placeholder="Brief summary of the product (visible in catalog cards)"
                  heightClass="min-h-[100px]"
                />
              </FormField>

              <FormField label="Full Description" required>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Describe the product — freshness, source, usage tips..."
                  heightClass="min-h-[200px]"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="Category" required>
                  <Select
                    value={categoryId}
                    onValueChange={(val) => {
                      setCategoryId(val);
                      setSubCategoryId(""); // reset subcategory on category change
                    }}
                  >
                    <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                      {parentCategories.map((c) => (
                        <SelectItem
                          key={c.id}
                          value={c.id}
                          className="cursor-pointer"
                        >
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Sub-category">
                  <Select
                    value={subCategoryId || "none"}
                    onValueChange={(val) =>
                      setSubCategoryId(val === "none" ? "" : val)
                    }
                    disabled={!categoryId}
                  >
                    <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900 disabled:bg-neutral-50 disabled:text-neutral-400">
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                      <SelectItem value="none" className="cursor-pointer">
                        None
                      </SelectItem>
                      {subCategories.map((c) => (
                        <SelectItem
                          key={c.id}
                          value={c.id}
                          className="cursor-pointer"
                        >
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="Brand" hint="The fragrance house or brand">
                  <Select
                    value={brandId || "none"}
                    onValueChange={(val) =>
                      setBrandId(val === "none" ? "" : val)
                    }
                  >
                    <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900">
                      <SelectValue placeholder="Select Brand (optional)" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                      <SelectItem
                        value="none"
                        className="cursor-pointer text-neutral-400"
                      >
                        No Brand
                      </SelectItem>
                      {brands.map((b) => (
                        <SelectItem
                          key={b.id}
                          value={b.id}
                          className="cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            {b.logoUrl && (
                              <img
                                src={b.logoUrl}
                                alt={b.name}
                                className="w-5 h-5 rounded-sm object-contain"
                              />
                            )}
                            {b.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField
                  label="Tags"
                  hint="Press Enter or comma to add a tag."
                >
                  <div className="min-h-9 w-full rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 flex flex-wrap gap-1.5 focus-within:border-neutral-900 focus-within:ring-0">
                    {tags.map((t) => (
                      <Badge
                        key={t}
                        className="gap-1 pr-1 text-sm font-sans font-medium bg-neutral-100 text-neutral-800 border-none shadow-none hover:bg-neutral-150"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTag(t)}
                          className="rounded-sm opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <X className="size-3 text-neutral-600" />
                        </button>
                      </Badge>
                    ))}
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={addTag}
                      placeholder={tags.length === 0 ? "Add tags..." : ""}
                      className="flex-1 min-w-20 bg-transparent text-sm font-sans text-neutral-855 outline-none placeholder:text-muted-foreground"
                    />
                  </div>
                </FormField>
              </div>
            </CardContent>
          </Card>

          {/* Fragrance Profile */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={Droplet}
              title="Fragrance Profile"
              description="Define seasons, occasions, and scent notes"
            />
            <CardContent className="pt-5 space-y-4 font-sans">
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Concentration">
                  <Select
                    value={concentration || "none"}
                    onValueChange={(val) =>
                      setConcentration(val === "none" ? "" : val)
                    }
                  >
                    <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900">
                      <SelectValue placeholder="Select Concentration" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                      <SelectItem
                        value="none"
                        className="cursor-pointer text-neutral-400"
                      >
                        No Concentration
                      </SelectItem>
                      <SelectItem
                        value="Parfum (Extrait de Parfum)"
                        className="cursor-pointer"
                      >
                        Parfum (Extrait de Parfum)
                      </SelectItem>
                      <SelectItem
                        value="Eau de Parfum (EDP)"
                        className="cursor-pointer"
                      >
                        Eau de Parfum (EDP)
                      </SelectItem>
                      <SelectItem
                        value="Eau de Toilette (EDT)"
                        className="cursor-pointer"
                      >
                        Eau de Toilette (EDT)
                      </SelectItem>
                      <SelectItem
                        value="Eau de Cologne (EDC)"
                        className="cursor-pointer"
                      >
                        Eau de Cologne (EDC)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
                <div className="space-y-3">
                  <Label className="font-semibold text-neutral-800 text-sm">
                    Gender
                  </Label>
                  <div className="flex flex-wrap gap-4 pt-1">
                    {["Unisex", "Men", "Women"].map((g) => (
                      <div key={g} className="flex items-center gap-2">
                        <Checkbox
                          id={`gender-${g}`}
                          checked={genders.includes(g)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setGenders((prev) => [...prev, g]);
                            } else {
                              setGenders((prev) => prev.filter((x) => x !== g));
                            }
                          }}
                          className="border-neutral-300 data-[state=checked]:bg-neutral-900 data-[state=checked]:border-neutral-900"
                        />
                        <Label
                          htmlFor={`gender-${g}`}
                          className="text-sm font-sans text-neutral-700 cursor-pointer"
                        >
                          {g}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="font-semibold text-neutral-800 text-sm">
                  Seasons
                </Label>
                <div className="flex flex-wrap gap-2">
                  {attributesData.seasons.map((s) => (
                    <Badge
                      key={s.id}
                      variant={seasons.includes(s.name) ? "default" : "outline"}
                      className={`cursor-pointer ${seasons.includes(s.name) ? "bg-neutral-900 text-white hover:bg-neutral-800" : "hover:bg-neutral-100 text-neutral-600 font-normal"} shadow-none border-neutral-200`}
                      onClick={() =>
                        setSeasons((prev) =>
                          prev.includes(s.name)
                            ? prev.filter((x) => x !== s.name)
                            : [...prev, s.name],
                        )
                      }
                    >
                      {s.name}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label className="font-semibold text-neutral-800 text-sm">
                  Occasions
                </Label>
                <div className="flex flex-wrap gap-2">
                  {attributesData.occasions.map((o) => (
                    <Badge
                      key={o.id}
                      variant={
                        occasions.includes(o.name) ? "default" : "outline"
                      }
                      className={`cursor-pointer ${occasions.includes(o.name) ? "bg-neutral-900 text-white hover:bg-neutral-800" : "hover:bg-neutral-100 text-neutral-600 font-normal"} shadow-none border-neutral-200`}
                      onClick={() =>
                        setOccasions((prev) =>
                          prev.includes(o.name)
                            ? prev.filter((x) => x !== o.name)
                            : [...prev, o.name],
                        )
                      }
                    >
                      {o.name}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label className="font-semibold text-neutral-800 text-sm">
                  Scent Profile
                </Label>
                <div className="flex flex-wrap gap-2">
                  {attributesData.scentProfiles.map((sp) => (
                    <Badge
                      key={sp.id}
                      variant={
                        scentProfile.includes(sp.name) ? "default" : "outline"
                      }
                      className={`cursor-pointer ${scentProfile.includes(sp.name) ? "bg-neutral-900 text-white hover:bg-neutral-800" : "hover:bg-neutral-100 text-neutral-600 font-normal"} shadow-none border-neutral-200`}
                      onClick={() =>
                        setScentProfile((prev) =>
                          prev.includes(sp.name)
                            ? prev.filter((x) => x !== sp.name)
                            : [...prev, sp.name],
                        )
                      }
                    >
                      {sp.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={DollarSign}
              title="Pricing & Bottle Size"
              description="Set cost, retail prices, and full bottle volume"
            />
            <CardContent className="pt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label="Buying Price"
                  hint="Your full presentation cost"
                >
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm select-none font-sans font-semibold">
                      ৳
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      value={buyingPrice}
                      onChange={(e) => handleBuyingPriceChange(e.target.value)}
                      placeholder="0.00"
                      className="pl-6 font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                    />
                  </div>
                </FormField>

                <FormField
                  label="Regular Price"
                  hint="Original retail price (optional, for discount display)"
                >
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm select-none font-sans font-semibold">
                      ৳
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      value={regularPrice}
                      onChange={(e) => setRegularPrice(e.target.value)}
                      placeholder="0.00"
                      className="pl-6 font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                    />
                  </div>
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label="Selling Price"
                  required
                  hint="Actual price checkout uses"
                >
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm select-none font-sans font-semibold">
                      ৳
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => handleSellingPriceChange(e.target.value)}
                      placeholder="0.00"
                      className={`pl-6 font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 ${
                        lotUpdatedNotice
                          ? "border-amber-400 bg-amber-50/20"
                          : ""
                      }`}
                    />
                  </div>
                  {lotUpdatedNotice && (
                    <span className="text-[11px] text-amber-700 font-medium mt-1 block">
                      Active lot updated. Please enter the new Selling Price to
                      save.
                    </span>
                  )}
                </FormField>

                <FormField
                  label="Discount Rate (%)"
                  hint="Percentage discount applied"
                >
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={discountRate}
                    onChange={(e) => setDiscountRate(e.target.value)}
                    placeholder="0"
                    className="font-sans text-neutral-855 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                  />
                </FormField>
              </div>

              {/* Full Bottle Volume ML & Profit Margin */}
              <div className="grid grid-cols-2 gap-4 pt-1 border-t border-neutral-100">
                <FormField label="Full Bottle Volume (ML)" required>
                  <div className="relative">
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={fullBottleMl}
                      onChange={(e) => setFullBottleMl(e.target.value)}
                      placeholder="100"
                      className="font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400 select-none">
                      ML
                    </span>
                  </div>
                </FormField>

                <FormField label="Profit Margin (%)">
                  <div className="relative">
                    <Input
                      type="number"
                      step="0.01"
                      value={profitMargin}
                      onChange={(e) => handleProfitMarginChange(e.target.value)}
                      placeholder="0.00"
                      className="font-sans text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400 select-none">
                      %
                    </span>
                  </div>
                </FormField>
              </div>

              {/* Sell Full Bottle Checkbox */}
              {(() => {
                const bottleSize = parseInt(fullBottleMl, 10) || 100;
                const fullBottlesAvailable =
                  productLots.length > 0
                    ? productLots
                        .filter(
                          (l) => l.status === "ACTIVE" || l.status === "QUEUED",
                        )
                        .reduce(
                          (sum, item) =>
                            sum +
                            (item.bottleSizeMl > 0
                              ? Math.floor(
                                  Number(item.remainingMl || 0) /
                                    item.bottleSizeMl,
                                )
                              : 0),
                          0,
                        )
                    : remainingMl > 0 && bottleSize > 0
                      ? Math.floor(remainingMl / bottleSize)
                      : stock
                        ? parseInt(stock, 10)
                        : 0;

                return (
                  <div className="pt-3 border-t border-neutral-100 flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="sellFullBottle"
                      checked={sellFullBottle}
                      onChange={(e) => setSellFullBottle(e.target.checked)}
                      className="mt-0.5 size-4 rounded border-neutral-300 text-neutral-900 focus:ring-0 cursor-pointer accent-neutral-900"
                    />
                    <label
                      htmlFor="sellFullBottle"
                      className="text-xs font-semibold text-neutral-800 cursor-pointer select-none"
                    >
                      Sell Full Bottle
                      <span
                        className={`block text-[11px] mt-0.5 font-medium ${
                          fullBottlesAvailable > 0
                            ? "text-emerald-700"
                            : "text-neutral-400"
                        }`}
                      >
                        {fullBottlesAvailable}{" "}
                        {fullBottlesAvailable === 1 ? "bottle" : "bottles"}{" "}
                        available
                      </span>
                    </label>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          {/* Size Variants — Strictly Decants Only */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 border-b border-neutral-100 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700">
                  <Layers className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-neutral-900 font-sans">
                    Decant Size Variants
                  </h3>
                  <p className="text-xs text-neutral-500 font-sans mt-0.5">
                    Decant volumes, bottle costs, profit margins, and retail
                    prices
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSyncPrice}
                  className="gap-1.5 cursor-pointer border-neutral-300 hover:bg-neutral-100 text-neutral-800 font-sans text-xs font-semibold h-8 px-3 rounded-[4px]"
                  title="Recalculate all decant variants based on current Buying Price and Full Bottle Size"
                >
                  <RefreshCw className="size-3.5 text-blue-600" />
                  Sync Price
                </Button>
                <Button
                  type="button"
                  onClick={handleGenerateVariants}
                  size="sm"
                  className="gap-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-sans text-xs font-semibold h-8 px-3 rounded-[4px] shadow-xs shrink-0"
                >
                  <Sparkles className="size-3.5 text-amber-300" />
                  Generate Variants
                </Button>
              </div>
            </div>
            <CardContent className="pt-4 space-y-4 font-sans">
              <div className="overflow-x-auto">
                <div className="border rounded-[4px] divide-y border-neutral-200 min-w-[780px]">
                  {/* Header: Size | Bottle (৳) | Buying (৳) | Profit % | Regular (৳) | Selling (৳) | Stock | × */}
                  <div className="grid grid-cols-[75px_95px_110px_90px_95px_95px_70px_36px] gap-1.5 px-3 py-2 bg-neutral-50 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                    <div>Size (ml)</div>
                    <div>Bottle (৳)</div>
                    <div>
                      Buying (৳)
                      <span className="block text-[9px] font-normal normal-case tracking-normal text-neutral-400">
                        (juice + bottle)
                      </span>
                    </div>
                    <div>Profit %</div>
                    <div>Regular (৳)</div>
                    <div>Selling (৳)</div>
                    <div>Stock</div>
                    <div />
                  </div>

                  {variants.map((v, i) => {
                    function updateVariantRow(
                      patch: Partial<LocalVariant>,
                      triggerRecalc = false,
                    ) {
                      setVariants((prev) => {
                        const updated = [...prev];
                        let next = { ...updated[i], ...patch };
                        if (triggerRecalc) {
                          next = recalcLocalVariant(next, juiceCostPerMl);
                        }
                        updated[i] = next;
                        return updated;
                      });
                    }

                    return (
                      <div
                        key={i}
                        className="grid grid-cols-[75px_95px_110px_90px_95px_95px_70px_36px] gap-1.5 px-3 py-2 items-center hover:bg-neutral-50/50 transition-colors"
                      >
                        {/* Size ml */}
                        <Input
                          type="number"
                          value={v.ml === 0 ? "" : v.ml}
                          onWheel={(e) => e.currentTarget.blur()}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || Number(val) >= 0) {
                              const newMl = val === "" ? 0 : parseInt(val, 10);
                              if (newMl > 0) {
                                const resolved = resolveBottlePrice(
                                  newMl,
                                  decantConfigs,
                                );
                                if (resolved !== null) {
                                  updateVariantRow(
                                    { ml: newMl, bottlePrice: resolved },
                                    true,
                                  );
                                } else {
                                  updateVariantRow({ ml: newMl }, true);
                                }
                              } else {
                                updateVariantRow({ ml: newMl }, true);
                              }
                            }
                          }}
                          onBlur={(e) => {
                            if (!e.target.value || Number(e.target.value) < 1)
                              updateVariantRow({ ml: 1 }, true);
                          }}
                          className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 px-2 rounded-[4px]"
                          placeholder="ml"
                        />

                        {/* Bottle Price */}
                        <Input
                          type="number"
                          value={!v.bottlePrice ? "" : v.bottlePrice}
                          onWheel={(e) => e.currentTarget.blur()}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || Number(val) >= 0)
                              updateVariantRow(
                                { bottlePrice: val === "" ? 0 : Number(val) },
                                true,
                              );
                          }}
                          onBlur={(e) => {
                            if (e.target.value === "")
                              updateVariantRow({ bottlePrice: 0 }, true);
                          }}
                          className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 rounded-[4px]"
                          placeholder="0"
                        />

                        {/* Buying Price — auto-computed, manually overridable */}
                        <div>
                          <Input
                            type="number"
                            value={v.buyingPrice === 0 ? "" : v.buyingPrice}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "" || Number(val) >= 0)
                                updateVariantRow({
                                  buyingPrice: val === "" ? 0 : Number(val),
                                });
                            }}
                            className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 bg-neutral-50/60 rounded-[4px]"
                            placeholder="auto"
                          />
                          {(v.ml > 0 || v.bottlePrice > 0) && (
                            <span className="block mt-0.5 text-[9px] font-sans text-neutral-400 leading-none">
                              ৳{Math.round(juiceCostPerMl * v.ml * 100) / 100} +
                              ৳{v.bottlePrice || 0}
                            </span>
                          )}
                        </div>

                        {/* Profit Margin */}
                        <div className="relative">
                          <Input
                            type="number"
                            value={!v.profitMargin ? "" : v.profitMargin}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "" || Number(val) >= 0)
                                updateVariantRow(
                                  {
                                    profitMargin: val === "" ? 0 : Number(val),
                                  },
                                  true,
                                );
                            }}
                            onBlur={(e) => {
                              if (e.target.value === "")
                                updateVariantRow({ profitMargin: 0 }, true);
                            }}
                            className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 pr-6 font-medium text-emerald-700 bg-emerald-50/40 rounded-[4px]"
                            placeholder="0"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600 select-none pointer-events-none">
                            %
                          </span>
                        </div>

                        {/* Regular Price — auto-computed, manually overridable */}
                        <Input
                          type="number"
                          value={v.regularPrice === 0 ? "" : v.regularPrice}
                          onWheel={(e) => e.currentTarget.blur()}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || Number(val) >= 0)
                              updateVariantRow({
                                regularPrice:
                                  val === "" ? 0 : Math.ceil(Number(val)),
                              });
                          }}
                          className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 text-neutral-500 rounded-[4px]"
                          placeholder="auto"
                        />

                        {/* Selling Price */}
                        <Input
                          type="number"
                          value={v.sellingPrice === 0 ? "" : v.sellingPrice}
                          onWheel={(e) => e.currentTarget.blur()}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || Number(val) >= 0)
                              updateVariantRow({
                                sellingPrice:
                                  val === "" ? 0 : Math.ceil(Number(val)),
                              });
                          }}
                          className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 font-medium text-neutral-900 rounded-[4px]"
                          placeholder="0"
                        />

                        {/* Stock */}
                        <div>
                          <Input
                            type="number"
                            value={
                              v.stock !== undefined &&
                              v.stock !== null &&
                              v.stock > 0
                                ? v.stock
                                : remainingMl > 0 && v.ml > 0
                                  ? Math.floor(remainingMl / v.ml)
                                  : ""
                            }
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "" || Number(val) >= 0)
                                updateVariantRow({
                                  stock: val === "" ? 0 : parseInt(val, 10),
                                });
                            }}
                            className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 rounded-[4px]"
                            placeholder={
                              remainingMl > 0 && v.ml > 0
                                ? String(Math.floor(remainingMl / v.ml))
                                : "0"
                            }
                          />
                          {remainingMl > 0 && v.ml > 0 && (
                            <span className="block mt-0.5 text-[9px] font-sans text-neutral-400 leading-none">
                              cap: {Math.floor(remainingMl / v.ml)}
                            </span>
                          )}
                        </div>

                        {/* Remove */}
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() =>
                              setVariants((prev) =>
                                prev.filter((_, idx) => idx !== i),
                              )
                            }
                            className="text-neutral-400 hover:text-red-500 p-1 rounded-[4px] cursor-pointer transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {variants.length === 0 && (
                    <div className="p-6 text-center text-sm font-sans text-neutral-500">
                      No decant variants added. Click &ldquo;Generate
                      Variants&rdquo; or add custom sizes below.
                    </div>
                  )}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      ml: 0,
                      type: "DECANT",
                      buyingPrice: 0,
                      regularPrice: 0,
                      sellingPrice: 0,
                      stock: 0,
                      bottlePrice: 0,
                      profitMargin: 0,
                    },
                  ])
                }
                className="w-full border-dashed border-neutral-300 text-neutral-700 bg-neutral-50 hover:bg-neutral-100 h-9 font-sans font-medium cursor-pointer rounded-[4px]"
              >
                <Plus className="h-4 w-4 mr-2 text-neutral-500" /> Add Custom
                Decant Size
              </Button>
            </CardContent>
          </Card>

          {/* Inventory & Liquid Lots */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={BarChart2}
              title="Inventory & Liquid Lots"
              description="Stock levels, live liquid ML tracking, and product purchase lot history"
            />
            <CardContent className="pt-5 space-y-6">
              {/* Liquid Tracking KPIs */}
              <div className="space-y-3 font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Droplet className="size-3.5 text-blue-600" />
                    Liquid Stock Tracking
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Master liquid pool for decanting
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Remaining ML */}
                  <div className="bg-neutral-50 p-3 rounded-[4px] border border-neutral-200">
                    <div className="text-[11px] text-neutral-500 font-medium">
                      Remaining Liquid
                    </div>
                    <div className="text-xl font-bold text-neutral-900 mt-1">
                      {remainingMl.toFixed(0)}{" "}
                      <span className="text-xs font-normal text-neutral-500">
                        ML
                      </span>
                    </div>
                    <div className="mt-1">
                      {remainingMl > 0 ? (
                        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-none text-[10px] font-semibold rounded-[4px] px-1.5 py-0">
                          IN STOCK
                        </Badge>
                      ) : (
                        <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-none text-[10px] font-semibold rounded-[4px] px-1.5 py-0">
                          OUT OF STOCK
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Per ML Price */}
                  <div className="bg-neutral-50 p-3 rounded-[4px] border border-neutral-200">
                    <div className="text-[11px] text-neutral-500 font-medium">
                      Per ML Price
                    </div>
                    {(() => {
                      const activeItem = productLots.find(
                        (i) =>
                          i.id === activeLotItemId || i.status === "ACTIVE",
                      );
                      const bottleSize = parseFloat(fullBottleMl) || 100;
                      const buyPrice = parseFloat(buyingPrice) || 0;
                      const costPerMl =
                        activeItem && Number(activeItem.costPerMl) > 0
                          ? Number(activeItem.costPerMl)
                          : bottleSize > 0 && buyPrice > 0
                            ? buyPrice / bottleSize
                            : 0;
                      return (
                        <>
                          <div className="text-xl font-bold text-neutral-900 mt-1">
                            ৳
                            {costPerMl > 0
                              ? Number.isInteger(costPerMl)
                                ? costPerMl
                                : costPerMl.toFixed(2)
                              : "0.00"}
                            <span className="text-xs font-normal text-neutral-500">
                              {" "}
                              /ML
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-500 mt-1 truncate">
                            {activeItem ? (
                              <span className="text-neutral-700 font-medium">
                                Active Lot #{activeItem.lotNumber || "ACTIVE"}
                              </span>
                            ) : (
                              <span>Calculated from bottle cost</span>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Bottles Count */}
                  <div className="bg-neutral-50 p-3 rounded-[4px] border border-neutral-200">
                    <div className="text-[11px] text-neutral-500 font-medium">
                      Bottles Count
                    </div>
                    {(() => {
                      const bottleSize = parseInt(fullBottleMl, 10) || 100;
                      const bottlesCount =
                        productLots.length > 0
                          ? productLots
                              .filter(
                                (l) =>
                                  l.status === "ACTIVE" ||
                                  l.status === "QUEUED",
                              )
                              .reduce(
                                (sum, item) =>
                                  sum +
                                  (item.bottleSizeMl > 0
                                    ? Math.floor(
                                        Number(item.remainingMl || 0) /
                                          item.bottleSizeMl,
                                      )
                                    : 0),
                                0,
                              )
                          : remainingMl > 0 && bottleSize > 0
                            ? Math.floor(remainingMl / bottleSize)
                            : 0;
                      return (
                        <>
                          <div className="text-xl font-bold text-neutral-900 mt-1">
                            {bottlesCount}{" "}
                            <span className="text-xs font-normal text-neutral-500">
                              Bottle{bottlesCount === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-500 mt-1">
                            {bottleSize} ML full bottle
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Product Purchase Lots Table */}
              {(() => {
                const visibleLots = showConsumedLots
                  ? productLots
                  : productLots.filter(
                      (item) =>
                        item.status === "ACTIVE" || item.status === "QUEUED",
                    );
                const consumedLotsCount = productLots.filter(
                  (item) =>
                    item.status === "CONSUMED" ||
                    item.status === "MERGED" ||
                    item.remainingMl <= 0,
                ).length;

                return (
                  <div className="pt-2 border-t border-neutral-100 space-y-3 font-sans">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Package className="size-4 text-neutral-600" />
                        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                          Product Purchase Lots
                        </h4>
                      </div>
                      <div className="flex items-center gap-3">
                        {consumedLotsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowConsumedLots((prev) => !prev)}
                            className="text-[11px] text-neutral-500 hover:text-neutral-900 font-medium underline cursor-pointer transition-colors"
                          >
                            {showConsumedLots
                              ? `Hide Consumed (${consumedLotsCount})`
                              : `Show Consumed (${consumedLotsCount})`}
                          </button>
                        )}
                        <span className="text-[11px] text-neutral-500">
                          {visibleLots.length} lot
                          {visibleLots.length === 1 ? "" : "s"} shown
                        </span>
                      </div>
                    </div>

                    {visibleLots.length > 0 ? (
                      <div className="overflow-x-auto border border-neutral-200 rounded-[4px]">
                        <table className="w-full text-left text-xs font-sans">
                          <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-semibold text-[10px] uppercase tracking-wider">
                            <tr>
                              <th className="py-2.5 px-3">Lot #</th>
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Bottle</th>
                              <th className="py-2.5 px-3">Buying Price</th>
                              <th className="py-2.5 px-3">Cost/ML</th>
                              <th className="py-2.5 px-3">Remaining</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 text-right">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200">
                            {visibleLots.map((item) => {
                              const isActive =
                                item.id === activeLotItemId ||
                                item.status === "ACTIVE";
                              const isPending = item.status === "PENDING";
                              const isConsumed =
                                item.status === "CONSUMED" ||
                                (item.status as string) === "MERGED" ||
                                item.remainingMl <= 0;

                              let badgeColor =
                                "bg-neutral-100 text-neutral-700";
                              if (isActive)
                                badgeColor =
                                  "bg-emerald-100 text-emerald-800 border-emerald-300";
                              else if (item.status === "QUEUED")
                                badgeColor =
                                  "bg-amber-100 text-amber-800 border-amber-300";
                              else if (isPending)
                                badgeColor =
                                  "bg-yellow-100 text-yellow-800 border-yellow-300";
                              else if (isConsumed)
                                badgeColor = "bg-neutral-100 text-neutral-400";

                              return (
                                <tr
                                  key={item.id}
                                  className={`hover:bg-neutral-50/60 transition-colors ${isActive ? "bg-emerald-50/20" : ""}`}
                                >
                                  <td className="py-2.5 px-3 font-semibold text-neutral-900">
                                    <div>#{item.lotNumber || "N/A"}</div>
                                    {item.title && (
                                      <div className="text-[10px] text-neutral-500 font-normal truncate max-w-[120px]">
                                        {item.title}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-neutral-600">
                                    {item.purchaseDate
                                      ? new Date(
                                          item.purchaseDate,
                                        ).toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })
                                      : "—"}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-neutral-800">
                                    {item.bottleSizeMl} ML
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-neutral-900">
                                    ৳{item.unitBuyingPrice.toLocaleString()}
                                  </td>
                                  <td className="py-2.5 px-3 text-neutral-700 font-mono text-[11px]">
                                    ৳
                                    {item.costPerMl
                                      ? item.costPerMl.toFixed(2)
                                      : "0.00"}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <span className="font-semibold text-neutral-900">
                                      {item.remainingMl.toFixed(0)} ML
                                    </span>
                                    <span className="text-[10px] text-neutral-400 ml-1">
                                      ({item.remainingQuantity} btl)
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <Badge
                                      className={`border text-[10px] font-semibold rounded-[4px] px-1.5 py-0.5 ${badgeColor}`}
                                    >
                                      {isConsumed
                                        ? "CONSUMED"
                                        : item.status === "QUEUED"
                                          ? "RESERVE"
                                          : item.status}
                                    </Badge>
                                  </td>
                                  <td className="py-2.5 px-3 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      {!isActive &&
                                        !isPending &&
                                        !isConsumed && (
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              handleSetActiveLot(item)
                                            }
                                            disabled={
                                              actionLoadingId === item.id
                                            }
                                            className="h-7 text-[11px] px-2 rounded-[4px] text-amber-800 border-amber-300 hover:bg-amber-50 cursor-pointer"
                                            title="Set this lot as active and update Pricing section"
                                          >
                                            <Star className="size-3 mr-1 text-amber-600" />
                                            Set Active
                                          </Button>
                                        )}
                                      {!isConsumed &&
                                        !isPending &&
                                        item.remainingMl > 0 &&
                                        productLots.length > 1 && (
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              handleOpenMergeModal(item)
                                            }
                                            disabled={
                                              actionLoadingId === item.id
                                            }
                                            className="h-7 text-[11px] px-2 rounded-[4px] text-purple-800 border-purple-300 hover:bg-purple-50 cursor-pointer"
                                            title="Transfer remaining liquid into another lot"
                                          >
                                            <GitMerge className="size-3 mr-1 text-purple-600" />
                                            Merge
                                          </Button>
                                        )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="bg-neutral-50 rounded-[4px] border border-dashed border-neutral-200 p-4 text-center">
                        {productLots.length > 0 ? (
                          <>
                            <p className="text-xs text-neutral-600 font-medium">
                              All recorded lots for this product are consumed.
                            </p>
                            <p className="text-[11px] text-neutral-400 mt-0.5">
                              Add a new purchase lot in Expenses or Lots to
                              replenish liquid stock.
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-xs text-neutral-500">
                              No purchase lots recorded for this product yet.
                            </p>
                            <p className="text-[11px] text-neutral-400 mt-0.5">
                              When purchasing lots via the{" "}
                              <strong>Expenses</strong> section, link this
                              product to auto-track inventory and batches.
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="space-y-5">
          {/* Media */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={ImageIcon}
              title="Product Images"
              description="Enter URL of images (first image is cover)"
            />
            <CardContent className="pt-5 space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="https://example.com/image.jpg"
                  value={imageInput}
                  onChange={(e) => setImageInput(e.target.value)}
                  className="font-sans text-neutral-855 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                />
                <Button
                  type="button"
                  onClick={addImageUrl}
                  className="bg-neutral-900 hover:bg-neutral-800 text-white font-sans font-medium h-9 px-3 rounded-md cursor-pointer shrink-0"
                >
                  Add
                </Button>
              </div>

              {mediaItems.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 font-sans pt-2">
                  {mediaItems.map((item, i) => {
                    const isVideo = item.file
                      ? item.file.type.startsWith("video/")
                      : item.url.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i) ||
                        item.url.includes("video");

                    return (
                      <div
                        key={item.id}
                        className="relative group/img aspect-square rounded-md overflow-hidden border border-neutral-200"
                      >
                        {isVideo ? (
                          <video
                            src={item.url}
                            className="w-full h-full object-cover bg-black"
                            muted
                            playsInline
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.url}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src =
                                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=150";
                            }}
                          />
                        )}
                        {i === 0 && (
                          <span className="absolute bottom-1 left-1 rounded text-[9px] bg-black/75 text-white px-1.5 py-0.5 leading-none font-bold uppercase tracking-wider select-none">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeMediaItem(item.id)}
                          className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 group-hover/img:opacity-100 transition-opacity cursor-pointer border-none"
                        >
                          <X className="size-3 text-white" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 border border-dashed border-neutral-200 bg-neutral-50/50 rounded-lg">
                  <ImageIcon className="size-6 text-neutral-400 mx-auto mb-1.5" />
                  <p className="text-sm text-neutral-500">
                    No images added yet.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader icon={Tag} title="Status & Visibility" />
            <CardContent className="pt-5 space-y-4">
              <FormField label="Product Status">
                <Select
                  value={status}
                  onValueChange={(val) => {
                    if (val === "STOCK_OUT" && Boolean(productId)) {
                      setIsStockOutModalOpen(true);
                    } else {
                      setStatus(val as any);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-855">
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="cursor-pointer"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <Separator className="bg-neutral-100" />

              <FormField label="Product Badge">
                <Select
                  value={badge}
                  onValueChange={(val) => setBadge(val as any)}
                >
                  <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-850 outline-none focus:ring-0 focus:border-neutral-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-855">
                    {BADGE_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="cursor-pointer"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <Separator className="bg-neutral-100" />

              <div className="space-y-3 font-sans">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="featured"
                    checked={isFeatured}
                    onCheckedChange={(val) => setIsFeatured(!!val)}
                    className="border-neutral-300 data-[state=checked]:bg-neutral-900 data-[state=checked]:border-neutral-900"
                  />
                  <Label
                    htmlFor="featured"
                    className="font-sans font-semibold text-neutral-700 text-sm cursor-pointer"
                  >
                    Mark as featured product
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SEO */}
          <Card className="border border-neutral-200 shadow-sm bg-white rounded-xl">
            <SectionHeader
              icon={BarChart2}
              title="SEO"
              description="Search engine preview"
            />
            <CardContent className="pt-5 space-y-4">
              <FormField label="Meta Title" hint="~60 characters recommended">
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Product page title"
                  className="font-sans text-neutral-855 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                />
              </FormField>
              <FormField
                label="Meta Description"
                hint="~160 characters recommended"
              >
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Brief description for search engines..."
                  className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-sm font-sans text-neutral-855 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-neutral-900 focus-visible:ring-0 resize-none h-20"
                />
              </FormField>
              <FormField label="URL Slug">
                <div className="flex items-center rounded-md border border-neutral-200 overflow-hidden focus-within:border-neutral-900 focus-within:ring-0 bg-white">
                  <span className="px-2.5 py-1.5 text-sm text-neutral-500 bg-neutral-50 border-r border-neutral-200 whitespace-nowrap select-none font-sans font-semibold">
                    /shop/
                  </span>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="product-url-slug"
                    className="flex-1 bg-transparent px-2.5 py-1.5 text-sm font-sans text-neutral-855 outline-none placeholder:text-muted-foreground"
                  />
                </div>
              </FormField>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isStockOutModalOpen} onOpenChange={setIsStockOutModalOpen}>
        <DialogContent className="font-sans bg-white border border-neutral-100 rounded-xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-neutral-900">
              Reset Product Stock?
            </DialogTitle>
            <DialogDescription className="text-neutral-500 mt-2">
              You are setting the product status to "Stock Out". Would you like
              to automatically reset the main stock and all size variants stock
              to 0?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-3 sm:gap-3 flex sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="font-medium cursor-pointer"
              onClick={() => {
                setStatus("STOCK_OUT");
                setIsStockOutModalOpen(false);
              }}
            >
              No, keep current stock
            </Button>
            <Button
              type="button"
              className="bg-neutral-900 text-white hover:bg-neutral-800 font-medium cursor-pointer"
              onClick={() => {
                setStock("0");
                setVariants(variants.map((v) => ({ ...v, stock: 0 })));
                setStatus("STOCK_OUT");
                setIsStockOutModalOpen(false);
              }}
            >
              Yes, reset stock to 0
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Variants Confirmation Modal — Strictly Decants Only */}
      <Dialog open={variantModalOpen} onOpenChange={setVariantModalOpen}>
        <DialogContent className="sm:max-w-4xl bg-white border border-neutral-200 text-neutral-900 font-sans shadow-xl rounded-xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-neutral-900 text-amber-300">
                <Sparkles className="size-4" />
              </div>
              <div>
                <DialogTitle className="font-sans text-base font-bold text-neutral-900">
                  Generate Decant Size Variants
                </DialogTitle>
                <DialogDescription className="font-sans text-xs text-neutral-500 mt-0.5">
                  Review and adjust decant volumes and pricing based on current
                  Buying Price (৳{buyingPrice || "0"}) and Bottle Size (
                  {fullBottleMl || "100"}ml).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 overflow-x-auto">
            <div className="border rounded-[4px] divide-y border-neutral-200 min-w-[720px]">
              {/* Header */}
              <div className="grid grid-cols-[80px_105px_120px_95px_105px_105px_36px] gap-1.5 px-3 py-2.5 bg-neutral-50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                <div>Size (ml)</div>
                <div>Bottle Price (৳)</div>
                <div>
                  Buying Price (৳)
                  <span className="block text-[9px] font-normal normal-case tracking-normal text-neutral-400">
                    (juice + bottle)
                  </span>
                </div>
                <div>Profit Margin</div>
                <div>Regular Price (৳)</div>
                <div>Selling Price (৳)</div>
                <div />
              </div>

              {previewVariants.map((v, i) => {
                function updateRow(
                  patch: Partial<PreviewVariant>,
                  triggerRecalc = false,
                ) {
                  setPreviewVariants((prev) => {
                    const updated = [...prev];
                    let next = { ...updated[i], ...patch };
                    if (triggerRecalc) {
                      next = recalcPreviewRow(next, juiceCostPerMl);
                    }
                    updated[i] = next;
                    return updated;
                  });
                }

                return (
                  <div
                    key={v.rowId}
                    className="grid grid-cols-[80px_105px_120px_95px_105px_105px_36px] gap-1.5 px-3 py-2 items-center hover:bg-neutral-50/50 transition-colors"
                  >
                    {/* Size ml */}
                    <Input
                      type="number"
                      value={v.ml === 0 || v.ml === "" ? "" : v.ml}
                      onWheel={(e) => e.currentTarget.blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "" || Number(val) >= 0) {
                          const newMl = val === "" ? "" : Number(val);
                          if (Number(newMl) > 0) {
                            const resolved = resolveBottlePrice(
                              Number(newMl),
                              decantConfigs,
                            );
                            if (resolved !== null) {
                              updateRow(
                                { ml: newMl, bottlePrice: resolved },
                                true,
                              );
                            } else {
                              updateRow({ ml: newMl }, true);
                            }
                          } else {
                            updateRow({ ml: newMl }, true);
                          }
                        }
                      }}
                      onBlur={(e) => {
                        if (e.target.value === "" || Number(e.target.value) < 1)
                          updateRow({ ml: 1 }, true);
                      }}
                      className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 px-2 rounded-[4px]"
                      placeholder="ml"
                    />

                    {/* Bottle Price */}
                    <Input
                      type="number"
                      value={
                        v.bottlePrice === 0 || v.bottlePrice === ""
                          ? ""
                          : v.bottlePrice
                      }
                      onWheel={(e) => e.currentTarget.blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "" || Number(val) >= 0)
                          updateRow(
                            { bottlePrice: val === "" ? "" : Number(val) },
                            true,
                          );
                      }}
                      onBlur={(e) => {
                        if (e.target.value === "")
                          updateRow({ bottlePrice: 0 }, true);
                      }}
                      className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 rounded-[4px]"
                      placeholder="0"
                    />

                    {/* Buying Price */}
                    <div>
                      <Input
                        type="number"
                        value={v.buyingPrice === 0 ? "" : v.buyingPrice}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "" || Number(val) >= 0)
                            updateRow({
                              buyingPrice: val === "" ? 0 : Number(val),
                            });
                        }}
                        className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 bg-neutral-50/60 rounded-[4px]"
                        placeholder="auto"
                      />
                      {(Number(v.ml) > 0 || Number(v.bottlePrice) > 0) && (
                        <span className="block mt-0.5 text-[9px] font-sans text-neutral-400 leading-none">
                          ৳
                          {Math.round(juiceCostPerMl * Number(v.ml) * 100) /
                            100}{" "}
                          + ৳{Number(v.bottlePrice) || 0}
                        </span>
                      )}
                    </div>

                    {/* Profit Margin */}
                    <div className="relative">
                      <Input
                        type="number"
                        value={
                          v.profitMargin === 0 || v.profitMargin === ""
                            ? ""
                            : v.profitMargin
                        }
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "" || Number(val) >= 0)
                            updateRow(
                              { profitMargin: val === "" ? "" : Number(val) },
                              true,
                            );
                        }}
                        onBlur={(e) => {
                          if (e.target.value === "")
                            updateRow({ profitMargin: 0 }, true);
                        }}
                        className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 pr-6 font-medium text-emerald-700 bg-emerald-50/40 rounded-[4px]"
                        placeholder="0"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600 select-none pointer-events-none">
                        %
                      </span>
                    </div>

                    {/* Regular Price */}
                    <Input
                      type="number"
                      value={
                        v.regularPrice === 0 || v.regularPrice === ""
                          ? ""
                          : v.regularPrice
                      }
                      onWheel={(e) => e.currentTarget.blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "" || Number(val) >= 0)
                          updateRow({
                            regularPrice: val === "" ? "" : Number(val),
                          });
                      }}
                      className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 text-neutral-500 rounded-[4px]"
                      placeholder="auto"
                    />

                    {/* Selling Price */}
                    <Input
                      type="number"
                      value={v.sellingPrice === 0 ? "" : v.sellingPrice}
                      onWheel={(e) => e.currentTarget.blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "" || Number(val) >= 0)
                          updateRow({
                            sellingPrice: val === "" ? 0 : Number(val),
                          });
                      }}
                      className="h-8 text-sm font-sans border-neutral-200 focus-visible:ring-0 font-medium text-neutral-900 rounded-[4px]"
                      placeholder="0"
                    />

                    {/* Remove row */}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewVariants((prev) =>
                            prev.filter((r) => r.rowId !== v.rowId),
                          )
                        }
                        className="text-neutral-400 hover:text-red-500 p-1 rounded-[4px] cursor-pointer transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {previewVariants.length === 0 && (
                <div className="p-6 text-center text-sm font-sans text-neutral-500">
                  No decant rows. Click &ldquo;+ Add Row&rdquo; to add one.
                </div>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const newRow: PreviewVariant = {
                rowId: crypto.randomUUID(),
                ml: "",
                type: "DECANT",
                bottlePrice: "",
                profitMargin: "",
                buyingPrice: 0,
                regularPrice: 0,
                sellingPrice: 0,
              };
              setPreviewVariants((prev) => [...prev, newRow]);
            }}
            className="mt-2 w-full border-dashed border-neutral-300 text-neutral-600 bg-neutral-50 hover:bg-neutral-100 h-8 font-sans text-xs font-medium cursor-pointer rounded-[4px]"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5 text-neutral-500" />
            Add Row
          </Button>

          <DialogFooter className="mt-3 gap-2 sm:gap-2 flex sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVariantModalOpen(false)}
              className="h-9 px-4 font-sans text-xs font-semibold cursor-pointer border-neutral-200 rounded-[4px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmGeneratedVariants}
              className="gap-1.5 h-9 px-4 bg-neutral-900 hover:bg-neutral-800 text-white font-sans text-xs font-semibold cursor-pointer shadow-xs rounded-[4px]"
            >
              <Sparkles className="size-3.5 text-amber-300" />
              Confirm &amp; Apply Decants
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Merge Lot Dialog */}
      <Dialog open={mergeModalOpen} onOpenChange={setMergeModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border border-neutral-200 text-neutral-900 font-sans shadow-xl rounded-xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
                <GitMerge className="size-4" />
              </div>
              <div>
                <DialogTitle className="font-sans text-base font-bold text-neutral-900">
                  Merge Lot Liquid
                </DialogTitle>
                <DialogDescription className="font-sans text-xs text-neutral-500 mt-0.5">
                  Transfer remaining ML from this lot into another lot of this
                  product.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {mergeSourceItem && (
            <div className="space-y-4 py-2 font-sans">
              <div className="bg-purple-50/70 p-3 rounded-[4px] border border-purple-100 text-xs text-purple-900 space-y-1">
                <div className="font-semibold flex justify-between">
                  <span>Source Lot:</span>
                  <span>#{mergeSourceItem.lotNumber || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Available Liquid:</span>
                  <span className="font-bold">
                    {mergeSourceItem.remainingMl} ML
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-neutral-700">
                  Select Target Lot to receive liquid:
                </Label>
                <Select
                  value={mergeTargetItemId}
                  onValueChange={setMergeTargetItemId}
                >
                  <SelectTrigger className="h-9 w-full rounded-[4px] border border-neutral-200 text-xs font-sans">
                    <SelectValue placeholder="Select target lot" />
                  </SelectTrigger>
                  <SelectContent className="font-sans text-xs bg-white border-neutral-200">
                    {productLots
                      .filter(
                        (l) =>
                          l.id !== mergeSourceItem.id &&
                          l.status !== "CONSUMED" &&
                          l.status !== "PENDING",
                      )
                      .map((l) => (
                        <SelectItem
                          key={l.id}
                          value={l.id}
                          className="cursor-pointer"
                        >
                          #{l.lotNumber || "Lot"} — {l.bottleSizeMl}ml (has{" "}
                          {l.remainingMl}ml)
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <p className="text-[11px] text-neutral-500 leading-relaxed">
                Note: All <strong>{mergeSourceItem.remainingMl} ML</strong> will
                be added to the target lot. Source lot #
                {mergeSourceItem.lotNumber} will be marked as{" "}
                <strong>CONSUMED</strong> and depleted.
              </p>
            </div>
          )}

          <DialogFooter className="mt-3 gap-2 flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMergeModalOpen(false)}
              className="h-8 px-3 font-sans text-xs font-medium cursor-pointer rounded-[4px] border-neutral-200"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleExecuteMerge}
              disabled={actionLoadingId !== null || !mergeTargetItemId}
              className="h-8 px-4 font-sans text-xs font-semibold bg-purple-700 hover:bg-purple-800 text-white cursor-pointer rounded-[4px]"
            >
              {actionLoadingId ? (
                <Loader2 className="size-3.5 animate-spin mr-1.5" />
              ) : null}
              Confirm Merge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
