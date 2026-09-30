"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ShoppingBag, Truck, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("id") || "";

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-background font-sans py-16 px-4">
      <div className="max-w-md w-full bg-card border border-border/40 p-8 text-center rounded-sm shadow-soft">
        
        {/* Success Icon */}
        <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="size-8" />
        </div>

        {/* Heading */}
        <h1 className="font-serif text-3xl text-primary font-normal mb-2">
          Order Confirmed
        </h1>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-6">
          Thank you for your purchase
        </p>

        {/* Order Details box */}
        {orderId && (
          <div className="bg-cream/40 border border-border/30 rounded-sm p-4 mb-8 text-left space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
              Order Identifier
            </span>
            <span className="font-mono text-sm font-semibold text-primary block truncate">
              {orderId}
            </span>
          </div>
        )}

        <p className="text-sm text-muted-foreground mb-8 font-medium leading-relaxed">
          Your order has been received and is currently being processed. You can track its live fulfillment status using our order tracking tool.
        </p>

        {/* Actions buttons */}
        <div className="space-y-3">
          {orderId && (
            <Button
              asChild
              className="w-full h-12 rounded-full bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold tracking-wider uppercase transition cursor-pointer"
            >
              <Link href={`/orders/${orderId}`}>
                <Truck className="size-3.5 mr-2" /> Track Order Status
              </Link>
            </Button>
          )}
          
          <Button
            asChild
            variant="outline"
            className="w-full h-12 rounded-full border-border text-primary hover:bg-secondary text-xs font-semibold tracking-wider uppercase transition cursor-pointer"
          >
            <Link href="/shop">
              <ShoppingBag className="size-3.5 mr-2" /> Continue Shopping
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary size-8" />
      </div>
    }>
      <ConfirmationContent />
    </Suspense>
  );
}
