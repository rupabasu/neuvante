"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart, cartStore } from "@/store/cart";
import { findProduct } from "@/data/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, X, ShoppingBag, ArrowRight } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { validateCouponAction } from "@/actions/store";

export default function CartPage() {
  const cartItems = useCart((s) => s.items);
  const setQty = cartStore.setQty;
  const remove = cartStore.removeItem;

  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [isValidating, setIsValidating] = useState(false);

  const items = cartItems
    .map((item) => {
      const cached = item.name ? {
        id: item.id,
        name: item.name,
        price: item.price ?? 0,
        regularPrice: item.regularPrice,
        image: item.image ?? "/products/placeholder.jpg",
        slug: item.slug ?? "",
        category: item.categoryName ?? "Uncategorized"
      } : undefined;

      const product = cached || findProduct(String(item.id));

      return {
        qty: item.qty,
        product,
      };
    })
    .filter((item) => item.product !== undefined) as {
    qty: number;
    product: {
      id: string | number;
      name: string;
      price: number;
      regularPrice?: number;
      image: string;
      slug: string;
      category: string;
    };
  }[];

  const subtotal = items.reduce(
    (acc, { product, qty }) => acc + product.price * qty,
    0,
  );

  // Reset coupon state if cart quantities or items change to ensure spend constraints are met
  useEffect(() => {
    if (discount > 0) {
      setDiscount(0);
      setCoupon("");
      toast.info("Cart updated. Please re-apply your coupon code.");
    }
  }, [subtotal]);

  const shipping = subtotal >= 5000 || subtotal === 0 ? 0 : 60;
  const total = subtotal - discount + shipping;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="h-20 w-20 rounded-full bg-neutral-100 grid place-items-center mx-auto">
          <ShoppingBag className="h-8 w-8 text-neutral-900" />
        </div>
        <h1 className="mt-6 font-serif text-3xl text-neutral-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Let's find something handmade for you.
        </p>
        <Button
          asChild
          className="mt-6 rounded-[4px] bg-[#1F0A38] hover:bg-[#280E46] h-11 px-7 text-white font-medium cursor-pointer"
        >
          <Link href="/shop">Browse the shop</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-4xl text-[#1F0A38]">Your cart</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {items.length} {items.length === 1 ? "item" : "items"}
      </p>

      <div className="mt-10 grid lg:grid-cols-[1fr_380px] gap-10">
        <div className="space-y-4">
          {items.map(({ product, qty }) => (
            <div
              key={product.id}
              className="rounded-[4px] bg-card p-4 border border-border shadow-soft flex gap-4 items-center"
            >
              <Link
                href={`/shop/${product.slug}`}
                className="h-24 w-24 rounded-[4px] overflow-hidden bg-secondary/40 shrink-0 relative"
              >
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/shop/${product.slug}`}
                  className="font-display text-sm text-neutral-900 font-semibold truncate block"
                >
                  {product.name}
                </Link>
                <div className="text-xs text-muted-foreground mt-0.5 capitalize">
                  {(product.category || "").replace("-", " ")}
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex items-center rounded-full bg-secondary">
                    <button
                      onClick={() => setQty(product.id, qty - 1)}
                      className="h-8 w-8 grid place-items-center cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <div className="w-7 text-center text-sm">{qty}</div>
                    <button
                      onClick={() => setQty(product.id, qty + 1)}
                      className="h-8 w-8 grid place-items-center cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-serif text-lg text-neutral-900 font-semibold">
                  ৳{(product.price * qty).toFixed(0)}
                </div>
                <button
                  onClick={() => remove(product.id)}
                  className="mt-2 text-muted-foreground hover:text-red-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="rounded-[4px] bg-card p-6 border border-border shadow-soft h-fit sticky top-24 space-y-4">
          <h2 className="font-serif text-2xl text-[#1F0A38]">Order summary</h2>

          <div className="flex gap-2">
            <Input
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              placeholder="Coupon code"
              className="rounded-[4px] bg-secondary/40 border-border"
            />
            <Button
              onClick={async () => {
                if (!coupon.trim()) {
                  toast.error("Please enter a coupon code");
                  return;
                }
                setIsValidating(true);
                const toastId = toast.loading("Verifying coupon...");
                try {
                  const res = await validateCouponAction(coupon, subtotal);
                  if (res.success && res.data) {
                    setDiscount(res.data.discountAmount);
                    toast.success(
                      `Coupon "${res.data.code}" applied! Saved ৳${res.data.discountAmount.toFixed(2)}`,
                      { id: toastId }
                    );
                  } else {
                    setDiscount(0);
                    toast.error(res.error || "Invalid coupon code", { id: toastId });
                  }
                } catch (err) {
                  console.error(err);
                  toast.error("An error occurred while validating coupon", { id: toastId });
                } finally {
                  setIsValidating(false);
                }
              }}
              disabled={isValidating}
              variant="outline"
              className="rounded-[4px] cursor-pointer"
            >
              {isValidating ? "Applying..." : "Apply"}
            </Button>
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-border/60">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>৳{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount</span>
                <span>−৳{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : `৳${shipping}`}</span>
            </div>
            <div className="flex justify-between font-serif text-xl text-[#1F0A38] font-bold pt-3 border-t border-border/60">
              <span>Total</span>
              <span>৳{total.toFixed(2)}</span>
            </div>
          </div>

          <Button
            asChild
            className="w-full h-12 rounded-[4px] bg-[#1F0A38] hover:bg-[#280E46] text-white cursor-pointer font-medium"
          >
            <Link href={discount > 0 ? `/checkout?coupon=${coupon}` : "/checkout"}>
              Checkout <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Free shipping on orders over ৳5000
          </p>
        </aside>
      </div>
    </div>
  );
}
