"use client";

import {
  createStoreProductReviewAction,
  type StoreProduct,
} from "@/actions/store";
import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPrice, ProductVariant } from "@/data/products";
import { cn, resolveImageUrl } from "@/lib/utils";
import { cartStore } from "@/store/cart";
import { useWishlist, wishlistStore } from "@/store/wishlist";
import {
  Calendar,
  ChevronLeft,
  Heart,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

interface ProductDetailInteractiveProps {
  product: any;
  dbProductId: string | null;
  initialReviews: any[];
  similar: StoreProduct[];
}

export default function ProductDetailInteractive({
  product,
  dbProductId,
  initialReviews,
  similar,
}: ProductDetailInteractiveProps) {
  const router = useRouter();

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Selected variant and qty
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null,
  );
  const [qty, setQty] = useState(1);

  // Set default variant on mount (prefer in-stock 3ml decant or first in-stock variant)
  useEffect(() => {
    if (product && product.variants && product.variants.length > 0) {
      const inStockVariants = product.variants.filter(
        (v: any) => (v.stock ?? 0) > 0,
      );
      const candidates =
        inStockVariants.length > 0 ? inStockVariants : product.variants;
      const v3ml = candidates.find(
        (v: any) => String(v.size).toLowerCase() === "3ml",
      );
      if (v3ml) {
        setSelectedVariant(v3ml);
      } else {
        setSelectedVariant(candidates[0]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  // Wishlist state
  const wished = useWishlist((s) =>
    product ? s.ids.includes(String(product.id)) : false,
  );

  const dbReviews = initialReviews;

  // Tabs & Review form state
  const [activeTab, setActiveTab] = useState<"description" | "reviews">(
    "description",
  );
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewEmail, setReviewEmail] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const handleAddToCart = () => {
    if (!product || !selectedVariant) return;
    const cartItem = {
      id: `${product.id}-${selectedVariant.id}`,
      name: `${product.name} (${selectedVariant.size} ${selectedVariant.type})`,
      price: selectedVariant.sellingPrice || (selectedVariant as any).price,
      regularPrice:
        selectedVariant.regularPrice || (selectedVariant as any).price,
      image: product.image || "/products/placeholder.jpg",
      slug: product.slug,
      categoryName: product.brand,
    };
    cartStore.addItem(cartItem, qty);
    toast.success(`${product.name} (${selectedVariant.size}) added to cart`);
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push("/cart");
  };

  const handleToggleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!product) return;
    await wishlistStore.toggleItem(String(product.id));
    toast(wished ? "Removed from wishlist" : "Added to wishlist");
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast.error("Please fill in both name and review comment.");
      return;
    }

    // Submit review using NestJS DB Product ID if available, otherwise static product ID
    const targetId = dbProductId || String(product.id);
    const payload = {
      reviewerName: reviewName.trim(),
      reviewerEmail: reviewEmail.trim() || undefined,
      rating: reviewRating,
      comment: reviewComment.trim(),
    };

    const res = await createStoreProductReviewAction(targetId, payload);
    if (!res.success || !res.data) {
      toast.error(res.error || "Failed to submit review. Please try again.");
      return;
    }

    toast.success("Thank you! Your review has been submitted for moderation.");
    setIsWriteModalOpen(false);
    setReviewName("");
    setReviewEmail("");
    setReviewComment("");
    setReviewRating(5);
  };

  const fullVariants =
    product.variants?.filter(
      (v: any) => String(v.type).toLowerCase() === "full",
    ) || [];
  const decantVariants =
    product.variants?.filter(
      (v: any) => String(v.type).toLowerCase() === "decant",
    ) || [];

  // Review summaries
  const totalReviews = dbReviews.length || product.reviews;
  const ratingCounts = [0, 0, 0, 0, 0];
  dbReviews.forEach((r) => {
    const starIndex = 5 - Math.round(r.rating);
    if (starIndex >= 0 && starIndex < 5) {
      ratingCounts[starIndex]++;
    }
  });

  const imagesList =
    product?.images && product.images.length > 0
      ? product.images
      : [product?.image || "/placeholder.svg"];

  const rawImage = resolveImageUrl(imagesList[activeImageIndex]);
  const hasRealImage = rawImage && rawImage !== "/placeholder.svg";

  return (
    <div className="min-h-screen bg-background">
      {product && (
        <title>{`${product.name} - ${product.brand} | Neuvante`}</title>
      )}
      {/* Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-6">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 font-body text-xs text-muted-foreground hover:text-primary transition-colors font-semibold"
        >
          <ChevronLeft size={14} /> Back to Shop
        </Link>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8 md:py-14">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 lg:gap-20">
          {/* Left: Product Image Container */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start select-none">
            <div className="bg-cream aspect-square flex items-center justify-center border border-border/35 rounded-sm">
              {hasRealImage ? (
                <div className="relative w-full h-full p-8 flex items-center justify-center">
                  <div className="relative w-full h-full">
                    <Image
                      src={rawImage}
                      alt={product.name}
                      fill
                      className="object-contain"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      priority
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <div className="text-8xl md:text-[120px] mb-5 drop-shadow-sm animate-bounce">
                    🧴
                  </div>
                  <p className="font-body text-xs text-muted-foreground/50 tracking-wider uppercase font-semibold">
                    {product.brand}
                  </p>
                </div>
              )}
            </div>

            {/* Thumbnails Row */}
            {imagesList.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto py-1 scrollbar-none">
                {imagesList.map((img: string, idx: number) => {
                  const resolvedThumb = resolveImageUrl(img);
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={cn(
                        "relative w-16 h-16 bg-cream border rounded-sm overflow-hidden flex items-center justify-center p-1.5 transition duration-200 cursor-pointer shrink-0",
                        isActive
                          ? "border-primary ring-1 ring-primary"
                          : "border-border/40 hover:border-primary/50",
                      )}
                    >
                      <img
                        src={resolvedThumb}
                        alt={`${product.name} preview ${idx + 1}`}
                        className="object-contain max-h-full max-w-full"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Details & Buying Interface */}
          <div className="space-y-7">
            <div>
              <p className="font-body text-[11px] text-muted-foreground tracking-[0.2em] uppercase mb-2 font-semibold">
                {product.brand}
              </p>
              <h1 className="font-serif text-3xl md:text-4xl font-semibold text-primary leading-tight">
                {product.name}
              </h1>
              <div className="flex items-center gap-3 mt-2 font-medium">
                {product.concentration && (
                  <span className="font-body text-xs text-muted-foreground">
                    {product.concentration}
                  </span>
                )}
                {product.subcategory && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                    <span className="font-body text-xs text-muted-foreground">
                      {product.subcategory}
                    </span>
                  </>
                )}
                {product.gender && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                    <span className="font-body text-xs text-muted-foreground capitalize">
                      {product.gender}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Current Variant Price */}
            <div className="flex items-center flex-wrap gap-3">
              {/* Show line-through Regular Price when regularPrice > sellingPrice */}
              {(selectedVariant?.regularPrice ?? product.regularPrice) > 0 &&
                (selectedVariant?.regularPrice ?? product.regularPrice) >
                  (selectedVariant?.sellingPrice ??
                    (selectedVariant as any)?.price ??
                    product.sellingPrice ??
                    product.price) && (
                  <span className="font-serif text-xl md:text-2xl text-muted-foreground/60 line-through font-normal">
                    {formatPrice(
                      selectedVariant?.regularPrice ?? product.regularPrice,
                    )}
                  </span>
                )}

              <span className="font-serif text-3xl md:text-[34px] text-primary tracking-tight font-semibold">
                {formatPrice(
                  selectedVariant?.sellingPrice ??
                    (selectedVariant as any)?.price ??
                    product.sellingPrice ??
                    product.price,
                )}
              </span>
            </div>

            {/* Variant Size Selector */}
            <div className="space-y-5">
              <p className="font-body text-[13px] font-semibold text-primary tracking-wide">
                Select Size
              </p>

              {/* Full Presentations */}
              {fullVariants.length > 0 && (
                <div>
                  <p className="font-body text-[10px] text-muted-foreground/70 mb-3 uppercase tracking-[0.2em] font-bold">
                    Full Presentation
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {fullVariants.map((v: any) => {
                      const isOutOfStock = (v.stock ?? 0) <= 0;
                      const isSelected = selectedVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(v);
                            setQty(1);
                          }}
                          className={cn(
                            "px-5 py-2.5 border font-body text-sm font-semibold transition-all duration-200 cursor-pointer rounded-[4px] flex items-center justify-between gap-3",
                            isSelected
                              ? "bg-[#25144A] text-white border-[#25144A] shadow-xs"
                              : "border-border text-primary hover:border-[#25144A]/50 hover:bg-[#F5F0FB]",
                            isOutOfStock && "opacity-50 cursor-not-allowed",
                          )}
                        >
                          <span>{v.size || `${v.ml}ml Full Bottle`}</span>
                          <span
                            className={cn(
                              "text-[10px] font-semibold uppercase tracking-wider",
                              isOutOfStock
                                ? "text-red-400"
                                : isSelected
                                  ? "text-[#C4B5FD]"
                                  : "text-emerald-600",
                            )}
                          >
                            {isOutOfStock ? "Out of Stock" : "In Stock"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Decants */}
              {decantVariants.length > 0 && (
                <div>
                  <p className="font-body text-[10px] text-muted-foreground/70 mb-3 uppercase tracking-[0.2em] font-bold">
                    Decants
                  </p>
                  <div className="flex flex-wrap gap-2 sm:gap-2.5">
                    {decantVariants.map((v: any) => {
                      const isOutOfStock = (v.stock ?? 0) <= 0;
                      const isSelected = selectedVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(v);
                            setQty(1);
                          }}
                          className={cn(
                            "min-w-[64px] h-10 px-4 border font-body text-sm font-semibold transition-all duration-200 cursor-pointer rounded-[4px] flex items-center justify-center",
                            isSelected
                              ? "bg-[#25144A] text-white border-[#25144A] shadow-xs"
                              : "border-border text-primary hover:border-[#25144A]/50 hover:bg-[#F5F0FB]",
                            isOutOfStock && "opacity-50 cursor-not-allowed",
                          )}
                        >
                          {v.size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-5">
              <p className="font-body text-[13px] font-semibold text-primary">
                Quantity
              </p>
              <div className="flex items-center border border-border bg-card">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="p-3 hover:bg-cream transition-colors cursor-pointer text-primary"
                >
                  <Minus size={14} />
                </button>
                <span className="w-12 text-center font-body text-sm text-primary font-semibold">
                  {qty}
                </span>
                <button
                  onClick={() => setQty(qty + 1)}
                  className="p-3 hover:bg-cream transition-colors cursor-pointer text-primary"
                >
                  <Plus size={14} />
                </button>
              </div>
              {selectedVariant && (
                <span
                  className={cn(
                    "font-body text-[11px] font-semibold",
                    selectedVariant.stock > 0
                      ? "text-emerald-600"
                      : "text-red-500",
                  )}
                >
                  {selectedVariant.stock > 0 ? "In Stock" : "Out of Stock"}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-1">
              <button
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock === 0}
                className="flex-1 bg-primary text-primary-foreground py-4 font-body text-[13px] font-semibold tracking-[0.15em] uppercase hover:bg-navy-light transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add to Cart
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!selectedVariant || selectedVariant.stock === 0}
                className="flex-1 border border-primary text-primary py-4 font-body text-[13px] font-semibold tracking-[0.15em] uppercase hover:bg-primary hover:text-primary-foreground transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>

            {/* Wishlist & Share buttons */}
            <div className="flex gap-6 pt-1">
              <button
                onClick={handleToggleWish}
                className="flex items-center gap-2 font-body text-xs text-muted-foreground hover:text-primary transition-colors cursor-pointer font-semibold"
              >
                <Heart
                  size={15}
                  strokeWidth={1.5}
                  className={cn(wished && "fill-gold text-gold")}
                />{" "}
                Wishlist
              </button>
            </div>

            {/* Description */}
            {product.shortDescription && (
              <div className="pt-2">
                <h3 className="font-serif text-lg font-semibold text-primary mb-3">
                  About This Fragrance
                </h3>
                <div
                  className="font-body text-sm text-muted-foreground leading-relaxed html-description"
                  dangerouslySetInnerHTML={{ __html: product.shortDescription }}
                />
              </div>
            )}

            {/* Tags (Seasons & Occasions) */}
            <div className="grid grid-cols-2 gap-6 pt-2">
              <div>
                <p className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.2em] mb-2 font-bold">
                  Seasons
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.seasons.map((s: any) => (
                    <span
                      key={s}
                      className="px-3 py-1.5 bg-cream text-primary/70 text-[11px] font-body uppercase tracking-wider border border-border/50 font-semibold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.2em] mb-2 font-bold">
                  Occasions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.occasions.map((o: any) => (
                    <span
                      key={o}
                      className="px-3 py-1.5 bg-cream text-primary/70 text-[11px] font-body uppercase tracking-wider border border-border/50 font-semibold"
                    >
                      {o}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Scent Profile Accords */}
            <div>
              <p className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.2em] mb-2.5 font-bold">
                Scent Profile
              </p>
              <div className="flex flex-wrap gap-2">
                {product.accords.map((a: any) => (
                  <span
                    key={a}
                    className="px-3.5 py-1.5 bg-primary/[0.06] text-primary text-[11px] font-body tracking-wider capitalize border border-primary/10 font-semibold"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Decant Bottle Sizes Chart */}
        <section className="mt-20 md:mt-28 border-t border-border/50 pt-16 md:pt-20">
          <div className="text-center mb-12">
            <p className="font-body text-[11px] tracking-[0.3em] uppercase text-muted-foreground mb-3 font-semibold select-none">
              Sizes
            </p>
            <h2 className="font-serif text-2xl md:text-3xl font-semibold text-primary mb-2">
              Decant Bottle Sizes
            </h2>
            <p className="font-body text-sm text-muted-foreground font-medium">
              See what each decant size looks like
            </p>
          </div>
          <div className="flex justify-center items-end gap-6 md:gap-10 select-none">
            {[
              { size: "3ml", h: 52, w: 28 },
              { size: "5ml", h: 62, w: 32 },
              { size: "10ml", h: 76, w: 38 },
              { size: "15ml", h: 88, w: 42 },
              { size: "30ml", h: 104, w: 48 },
            ].map((bottle: any) => (
              <div
                key={bottle.size}
                className="flex flex-col items-center gap-3 group"
              >
                <div
                  className="bg-cream border border-border/50 rounded-sm flex items-center justify-center group-hover:shadow-soft transition-all duration-300"
                  style={{ width: `${bottle.w}px`, height: `${bottle.h}px` }}
                >
                  <span className="text-lg">🧪</span>
                </div>
                <span className="font-body text-xs font-semibold text-primary">
                  {bottle.size}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Tabs & Customer Reviews Panel */}
        <section className="mt-20 border-t border-border/50 pt-12">
          <div className="flex justify-center gap-8 border-b border-border/40 pb-4 mb-10">
            <button
              onClick={() => setActiveTab("description")}
              className={cn(
                "font-serif text-xl pb-2 transition-all relative cursor-pointer",
                activeTab === "description"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-primary/80",
              )}
            >
              Detailed Info
              {activeTab === "description" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("reviews")}
              className={cn(
                "font-serif text-xl pb-2 transition-all relative cursor-pointer flex items-center gap-2",
                activeTab === "reviews"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-primary/80",
              )}
            >
              Customer Reviews ({totalReviews})
              {activeTab === "reviews" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          </div>

          {/* Description Tab Content */}
          {activeTab === "description" ? (
            <div className="max-w-4xl mx-auto space-y-6">
              <h3 className="font-serif text-2xl text-primary mb-4">
                Detailed Description
              </h3>
              <div
                className="text-muted-foreground text-sm leading-relaxed html-description"
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            </div>
          ) : (
            /* Reviews Tab Content */
            <div className="grid lg:grid-cols-3 gap-12 max-w-6xl mx-auto">
              {/* Rating Summary */}
              <div className="lg:col-span-1 rounded-sm bg-cream p-8 border border-border/50 h-fit">
                <h3 className="font-serif text-xl text-primary mb-6">
                  Review Summary
                </h3>
                <div className="text-center pb-6 border-b border-border/40 mb-6">
                  <div className="font-serif text-5xl font-bold text-primary mb-2">
                    {product.rating.toFixed(1)}
                  </div>
                  <div className="flex justify-center gap-1 text-gold mb-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-5 w-5",
                          i < Math.floor(product.rating)
                            ? "fill-gold text-gold"
                            : "text-border fill-transparent",
                        )}
                      />
                    ))}
                  </div>
                  <div className="text-xs text-muted-foreground font-semibold">
                    Based on {totalReviews} reviews
                  </div>
                </div>

                {/* Progress bars */}
                <div className="space-y-3">
                  {[5, 4, 3, 2, 1].map((stars, idx) => {
                    const count = ratingCounts[idx];
                    const pct =
                      totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                    return (
                      <div
                        key={stars}
                        className="flex items-center gap-3 text-xs"
                      >
                        <span className="w-12 text-muted-foreground font-medium flex items-center gap-1">
                          {stars}{" "}
                          <Star className="h-3 w-3 fill-gold text-gold inline" />
                        </span>
                        <div className="flex-1 h-2 bg-background border border-border/40 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-muted-foreground font-semibold">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reviews List */}
              <div className="lg:col-span-2 space-y-8">
                <div className="flex justify-between items-center border-b border-border/40 pb-4">
                  <h3 className="font-serif text-2xl text-primary flex items-center gap-2">
                    <MessageSquare className="h-6 w-6" /> Reviews (
                    {totalReviews})
                  </h3>
                  <Button
                    onClick={() => setIsWriteModalOpen(true)}
                    className="bg-primary hover:bg-navy-light text-white rounded-full px-5 h-10 text-xs font-semibold cursor-pointer flex items-center gap-2"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Write a Review
                  </Button>
                </div>

                {/* Modal form */}
                <Dialog
                  open={isWriteModalOpen}
                  onOpenChange={setIsWriteModalOpen}
                >
                  <DialogContent className="sm:max-w-md bg-white border border-border rounded-sm p-6">
                    <DialogHeader>
                      <DialogTitle className="font-serif text-primary text-2xl">
                        Write a Customer Review
                      </DialogTitle>
                      <DialogDescription className="font-body text-sm text-muted-foreground mt-1">
                        Share your authentic thoughts and rating about this
                        premium fragrance.
                      </DialogDescription>
                    </DialogHeader>
                    <form
                      onSubmit={handleSubmitReview}
                      className="space-y-4 mt-2"
                    >
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-muted-foreground font-body font-semibold mb-2">
                          Your Rating
                        </label>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              onClick={() => setReviewRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(null)}
                              className="text-gold cursor-pointer transition-transform hover:scale-110"
                            >
                              <Star
                                className={cn(
                                  "h-6 w-6 transition-all",
                                  star <= (hoverRating ?? reviewRating)
                                    ? "fill-gold text-gold"
                                    : "text-border fill-transparent",
                                )}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs uppercase tracking-wider text-muted-foreground font-body font-semibold mb-1.5">
                            Name
                          </label>
                          <input
                            type="text"
                            required
                            value={reviewName}
                            onChange={(e) => setReviewName(e.target.value)}
                            placeholder="Your Name"
                            className="w-full text-sm bg-background border border-border px-4 py-2.5 focus:outline-none focus:border-primary transition-all font-body text-primary rounded-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs uppercase tracking-wider text-muted-foreground font-body font-semibold mb-1.5">
                            Email (Private)
                          </label>
                          <input
                            type="email"
                            value={reviewEmail}
                            onChange={(e) => setReviewEmail(e.target.value)}
                            placeholder="your.email@example.com"
                            className="w-full text-sm bg-background border border-border px-4 py-2.5 focus:outline-none focus:border-primary transition-all font-body text-primary rounded-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs uppercase tracking-wider text-muted-foreground font-body font-semibold mb-1.5">
                          Review Comment
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Write your experience, thoughts and feedback..."
                          className="w-full text-sm bg-background border border-border px-4 py-2.5 focus:outline-none focus:border-primary transition-all leading-relaxed text-primary rounded-sm"
                        />
                      </div>

                      <Button
                        type="submit"
                        className="bg-primary hover:bg-navy-light text-white rounded-full px-6 h-11 text-sm font-semibold cursor-pointer w-full mt-2"
                      >
                        Submit Review
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>

                {/* Reviews List Grid */}
                <div className="space-y-6">
                  {dbReviews.length > 0 ? (
                    dbReviews.map((review) => {
                      const initials = review.reviewerName
                        ? review.reviewerName
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()
                        : "U";

                      return (
                        <div
                          key={review.id}
                          className="rounded-sm bg-cream p-6 border border-border/40 shadow-soft hover:shadow-md transition-all duration-300"
                        >
                          <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-body text-xs font-semibold text-primary shrink-0">
                              {initials}
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <h4 className="font-body text-sm font-bold text-primary">
                                    {review.reviewerName}
                                  </h4>
                                  <div className="flex items-center gap-0.5 text-gold mt-0.5">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                      <Star
                                        key={i}
                                        className={cn(
                                          "h-3.5 w-3.5",
                                          i < review.rating
                                            ? "fill-gold text-gold"
                                            : "text-border fill-transparent",
                                        )}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <span className="text-xs text-muted-foreground flex items-center gap-1 font-body font-semibold">
                                  <Calendar className="h-3 w-3" />{" "}
                                  {new Date(
                                    review.createdAt,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground leading-relaxed">
                                {review.comment}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-10 rounded-sm bg-cream border border-dashed border-border/60">
                      <p className="text-muted-foreground text-sm font-semibold">
                        No reviews yet. Be the first to share your thoughts!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Similar Products Grid */}
        {similar.length > 0 && (
          <section className="mt-24">
            <h2 className="font-serif text-3xl text-primary mb-8 select-none">
              You may also love
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {similar.map((x) => (
                <ProductCard key={x.id} product={x} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
