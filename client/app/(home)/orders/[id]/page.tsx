"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getStoreOrderAction } from "@/actions/store";
import { OrderTimeline } from "@/components/profile/OrderTimeline";
import { ArrowLeft, Loader2, Package, Check, Phone, Mail, MapPin } from "lucide-react";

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

export default function OrderTracking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadOrder() {
      setLoading(true);
      setError(null);
      const response = await getStoreOrderAction(id);
      if (response.success && response.data) {
        setOrder(response.data);
      } else {
        setError(response.error || "Order tracking details could not be found.");
      }
      setLoading(false);
    }
    loadOrder();
  }, [id]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const mapTimelineStatus = (status: string) => {
    switch (status) {
      case "PENDING":
        return "ordered";
      case "PROCESSING":
        return "packed";
      case "SHIPPED":
        return "shipped";
      case "ON_THE_WAY":
        return "out_for_delivery";
      case "DELIVERED":
        return "delivered";
      default:
        return "ordered";
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-primary size-8" />
        <p className="text-sm font-sans text-muted-foreground font-medium">Loading tracking timeline...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-5 py-24 text-center">
        <div className="h-16 w-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <Package className="size-6" />
        </div>
        <h2 className="font-serif text-2xl font-normal text-primary mb-3">Order Not Found</h2>
        <p className="text-sm text-muted-foreground mb-8 font-medium">
          We couldn't locate order details for "{id}". Double check the order reference ID and try again.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold tracking-wider uppercase transition cursor-pointer"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-12 font-sans space-y-6">
      
      {/* Back button */}
      <Link href="/shop" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary uppercase tracking-wider transition">
        <ArrowLeft className="h-4.5 w-4.5" /> Back to Shop
      </Link>

      {/* Timeline Card */}
      <div className="rounded-sm bg-card p-6 md:p-8 border border-border/40 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/20 pb-4 mb-6">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-0.5">
              Fulfillment Status
            </span>
            <h2 className="font-serif text-2xl md:text-3xl text-primary font-normal">Order #{order.id.slice(0, 8)}</h2>
          </div>
          <div className="text-left md:text-right">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-0.5">
              Placement Date
            </span>
            <span className="text-sm font-semibold text-primary">{formatDate(order.createdAt)}</span>
          </div>
        </div>

        <div className="py-6">
          <OrderTimeline status={mapTimelineStatus(order.status)} />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Items detail list */}
        <div className="md:col-span-2 rounded-sm bg-card p-6 border border-border/40 shadow-soft space-y-4">
          <h3 className="font-serif text-lg text-primary font-normal border-b border-border/20 pb-2">Purchased Items</h3>
          <div className="space-y-4 divide-y divide-border/20">
            {order.orderItems?.map((i: any, idx: number) => {
              const imageSrc = i.product?.images?.[0] || "/placeholder.jpg";
              return (
                <div key={idx} className="flex gap-4 items-center pt-4 first:pt-0">
                  <div className="h-16 w-16 rounded-sm overflow-hidden bg-secondary/40 relative shrink-0 border border-border/40">
                    <Image src={imageSrc} alt={i.productName} fill className="object-contain p-1" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-primary leading-tight">{i.productName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Qty {i.quantity}</div>
                  </div>
                  <div className="text-sm font-bold text-primary">৳{parsePrice(i.price) * i.quantity}</div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-border/40 pt-4 space-y-2 select-none">
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>Subtotal</span>
              <span>৳{parsePrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>Delivery Charge</span>
              <span>৳{parsePrice(order.deliveryCharge)}</span>
            </div>
            {parsePrice(order.discountApplied) > 0 && (
              <div className="flex justify-between text-xs font-semibold text-emerald-600">
                <span>Discount Applied</span>
                <span>-৳{parsePrice(order.discountApplied)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-primary pt-2 border-t border-border/20">
              <span>Total Payable</span>
              <span>৳{parsePrice(order.amountPayable)}</span>
            </div>
          </div>
        </div>

        {/* Shipping & Delivery detail */}
        <div className="rounded-sm bg-card p-6 border border-border/40 shadow-soft space-y-4 h-fit">
          <h3 className="font-serif text-lg text-primary font-normal border-b border-border/20 pb-2">Delivery Details</h3>
          
          <div className="space-y-4 text-xs font-medium text-muted-foreground">
            
            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider block text-primary/60">Recipient</span>
              <span className="text-sm font-semibold text-primary block">{order.customerName}</span>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider block text-primary/60">Contact info</span>
              <div className="flex items-center gap-1.5 text-primary leading-none">
                <Phone className="size-3.5 text-muted-foreground" /> {order.customerPhone}
              </div>
              {order.customerEmail && (
                <div className="flex items-center gap-1.5 text-primary leading-none mt-1">
                  <Mail className="size-3.5 text-muted-foreground" /> {order.customerEmail}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider block text-primary/60">Shipping address</span>
              <div className="flex items-start gap-1.5 text-primary">
                <MapPin className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span className="leading-normal">{order.shippingAddress}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider block text-primary/60">Payment Details</span>
              <div className="text-primary font-semibold capitalize mt-0.5">
                {order.paymentType} ({order.paymentMethod})
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
