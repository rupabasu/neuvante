"use client";

import { findProduct, formatPrice } from "@/data/products";
import { cn, resolveImageUrl } from "@/lib/utils";
import { cartStore } from "@/store/cart";
import { useWishlist, wishlistStore } from "@/store/wishlist";
import { ChevronDown, Heart, ShoppingCart, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";

export function ProductCard({
  product,
}: {
  product: any;
}) {
  const wished = useWishlist((s) => s.ids.includes(String(product.id)));

  // Try to find static product to get luxury info (variants, seasons, concentration, brand)
  const staticProduct =
    findProduct(product.slug) || findProduct(String(product.id));

  const brandObjName =
    typeof product.brand === "string"
      ? product.brand
      : product.brand?.name || "";
  const brandName = brandObjName || staticProduct?.brand || "NEUVANTE";
  const brand = brandName;
  const name = product.name || staticProduct?.name || "Luxury Fragrance";
  const concentration =
    product.concentration || staticProduct?.concentration || "Extrait De Parfum";
  const seasons =
    product.seasons?.length > 0
      ? product.seasons
      : staticProduct?.seasons || [];
  const slug = product.slug || staticProduct?.slug || String(product.id);
  const rawImage = resolveImageUrl(
    product.images?.[0] || product.image || staticProduct?.image,
  );
  const hasRealImage = rawImage && rawImage !== "/placeholder.svg";

  // Price calculations
  const variants =
    product.variants?.length > 0
      ? product.variants
      : staticProduct?.variants || [];
  const remLiquid = Number(product.remainingMl || 0);
  const totalStock =
    variants && variants.length > 0
      ? variants.reduce((acc: number, v: any) => {
          const vStock = Number(v.stock ?? 0);
          if (vStock > 0) return acc + vStock;
          if (String(v.type).toUpperCase() === "DECANT" && v.ml > 0 && remLiquid > 0) {
            return acc + Math.floor(remLiquid / v.ml);
          }
          return acc;
        }, 0)
      : (Number(product.stock ?? 0) > 0 ? Number(product.stock) : (remLiquid > 0 ? 1 : 0));
  const isOutOfStock = totalStock === 0 && remLiquid === 0;
  const isLowStock = !isOutOfStock && totalStock <= 5;
  const lowestPrice =
    variants.length > 0
      ? Math.min(...variants.map((v: any) => v.sellingPrice || v.price))
      : Number(product.sellingPrice ?? product.price ?? 0);

  // Find lowest price variant to get regular price for crossed-out effect
  const lowestPriceVariant = variants.length > 0 ? variants.reduce((prev: any, curr: any) => {
    return (curr.sellingPrice || curr.price) < (prev.sellingPrice || prev.price) ? curr : prev;
  }, variants[0]) : null;

  const regularPrice = lowestPriceVariant ? (lowestPriceVariant.regularPrice || lowestPriceVariant.sellingPrice || lowestPriceVariant.price) : Number(product.regularPrice ?? product.price ?? 0);
  const hasDecants = variants.some(
    (v: any) => String(v.type).toUpperCase() === "DECANT",
  );

  // Default variant for sizing badge
  const defaultVariant =
    variants.find((v: any) => String(v.type).toUpperCase() === "DECANT") ||
    variants[0];
  const sizeLabel = defaultVariant?.ml
    ? `${defaultVariant.ml} ML`
    : defaultVariant?.size || (hasDecants ? "DECANT" : "100 ML");

  const genderLabel = (product.gender || staticProduct?.gender || "UNISEX").toUpperCase();
  const ratingValue = Number(product.rating ?? staticProduct?.rating ?? 4.9);
  const discountPercent =
    regularPrice > lowestPrice
      ? Math.round(((regularPrice - lowestPrice) / regularPrice) * 100)
      : 0;

  // Badge text: never show low stock per user instruction
  const badgeText = isOutOfStock
    ? "SOLD OUT"
    : product.badge === "NEW_ARRIVAL" || staticProduct?.isNew
    ? "NEW ARRIVAL"
    : "BEST SELLER";

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) {
      toast.error(`${name} is out of stock!`);
      return;
    }
    if (variants.length > 0) {
      const cartItem = {
        id: `${product.id}-${defaultVariant.id}`,
        name: `${name} (${sizeLabel} ${defaultVariant.type})`,
        price: defaultVariant.sellingPrice || defaultVariant.price,
        regularPrice: defaultVariant.regularPrice || defaultVariant.price,
        image: rawImage || "/products/placeholder.jpg",
        slug: slug,
        categoryName: brand,
      };
      cartStore.addItem(cartItem, 1);
    } else {
      cartStore.addItem(
        {
          ...product,
          image: rawImage,
          categoryName: brand,
        },
        1,
      );
    }
    toast.success(`${name} added to cart!`);
  };

  const handleToggleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await wishlistStore.toggleItem(String(product.id));
    toast(wished ? "Removed from wishlist" : "Added to wishlist");
  };

  return (
    <div className="group relative flex flex-col h-full bg-white rounded-[4px] p-3 sm:p-3.5 border border-stone-200/80 shadow-xs hover:shadow-md transition-all duration-300">
      <Link href={`/shop/${slug}`} className="flex flex-col h-full">
        {/* Upper Image Box (strictly 4px border radius) */}
        <div className="relative aspect-square w-full overflow-hidden rounded-[4px] bg-[#F4F5F7] p-4 sm:p-5 flex items-center justify-center">
          {/* Badge Top-Left */}
          <div className="absolute top-2 left-2 z-10">
            <span
              className={cn(
                "inline-flex items-center text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-[4px] shadow-xs text-white",
                isOutOfStock
                  ? "bg-[#1F0A38]"
                  : badgeText === "NEW ARRIVAL"
                  ? "bg-[#059669]"
                  : "bg-[#4C1D95]"
              )}
            >
              {badgeText}
            </span>
          </div>

          {/* Wishlist Heart Top-Right */}
          <button
            type="button"
            onClick={handleToggleWish}
            aria-label="Wishlist"
            className="absolute top-2 right-2 z-10 h-7 w-7 rounded-full bg-white/95 hover:bg-white flex items-center justify-center text-stone-500 hover:text-[#1F0A38] transition-all duration-200 cursor-pointer shadow-xs hover:scale-105 active:scale-95 border border-stone-200/60"
          >
            <Heart
              className={cn(
                "h-3.5 w-3.5 transition-colors",
                wished ? "fill-[#dc2626] text-[#dc2626]" : "text-stone-600"
              )}
            />
          </button>

          {/* Centered Fragrance Imagery */}
          <div className="relative w-full h-full flex items-center justify-center transition-transform duration-500 ease-out group-hover:scale-105">
            {hasRealImage ? (
              <div className="relative w-full h-full">
                <Image
                  src={rawImage}
                  alt={name}
                  fill
                  className="object-contain drop-shadow-[0_8px_16px_rgba(31,10,56,0.06)]"
                  sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                />
              </div>
            ) : (
              /* Minimalist Haute-Parfumerie Flacon Emblem */
              <div className="flex flex-col items-center justify-center text-center select-none w-full h-full">
                <div className="relative w-16 h-24 flex items-center justify-center opacity-40 group-hover:opacity-70 transition-opacity duration-500">
                  <svg
                    viewBox="0 0 64 96"
                    className="w-full h-full fill-none stroke-[#1F0A38] stroke-[1.2]"
                  >
                    <rect x="23" y="6" width="18" height="11" rx="1.5" className="fill-[#6D28D9]/15 stroke-[#6D28D9]" />
                    <rect x="27" y="17" width="10" height="5" rx="0.5" />
                    <path d="M14 30 C14 24, 20 22, 27 22 L37 22 C44 22, 50 24, 50 30 L50 82 C50 87, 46 90, 41 90 L23 90 C18 90, 14 87, 14 82 Z" />
                    <path d="M18 46 Q32 50, 46 46 L46 82 Q46 86, 41 86 L23 86 Q18 86, 18 82 Z" className="fill-[#6D28D9]/10 stroke-none" />
                    <rect x="20" y="44" width="24" height="18" rx="1" className="stroke-stone-400 stroke-1 fill-white/80" />
                    <line x1="24" y1="51" x2="40" y2="51" className="stroke-[#6D28D9]/70 stroke-1" />
                    <line x1="26" y1="55" x2="38" y2="55" className="stroke-stone-300 stroke-1" />
                  </svg>
                </div>
                <span className="mt-2 text-[9px] font-sans tracking-[0.25em] text-stone-400 uppercase font-medium">
                  {brand}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Details Section */}
        <div className="pt-2.5 pb-1 flex flex-col flex-grow justify-between">
          <div>
            {/* Line 1: Brand & Rating/Reviews */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-sans font-bold tracking-wider uppercase text-stone-400 truncate text-[10px]">
                {brand}
              </span>
              <div className="flex items-center gap-1 font-sans text-[11px] font-bold text-[#1F0A38] shrink-0">
                <Star className="w-3 h-3 fill-[#6D28D9] text-[#6D28D9]" />
                <span>{ratingValue.toFixed(1)}</span>
              </div>
            </div>

            {/* Line 2: Product Name */}
            <h3 className="font-sans font-bold text-sm text-[#1F0A38] leading-snug line-clamp-1 mt-1 group-hover:text-[#6D28D9] transition-colors">
              {name}
            </h3>

            {/* Subtitle / Concentration Notes */}
            <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5 font-normal">
              {concentration}{seasons.length > 0 ? ` • ${seasons.slice(0, 2).join(", ")}` : ""}
            </p>
          </div>

          <div className="pt-2 space-y-1.5">
            {/* Line 3: Pricing (Direct price and crossed-out regular price only, NO 'From' and NO 'SAVE %') */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-sans font-bold text-sm sm:text-base text-[#1F0A38]">
                {formatPrice(lowestPrice)}
              </span>
              {regularPrice > lowestPrice && (
                <span className="text-xs text-stone-400 line-through font-sans font-medium">
                  {formatPrice(regularPrice)}
                </span>
              )}
            </div>

            {/* Line 4: Sizing Dropdown & Gender Chip (padded right so it never overlaps cart button) */}
            <div className="flex items-center gap-1.5 pr-12">
              <div className="inline-flex items-center gap-1 border border-stone-200 text-[10px] font-bold text-[#1F0A38] px-1.5 py-0.5 rounded-[4px] bg-white shadow-2xs hover:border-[#6D28D9]/40 transition-colors">
                <span>{sizeLabel}</span>
                <ChevronDown className="w-2.5 h-2.5 text-stone-400" />
              </div>
              <span className="bg-[#F5F0FB] text-[#3D146F] border border-[#E9DCFC] text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-[4px]">
                {genderLabel}
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Cart Button at Bottom-Right (strictly 4px border radius per user request) */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isOutOfStock}
        aria-label={isOutOfStock ? "Out of stock" : "Add to cart"}
        className={cn(
          "absolute bottom-3 right-3 sm:bottom-3.5 sm:right-3.5 w-9 h-9 sm:w-10 sm:h-10 rounded-[4px] bg-white flex items-center justify-center transition-all duration-200 border border-stone-200 shadow-2xs cursor-pointer z-10",
          isOutOfStock
            ? "opacity-50 cursor-not-allowed bg-stone-100 text-stone-400"
            : "text-[#1F0A38] hover:text-white hover:bg-[#1F0A38] hover:border-[#1F0A38] active:scale-95"
        )}
      >
        <ShoppingCart className="w-4 h-4" />
      </button>
    </div>
  );
}

export default ProductCard;
