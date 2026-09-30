"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getWishlistAction, WishlistItem } from "@/actions/wishlist";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/shop/ProductCard";
import { Heart } from "lucide-react";
import { StoreProduct } from "@/actions/store";
import { useWishlist, wishlistStore } from "@/store/wishlist";

export default function WishlistPage() {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const wishedIds = useWishlist((s) => s.ids);

  useEffect(() => {
    async function loadWishlist() {
      const response = await getWishlistAction();
      if (response.success && response.data) {
        setWishlistItems(response.data);
        wishlistStore.setIds(response.data.map((item) => item.product.id));
      }
      setLoading(false);
    }
    loadWishlist();
  }, []);

  const activeItems = wishlistItems.filter((item) =>
    wishedIds.includes(item.product.id),
  );

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse font-sans">
        <div className="rounded-sm bg-white px-5 py-4 border border-neutral-200 space-y-2 shadow-none">
          <div className="h-6 w-32 bg-neutral-200 rounded-sm" />
          <div className="h-3.5 w-20 bg-neutral-200 rounded-sm" />
        </div>
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-sm bg-white p-3 border border-neutral-200 space-y-3 shadow-none">
              <div className="aspect-square bg-neutral-200 rounded-sm w-full" />
              <div className="space-y-1.5">
                <div className="h-4 w-3/4 bg-neutral-200 rounded-sm" />
                <div className="h-3 w-1/2 bg-neutral-200 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="rounded-sm bg-white p-12 border border-neutral-200 text-center font-sans shadow-none">
        <div className="h-14 w-14 rounded-full bg-neutral-100 border border-neutral-200 grid place-items-center mx-auto">
          <Heart className="h-6 w-6 text-neutral-400" />
        </div>
        <h1 className="mt-4 text-base font-bold text-neutral-900">
          Your wishlist is empty
        </h1>
        <p className="mt-1 text-xs text-neutral-500">
          Save pieces you love to keep track of them easily.
        </p>
        <Button
          asChild
          className="mt-5 rounded-sm bg-[#1F0A38] hover:bg-[#2D124D] text-white h-9 px-5 text-xs font-medium cursor-pointer shadow-none"
        >
          <Link href="/shop">Browse the Shop</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      <div className="rounded-sm bg-white px-5 py-4 border border-neutral-200 shadow-none">
        <h1 className="text-base font-bold text-neutral-900">Wishlist</h1>
        <p className="mt-0.5 text-xs text-neutral-500">
          {activeItems.length} {activeItems.length === 1 ? "piece" : "pieces"}{" "}
          saved
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {activeItems.map((item) => {
          const prod = item.product as any;
          const storeProduct: StoreProduct = {
            id: prod.id,
            name: prod.name,
            slug: prod.slug,
            discountRate: prod.discountRate,
            regularPrice: prod.regularPrice,
            sellingPrice: prod.sellingPrice,
            stock: prod.stock,
            images: prod.images,
            badge: prod.badge as any,
            category: prod.category,
            subcategory: prod.subcategory ?? null,
            rating: prod.rating,
            reviewCount: prod.reviewCount,
            brand: prod.brand || null,
            variants: prod.variants || [],
          };
          return <ProductCard key={item.product.id} product={storeProduct} />;
        })}
      </div>
    </div>
  );
}
