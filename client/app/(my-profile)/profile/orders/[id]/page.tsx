"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCustomerOrderAction, Order } from "@/actions/orders";
import { OrderTimeline } from "@/components/profile/OrderTimeline";
import { ArrowLeft } from "lucide-react";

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
        digitsStr += String(val.d[i]).padStart(7, "0");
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

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrder() {
      const response = await getCustomerOrderAction(id);
      if (response.success && response.data) {
        setOrder(response.data);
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
      <div className="space-y-4 animate-pulse font-sans">
        <div className="h-4 w-24 bg-neutral-200 rounded-sm" />
        
        <div className="rounded-sm bg-white p-5 border border-neutral-200 space-y-4 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-6 w-36 bg-neutral-200 rounded-sm" />
            <div className="h-3.5 w-20 bg-neutral-200 rounded-sm" />
          </div>
          <div className="h-3.5 w-28 bg-neutral-200 rounded-sm" />
          <div className="py-2">
            <div className="h-8 bg-neutral-200 rounded-full w-full" />
          </div>
        </div>

        <div className="rounded-sm bg-white p-5 border border-neutral-200 space-y-4 shadow-none">
          <div className="h-5 w-16 bg-neutral-200 rounded-sm" />
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="flex gap-3 items-center">
                <div className="h-12 w-12 rounded-sm bg-neutral-200 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-36 bg-neutral-200 rounded-sm" />
                  <div className="h-3 w-10 bg-neutral-200 rounded-sm" />
                </div>
                <div className="h-5 w-14 bg-neutral-200 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-sm bg-white p-6 border border-neutral-200 shadow-none font-sans">
        <h2 className="text-base font-bold text-neutral-900">Order not found</h2>
        <Link href="/profile/orders" className="mt-2 inline-block text-xs text-neutral-900 underline">Back to orders</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      <Link href="/profile/orders" className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 font-medium">
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      <div className="rounded-sm bg-white p-5 border border-neutral-200 shadow-none space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
          <h2 className="font-sans text-base font-bold text-neutral-900">Order #{order.id.slice(0, 8)}</h2>
          <span className="text-xs text-neutral-500 font-medium">{formatDate(order.createdAt)}</span>
        </div>
        <p className="text-xs text-neutral-500">Payment Method: <span className="font-semibold text-neutral-900">{order.paymentType}</span></p>

        <div className="pt-2">
          <OrderTimeline status={mapTimelineStatus(order.status)} />
        </div>
      </div>

      <div className="rounded-sm bg-white p-5 border border-neutral-200 shadow-none space-y-4">
        <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2.5">Purchased Items</h3>
        <div className="space-y-3 divide-y divide-neutral-100">
          {order.orderItems?.map((i, idx) => {
            const imageSrc = i.product?.images?.[0] || "/placeholder.jpg";
            return (
              <div key={idx} className="flex gap-3 items-center pt-3 first:pt-0">
                <div className="h-12 w-12 rounded-sm overflow-hidden bg-neutral-100 relative shrink-0 border border-neutral-200">
                  <Image src={imageSrc} alt={i.productName} fill className="object-cover" />
                </div>
                <div className="flex-1">
                  <div className="text-xs font-semibold text-neutral-900">{i.productName}</div>
                  <div className="text-[11px] text-neutral-500">Qty {i.quantity}</div>
                </div>
                <div className="font-mono text-sm font-bold text-neutral-900">৳{parsePrice(i.price) * i.quantity}</div>
              </div>
            );
          })}
        </div>
        <div className="pt-3 border-t border-neutral-200 flex justify-between items-center font-sans">
          <span className="text-xs font-semibold text-neutral-700">Total Payable</span>
          <span className="font-mono text-base font-bold text-neutral-900">৳{parsePrice(order.amountPayable).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
