"use client";

import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useCart, cartStore } from "@/store/cart";
import { findProduct } from "@/data/products";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Check, CreditCard, Truck, ShieldCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import Image from "next/image";
import { Roboto } from "next/font/google";
import { checkoutAction, validateCouponAction } from "@/actions/store";
import { getCurrentUser } from "@/actions/auth";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
});

const steps = ["Information", "Delivery", "Payment"] as const;

// Helper to safely parse Decimal values from backend that can be returned as objects
function parsePrice(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  if (typeof val === "object") {
    if (typeof val.toNumber === "function") {
      return val.toNumber();
    }
    if (val.d && Array.isArray(val.d) && val.e !== undefined && val.s !== undefined) {
      const sign = val.s;
      const exponent = val.e;
      let digitsStr = String(val.d[0]);
      for (let i = 1; i < val.d.length; i++) {
        digitsStr += String(val.d[i]).padStart(7, '0');
      }
      const num = parseFloat(digitsStr);
      if (isNaN(num)) return 0;
      return sign * (num / Math.pow(10, digitsStr.length - 1)) * Math.pow(10, exponent);
    }
    if (val.c && Array.isArray(val.c)) {
      const sign = val.s || 1;
      const exp = val.e || 0;
      let digits = val.c.join("");
      const parsed =
        parseFloat(digits) * Math.pow(10, exp - digits.length + 1) * sign;
      return isNaN(parsed) ? 0 : parsed;
    }
  }
  return parseFloat(String(val)) || 0;
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const couponParam = searchParams.get("coupon") || "";

  const [step, setStep] = useState(0);
  const cartItems = useCart((s) => s.items);
  const clear = cartStore.clearCart;

  const [couponCode, setCouponCode] = useState(couponParam);
  const [discount, setDiscount] = useState(0);

  // Manual payment states
  const [bkashNumber, setBkashNumber] = useState("");
  const [trxId, setTrxId] = useState("");

  // Form states
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    country: "Bangladesh",
    deliveryMethod: "standard", // standard, express, pickup
    paymentMethod: "cod", // cod, card, paypal
  });

  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);

  // Autofill user details if logged in
  useEffect(() => {
    async function autofillUser() {
      const response = await getCurrentUser();
      if (response.success && response.user) {
        const nameParts = response.user.name.split(" ");
        setForm((f) => ({
          ...f,
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          email: response.user.email || "",
          phone: response.user.phone || "",
        }));
      }
    }
    autofillUser();
  }, []);

  // Map local storage cart items (supports DB metadata or mock data fallback)
  const items = cartItems
    .map((item) => {
      const cached = item.name
        ? {
            id: item.id,
            name: item.name,
            price: item.price ?? 0,
            regularPrice: item.regularPrice,
            image: item.image ?? "/products/placeholder.jpg",
            slug: item.slug ?? "",
            category: item.categoryName ?? "Uncategorized",
          }
        : undefined;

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

  // Auto-validate coupon code passed from Cart page
  useEffect(() => {
    if (couponParam && subtotal > 0) {
      validateCouponAction(couponParam, subtotal).then((res) => {
        if (res.success && res.data) {
          setDiscount(res.data.discountAmount);
          setCouponCode(res.data.code);
          toast.success(
            `Applied coupon "${res.data.code}"! Saved ৳${res.data.discountAmount.toFixed(2)}`,
          );
        } else {
          toast.error(res.error || "Applied coupon could not be verified.");
          setCouponCode("");
          setDiscount(0);
        }
      });
    }
  }, [couponParam, subtotal]);

  // Calculate delivery charge based on chosen method
  let shipping = 60;
  if (form.deliveryMethod === "pickup") {
    shipping = 0;
  } else if (form.deliveryMethod === "express") {
    shipping = 150;
  } else {
    shipping = subtotal >= 5000 || subtotal === 0 ? 0 : 60;
  }
  const total = subtotal - discount + shipping;

  const validateStep = () => {
    if (step === 0) {
      if (!form.firstName.trim()) {
        toast.error("First name is required");
        return false;
      }
      if (!form.lastName.trim()) {
        toast.error("Last name is required");
        return false;
      }
      if (!form.phone.trim()) {
        toast.error("Phone number is required");
        return false;
      }
      if (!form.address.trim()) {
        toast.error("Address is required");
        return false;
      }
      if (!form.city.trim()) {
        toast.error("City is required");
        return false;
      }
      if (!form.postalCode.trim()) {
        toast.error("Postal code is required");
        return false;
      }
      if (!form.country.trim()) {
        toast.error("Country is required");
        return false;
      }
    }
    return true;
  };

  const next = () => {
    if (validateStep()) {
      setStep((s) => Math.min(s + 1, 2));
    }
  };

  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }

    // Validate manual bKash entries
    if (form.paymentMethod === "bkash") {
      if (!bkashNumber.trim()) {
        toast.error("bKash Sender Number is required");
        return;
      }
      if (!/^(?:\+88)?01[3-9]\d{8}$/.test(bkashNumber.trim())) {
        toast.error("Please enter a valid Bangladeshi phone number (11 digits)");
        return;
      }
      if (!trxId.trim()) {
        toast.error("Transaction ID (TrxID) is required");
        return;
      }
    }

    setSubmitting(true);

    const payload = {
      customerName: `${form.firstName} ${form.lastName}`.trim(),
      customerPhone: form.phone,
      customerEmail: form.email || undefined,
      shippingAddress: `${form.address}, ${form.city}, ${form.postalCode}, ${form.country}`,
      deliveryCharge: shipping,
      couponCode: couponCode || undefined,
      paymentType:
        form.paymentMethod === "cod" ? ("COD" as const) : ("PAID" as const),
      paymentMethod:
        form.paymentMethod === "bkash" ? ("MFS" as const) : ("CASH" as const),
      mfsTxid:
        form.paymentMethod === "bkash" ? trxId.trim() : undefined,
      bkashNumber:
        form.paymentMethod === "bkash" ? bkashNumber.trim() : undefined,
      trxId:
        form.paymentMethod === "bkash" ? trxId.trim() : undefined,
      items: items.map((item) => {
        const idParts = String(item.product.id).split("-");
        const productId = idParts.length >= 10 ? idParts.slice(0, 5).join("-") : String(item.product.id);
        const variantId = idParts.length >= 10 ? idParts.slice(5).join("-") : undefined;
        return {
          productId,
          variantId,
          quantity: item.qty,
        };
      }),
    };

    const result = await checkoutAction(payload);

    if (result.success && result.data) {
      toast.success("Order placed successfully!");
      clear();
      router.push(`/order-confirmed?id=${result.data.id}`);
    } else {
      toast.error(result.error || "Failed to place order. Please try again.");
    }
    setSubmitting(false);
  };

  // If order was successfully placed, show Confirmation Screen
  if (placedOrder) {
    return (
      <div className={cn("mx-auto max-w-2xl px-4 py-16 text-center animate-fade-in", roboto.className)}>
        <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 grid place-items-center mx-auto mb-6">
          <Check className="h-8 w-8" />
        </div>
        <h1 className="font-serif text-4xl text-neutral-900">
          Thank you for your order!
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your order has been placed successfully. We are preparing it with
          care.
        </p>

        <div className="mt-8 rounded-3xl bg-card p-6 shadow-soft text-left space-y-4 border border-border/40">
          <div className="flex justify-between items-center pb-4 border-b border-border/60">
            <div>
              <span className="text-xs text-muted-foreground uppercase font-display">
                Order ID
              </span>
              <div className="font-display font-semibold text-neutral-900 text-base sm:text-lg mt-0.5">
                {placedOrder.id}
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground uppercase font-display">
                Date
              </span>
              <div className="font-display text-sm mt-0.5">
                {new Date(placedOrder.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-muted-foreground uppercase font-display block mb-1">
              Shipping details
            </span>
            <div className="text-sm font-semibold text-neutral-900">
              {placedOrder.customerName}
            </div>
            <div className="text-xs text-muted-foreground">
              {placedOrder.customerPhone}
            </div>
            <div className="text-xs text-muted-foreground leading-relaxed">
              {placedOrder.shippingAddress}
            </div>
          </div>

          <div className="pt-4 border-t border-border/60 space-y-1">
            <span className="text-xs text-muted-foreground uppercase font-display block mb-1">
              Payment details
            </span>
            <div className="text-sm font-semibold text-neutral-900">
              {placedOrder.paymentMethod === "CASH" ? "Cash on Delivery" : `${placedOrder.paymentMethod === "BKASH" ? "bKash" : placedOrder.paymentMethod === "NAGAD" ? "Nagad" : placedOrder.paymentMethod === "ROCKET" ? "Rocket" : "Manual MFS"} Payment`}
            </div>
            {["MFS", "BKASH", "NAGAD", "ROCKET"].includes(placedOrder.paymentMethod) && (
              <div className="space-y-1.5 mt-2">
                {placedOrder.bkashNumber && (
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium text-muted-foreground/80">
                      {placedOrder.paymentMethod === "BKASH" ? "bKash" : placedOrder.paymentMethod === "NAGAD" ? "Nagad" : placedOrder.paymentMethod === "ROCKET" ? "Rocket" : "bKash"} Number:
                    </span>{" "}
                    <span className="font-semibold text-neutral-900">{placedOrder.bkashNumber}</span>
                  </div>
                )}
                {placedOrder.trxId && (
                  <div className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-muted-foreground/80">Transaction ID:</span>{" "}
                    <span className="font-mono bg-neutral-100 text-neutral-900 px-1.5 py-0.5 rounded text-[11px] font-semibold border border-neutral-200">{placedOrder.trxId}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border/60 space-y-2">
            <span className="text-xs text-muted-foreground uppercase font-display block mb-1">
              Items
            </span>
            {placedOrder.orderItems?.map((item: any) => (
              <div
                key={item.id}
                className="flex justify-between items-center text-sm"
              >
                <span className="text-muted-foreground truncate max-w-[70%]">
                  {item.productName}{" "}
                  <span className="text-neutral-900 font-medium">
                    x{item.quantity}
                  </span>
                </span>
                <span className="font-serif text-neutral-900 font-semibold">
                  ৳{parsePrice(item.price).toFixed(0)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-border/60 flex justify-between items-center">
            <span className="font-display text-sm font-semibold text-neutral-900">
              Amount Payable
            </span>
            <span className="font-serif text-xl text-neutral-900 font-bold">
              ৳{parsePrice(placedOrder.amountPayable).toFixed(0)}
            </span>
          </div>
        </div>

        <Button
          asChild
          className="mt-8 rounded-[4px] bg-[#1F0A38] hover:bg-[#280E46] h-11 px-8 text-white cursor-pointer font-medium"
        >
          <Link href="/shop">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12", roboto.className)}>
      <h1 className="font-serif text-4xl text-[#1F0A38]">Checkout</h1>

      <ol className="mt-8 flex items-center gap-2 sm:gap-4">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-3 flex-1">
            <div
              className={cn(
                "h-9 w-9 rounded-full grid place-items-center text-sm border-2 transition",
                i <= step
                  ? "bg-[#1F0A38] border-[#1F0A38] text-white"
                  : "bg-card border-border text-muted-foreground",
              )}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span
              className={cn(
                "hidden sm:block text-sm font-display",
                i <= step ? "text-[#1F0A38] font-semibold" : "text-muted-foreground",
              )}
            >
              {s}
            </span>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-px",
                  i < step ? "bg-[#1F0A38]" : "bg-border",
                )}
              />
            )}
          </li>
        ))}
      </ol>

      <div className="mt-10 grid lg:grid-cols-[1fr_400px] gap-10">
        <div className="rounded-[4px] bg-card p-8 border border-border shadow-soft space-y-5">
          {step === 0 && (
            <>
              <h2 className="font-serif text-2xl text-neutral-900">
                Your information
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field
                  label="First name"
                  placeholder="Amelia"
                  value={form.firstName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, firstName: e.target.value }))
                  }
                />
                <Field
                  label="Last name"
                  placeholder="Rose"
                  value={form.lastName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, lastName: e.target.value }))
                  }
                />
              </div>
              <Field
                label="Email (Optional)"
                placeholder="you@email.com"
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />
              <Field
                label="Phone"
                placeholder="+880 1700 000000"
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
              />
              <Field
                label="Address"
                placeholder="Road 4, House 12, Banani"
                value={form.address}
                onChange={(e) =>
                  setForm((f) => ({ ...f, address: e.target.value }))
                }
              />
              <div className="grid sm:grid-cols-3 gap-4">
                <Field
                  label="City"
                  placeholder="Dhaka"
                  value={form.city}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, city: e.target.value }))
                  }
                />
                <Field
                  label="Postal code"
                  placeholder="1213"
                  value={form.postalCode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, postalCode: e.target.value }))
                  }
                />
                <Field
                  label="Country"
                  placeholder="Bangladesh"
                  value={form.country}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, country: e.target.value }))
                  }
                />
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="font-serif text-2xl text-neutral-900">Delivery method</h2>
              <RadioGroup
                value={form.deliveryMethod}
                onValueChange={(val) =>
                  setForm((f) => ({ ...f, deliveryMethod: val }))
                }
                className="space-y-3"
              >
                {[
                  {
                    id: "standard",
                    title: "Inside Dhaka",
                    sub: "3-5 business days",
                    price: "৳60",
                  },
                  {
                    id: "express",
                    title: "Outside Dhaka",
                    sub: "1-2 business days",
                    price: "৳150",
                  },
                  {
                    id: "pickup",
                    title: "Studio pickup",
                    sub: "Dhaka studio only",
                    price: "Free",
                  },
                ].map((o) => (
                  <Label
                    key={o.id}
                    htmlFor={o.id}
                    className="flex items-center gap-4 rounded-2xl border border-border p-4 cursor-pointer hover:bg-secondary/40 has-[[data-state=checked]]:border-neutral-900 has-[[data-state=checked]]:bg-neutral-100"
                  >
                    <RadioGroupItem value={o.id} id={o.id} />
                    <div className="flex-1">
                      <div className="font-display text-sm text-neutral-900 font-medium">
                        {o.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {o.sub}
                      </div>
                    </div>
                    <div className="font-serif text-neutral-900 font-semibold">{o.price}</div>
                  </Label>
                ))}
              </RadioGroup>
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="font-serif text-2xl text-neutral-900">Payment</h2>
              <RadioGroup
                value={form.paymentMethod}
                onValueChange={(val) =>
                  setForm((f) => ({ ...f, paymentMethod: val }))
                }
                className="space-y-3"
              >
                {[
                  { id: "cod", title: "Cash on delivery", icon: Truck },
                  {
                    id: "bkash",
                    title: "Manual bKash Payment",
                    icon: CreditCard,
                  },
                ].map((o) => (
                  <Label
                    key={o.id}
                    htmlFor={o.id}
                    className="flex items-center gap-4 rounded-2xl border border-border p-4 cursor-pointer has-[[data-state=checked]]:border-neutral-900 has-[[data-state=checked]]:bg-neutral-100"
                  >
                    <RadioGroupItem value={o.id} id={o.id} />
                    <o.icon className="h-4 w-4 text-neutral-900" />
                    <div className="font-display text-sm text-neutral-900 font-medium">
                      {o.title}
                    </div>
                  </Label>
                ))}
              </RadioGroup>

              {form.paymentMethod === "bkash" && (
                <div className="space-y-4 pt-5 p-5 rounded-2xl border border-neutral-200 bg-neutral-50 animate-fade-in font-sans">
                  <div className="text-xs text-neutral-900 space-y-1.5 leading-relaxed bg-white border border-neutral-200 p-4 rounded-xl shadow-2xs">
                    <span className="font-bold block text-sm text-neutral-900 mb-1">bKash Payment Guide:</span>
                    <div>1. Go to your bKash app or dial <code className="font-mono bg-neutral-100 px-1 py-0.5 rounded text-neutral-800">*247#</code></div>
                    <div>2. Select <span className="font-bold">Send Money</span></div>
                    <div>3. Enter our Personal Number: <span className="font-mono font-bold select-all bg-neutral-100 text-neutral-900 px-1.5 py-0.5 rounded">+880 1700 000000</span></div>
                    <div>4. Enter Amount: <span className="font-bold">৳{total.toFixed(2)}</span></div>
                    <div>5. Enter your PIN and complete transaction.</div>
                    <div className="text-[11px] text-muted-foreground mt-2 font-medium">Please enter your sending bKash number and 10-digit transaction ID below.</div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field
                      label="Your bKash Number"
                      placeholder="e.g. 01700000000"
                      value={bkashNumber}
                      onChange={(e) => setBkashNumber(e.target.value)}
                    />
                    <Field
                      label="Transaction ID (TrxID)"
                      placeholder="e.g. AM78K92L8X"
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex gap-3 pt-4">
            {step > 0 && (
              <Button
                variant="outline"
                className="rounded-[4px] cursor-pointer"
                onClick={back}
              >
                Back
              </Button>
            )}
            {step < 2 ? (
              <Button
                className="rounded-[4px] bg-[#1F0A38] hover:bg-[#280E46] ml-auto h-11 px-7 cursor-pointer text-white font-medium"
                onClick={next}
              >
                Continue
              </Button>
            ) : (
              <Button
                disabled={submitting}
                className="rounded-[4px] bg-[#1F0A38] hover:bg-[#280E46] ml-auto h-11 px-7 cursor-pointer text-white flex items-center gap-2 font-medium"
                onClick={handlePlaceOrder}
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                )}
                Place order · ৳{total.toFixed(2)}
              </Button>
            )}
          </div>
        </div>

        <aside className="rounded-[4px] bg-card p-6 border border-border shadow-soft h-fit space-y-4">
          <h2 className="font-serif text-xl text-[#1F0A38] font-bold">Order summary</h2>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map(({ product, qty }) => (
              <div key={product.id} className="flex gap-3 items-center">
                <div className="relative h-14 w-14 rounded-[4px] overflow-hidden bg-secondary/40 shrink-0">
                  <Image
                    src={product.image}
                    alt=""
                    fill
                    className="object-cover"
                  />
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-[#1F0A38] text-white text-[10px] grid place-items-center">
                    {qty}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-display text-neutral-900 font-medium truncate">
                    {product.name}
                  </div>
                </div>
                <div className="text-sm font-serif text-neutral-900 font-semibold">
                  ৳{(product.price * qty).toFixed(0)}
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-6">
                Cart is empty.{" "}
                <Link href="/shop" className="underline text-neutral-900">
                  Browse shop
                </Link>
              </div>
            )}
          </div>
          <div className="space-y-2 text-sm pt-3 border-t border-border/60">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>৳{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount ({couponCode})</span>
                <span>−৳{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : `৳${shipping}`}</span>
            </div>
            <div className="flex justify-between font-serif text-lg text-neutral-900 font-bold pt-2 border-t border-border/60">
              <span>Total</span>
              <span>৳{total.toFixed(2)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-xs font-display text-neutral-900 font-medium">{label}</label>
      <Input className="mt-1.5 h-11 rounded-xl" {...props} />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 text-center font-sans text-neutral-900 animate-pulse">
          Loading checkout details...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
