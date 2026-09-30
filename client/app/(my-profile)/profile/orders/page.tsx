"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCustomerOrdersAction, Order } from "@/actions/orders";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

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

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      const response = await getCustomerOrdersAction({ limit: 50 });
      if (response.success && response.data) {
        setOrders(response.data.orders);
      }
      setLoading(false);
    }
    loadOrders();
  }, []);

  const mapStatus = (status: string) => {
    switch (status) {
      case "PENDING":
        return { label: "Pending", className: "bg-neutral-100 text-neutral-800 border border-neutral-200" };
      case "PROCESSING":
        return { label: "Processing", className: "bg-blue-50 text-blue-700 border border-blue-200" };
      case "SHIPPED":
        return { label: "Shipped", className: "bg-amber-50 text-amber-700 border border-amber-200" };
      case "ON_THE_WAY":
        return { label: "Out for delivery", className: "bg-amber-100 text-amber-800 border border-amber-300" };
      case "DELIVERED":
        return { label: "Delivered", className: "bg-emerald-50 text-emerald-700 border border-emerald-200" };
      case "CANCELLED":
        return { label: "Cancelled", className: "bg-red-50 text-red-700 border border-red-200" };
      default:
        return { label: status, className: "bg-neutral-100 text-neutral-800 border border-neutral-200" };
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse font-sans">
        <div className="rounded-sm bg-white p-5 border border-neutral-200 space-y-2 shadow-none">
          <div className="h-5 w-40 bg-neutral-200 rounded-sm" />
          <div className="h-3.5 w-56 bg-neutral-200 rounded-sm" />
        </div>
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="rounded-sm bg-white p-5 border border-neutral-200 space-y-3 shadow-none">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <div className="h-3 w-20 bg-neutral-200 rounded-sm" />
                <div className="h-5 w-28 bg-neutral-200 rounded-sm" />
              </div>
              <div className="h-5 w-16 bg-neutral-200 rounded-full" />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-2">
                <div className="h-12 w-12 rounded-sm bg-neutral-200" />
                <div className="h-12 w-12 rounded-sm bg-neutral-200" />
              </div>
              <div className="ml-auto text-right space-y-1">
                <div className="h-3 w-10 bg-neutral-200 rounded-sm ml-auto" />
                <div className="h-5 w-14 bg-neutral-200 rounded-sm ml-auto" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      <div className="rounded-sm bg-white p-5 border border-neutral-200 shadow-none">
        <h2 className="font-sans text-base font-bold text-neutral-900">Order history</h2>
        <p className="text-xs text-neutral-500 mt-0.5">Track and manage your recent orders.</p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-sm bg-white p-10 border border-neutral-200 shadow-none text-center text-xs text-neutral-500 font-medium">
          No orders found. Once you place an order, it will appear here.
        </div>
      ) : (
        orders.map((o) => {
          const statusInfo = mapStatus(o.status);
          const itemsCount = o.orderItems?.length || 0;
          return (
            <Link
              key={o.id}
              href={`/profile/orders/${o.id}`}
              className="block rounded-sm bg-white p-5 border border-neutral-200 hover:border-neutral-400 transition shadow-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-xs text-neutral-400">Order #{o.id.slice(0, 8)}</div>
                  <div className="font-sans text-sm font-bold text-neutral-900 mt-0.5">{formatDate(o.createdAt)}</div>
                </div>
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-full px-2.5 py-0.5 capitalize font-sans text-[11px] font-semibold shadow-none",
                    statusInfo.className
                  )}
                >
                  {statusInfo.label}
                </Badge>
              </div>

              <div className="mt-4 flex items-center gap-3 border-t border-neutral-100 pt-3">
                {o.orderItems && o.orderItems.length > 0 ? (
                  <div className="flex gap-2">
                    {o.orderItems.slice(0, 3).map((item, idx) => {
                      const imageSrc = item.product?.images?.[0] || "/placeholder.jpg";
                      return (
                        <div key={idx} className="h-12 w-12 rounded-sm overflow-hidden bg-neutral-100 relative shrink-0 border border-neutral-200">
                          <Image src={imageSrc} alt={item.productName} fill className="object-cover" />
                        </div>
                      );
                    })}
                    {o.orderItems.length > 3 && (
                      <div className="h-12 w-12 rounded-sm bg-neutral-100 text-neutral-900 font-bold text-xs flex items-center justify-center border border-neutral-200 shrink-0">
                        +{o.orderItems.length - 3}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-neutral-400">No item previews available</div>
                )}
                <div className="ml-auto text-right font-sans">
                  <div className="text-[11px] text-neutral-500 font-medium">
                    {itemsCount} {itemsCount === 1 ? "item" : "items"}
                  </div>
                  <div className="font-mono text-base font-bold text-neutral-900">৳{parsePrice(o.amountPayable).toFixed(0)}</div>
                </div>
              </div>
            </Link>
          );
        })
      )}
    </div>
  );
}
