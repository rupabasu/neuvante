"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Download,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  User,
  Loader2,
  CheckCircle2,
  Package,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getOrderAction,
  updateOrderStatusAction,
  updateOrderAction,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentStatus,
  type PaymentMethod,
} from "@/actions/orders";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { OrderDetailSkeleton } from "./OrderDetailSkeleton";
import { AddProductModal, type AddProductModalItem, type AddProductModalResult } from "./AddProductModal";

// Distinct modern status styles (slate-based premium palette)
const STATUS_BADGES: Record<OrderStatus, string> = {
  PENDING: "bg-neutral-100 text-neutral-800 border-neutral-250",
  PROCESSING: "bg-blue-50 text-blue-800 border-blue-200",
  SHIPPED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  ON_THE_WAY: "bg-amber-50 text-amber-800 border-amber-250",
  DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-250",
  CANCELLED: "bg-red-50 text-red-800 border-red-200",
};

interface OrderDetailClientProps {
  orderId: string;
  initialOrder?: Order | null;
}

function itemKey(item: OrderItem): string {
  if (item.variantId) return `${item.productId}_${item.variantId}`;
  if (item.customMl) return `${item.productId}_custom_${item.customMl}`;
  return `${item.productId}_${item.id}`;
}

export function OrderDetailClient({ orderId, initialOrder = null }: OrderDetailClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Primary Order state
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const isCancelled = order?.status === "CANCELLED";

  // Editable Customer Info
  const [customerName, setCustomerName] = useState(initialOrder?.customerName ?? "");
  const [customerPhone, setCustomerPhone] = useState(initialOrder?.customerPhone ?? "");
  const [customerEmail, setCustomerEmail] = useState(initialOrder?.customerEmail ?? "");

  // Editable Logistics Info
  const [shippingAddress, setShippingAddress] = useState(initialOrder?.shippingAddress ?? "");

  // Editable Status & Payment Info
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(initialOrder?.status ?? "PENDING");
  const [paymentType, setPaymentType] = useState<PaymentStatus>(initialOrder?.paymentType ?? "COD");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialOrder?.paymentMethod ?? "CASH");
  const [mfsTxid, setMfsTxid] = useState(initialOrder?.mfsTxid ?? "");
  const [bkashNumber, setBkashNumber] = useState(initialOrder?.bkashNumber ?? "");
  const [trxId, setTrxId] = useState(initialOrder?.trxId ?? "");

  // Editable Order Items state (locally modified for reactive pricing/recalculation)
  const [localItems, setLocalItems] = useState<OrderItem[]>(initialOrder?.orderItems ?? []);

  // Financial charges
  const [deliveryCharge, setDeliveryCharge] = useState(Number(initialOrder?.deliveryCharge ?? 0));
  const [discountApplied, setDiscountApplied] = useState(Number(initialOrder?.discountApplied ?? 0));
  const [amountPaid, setAmountPaid] = useState(Number(initialOrder?.amountPaid ?? 0));
  const [couponCode, setCouponCode] = useState(initialOrder?.couponCode ?? "");

  // Add Product modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Load Order Details
  async function fetchOrder(id: string) {
    setLoading(true);
    try {
      const res = await getOrderAction(id);
      if (res.success && res.data) {
        const o = res.data;
        setOrder(o);

        // Populate fields
        setCustomerName(o.customerName);
        setCustomerPhone(o.customerPhone);
        setCustomerEmail(o.customerEmail || "");
        setShippingAddress(o.shippingAddress);
        setOrderStatus(o.status);
        setPaymentType(o.paymentType);
        setPaymentMethod(o.paymentMethod);
        setMfsTxid(o.mfsTxid || "");
        setBkashNumber(o.bkashNumber || "");
        setTrxId(o.trxId || "");

        setLocalItems(o.orderItems || []);
        setDeliveryCharge(Number(o.deliveryCharge));
        setDiscountApplied(Number(o.discountApplied));
        setAmountPaid(Number(o.amountPaid));
        setCouponCode(o.couponCode || "");
      } else {
        toast.error(res.error || "Failed to load order details");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch order information");
    } finally {
      setLoading(false);
    }
  }

  // Refetch when navigating between orders on the same route (skip the initial
  // mount, since the order was already fetched server-side via initialOrder)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialOrder) {
        toast.error("Failed to load order details");
      }
      return;
    }
    fetchOrder(orderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  // Reactive financial calculations
  const subtotal = localItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  const amountPayable = Math.max(
    0,
    subtotal + deliveryCharge - discountApplied,
  );
  const dueAmount = Math.max(0, amountPayable - amountPaid);

  // Formatting utility for Order ID
  function formatOrderId(id: string) {
    if (id.startsWith("ORD-")) return id;
    return `ORD-${id.slice(0, 8).toUpperCase()}`;
  }

  // Format Order Date
  function formatOrderDate(dateStr: string) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  // Handle Order Item Quantity change
  function handleQuantityChange(itemId: string, val: number) {
    const qty = Math.max(1, val);
    setLocalItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: qty } : item,
      ),
    );
  }

  // Handle Order Item Price change
  function handlePriceChange(itemId: string, val: number) {
    const price = Math.max(0, val);
    setLocalItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, price } : item)),
    );
  }

  // Remove Order Item
  function handleRemoveItem(itemId: string) {
    setLocalItems((prev) => prev.filter((item) => item.id !== itemId));
    toast.info("Item removed from order list");
  }

  // Add Product from modal to order list
  function handleAddProductFromModal(result: AddProductModalResult) {
    const { product, variant, customMl, quantity, sellingPrice } = result;

    const existing = localItems.find((item) =>
      variant
        ? item.variantId === variant.id
        : customMl
        ? item.customMl === customMl && item.productId === product.id
        : item.productId === product.id && !item.variantId && !item.customMl,
    );

    if (existing) {
      handleQuantityChange(existing.id, existing.quantity + quantity);
      return;
    }

    const newItem: OrderItem = {
      id: `NEW-${Math.random().toString(36).slice(2, 9)}`,
      orderId: orderId,
      productId: product.id,
      productName: product.name,
      categoryName: product.category?.name || "Uncategorized",
      subCategoryName: product.subcategory?.name || null,
      variantId: variant?.id || null,
      variantLabel: variant
        ? `${variant.ml}ml ${variant.type === "DECANT" ? "Decant" : "Full Bottle"}`
        : customMl
        ? `${customMl}ml Custom Decant`
        : null,
      customMl: !variant && customMl ? customMl : undefined,
      quantity,
      price: sellingPrice,
    };
    setLocalItems((prev) => [...prev, newItem]);
  }

  // Remove item from within the Add Product modal's live list
  function handleRemoveFromModal(key: string) {
    setLocalItems((prev) => prev.filter((item) => itemKey(item) !== key));
  }

  const modalItems: AddProductModalItem[] = localItems.map((item) => ({
    key: itemKey(item),
    name: item.productName,
    imageUrl: item.product?.images?.[0],
    variantLabel: item.variantLabel || undefined,
    quantity: item.quantity,
    price: Number(item.price),
  }));

  // Save admin edits
  async function handleSaveChanges() {
    if (!order) return;
    if (!customerName.trim()) {
      toast.error("Customer name cannot be empty");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Customer phone cannot be empty");
      return;
    }
    if (!shippingAddress.trim()) {
      toast.error("Shipping address cannot be empty");
      return;
    }
    if (localItems.length === 0) {
      toast.error("Order must contain at least one item");
      return;
    }

    setSaving(true);
    const toastId = toast.loading("Saving order details...");

    try {
      // Check whether items were actually added, removed, or quantities/prices changed
      const originalItems = order.orderItems || [];
      const itemsChanged =
        originalItems.length !== localItems.length ||
        localItems.some((local, idx) => {
          const orig = originalItems[idx];
          return (
            !orig ||
            orig.productId !== local.productId ||
            orig.variantId !== local.variantId ||
            orig.quantity !== local.quantity ||
            Number(orig.price) !== Number(local.price)
          );
        });

      const dtoItems = localItems
        .filter((item) => item.productId)
        .map((item) => ({
          productId: item.productId!,
          variantId: item.variantId || undefined,
          customMl: item.customMl || undefined,
          quantity: item.quantity,
          price: Number(item.price),
        }));

      const res = await updateOrderAction(orderId, {
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        shippingAddress,
        paymentType,
        paymentMethod,
        bkashNumber: bkashNumber || undefined,
        mfsTxid: mfsTxid || undefined,
        amountPaid,
        deliveryCharge,
        ...(itemsChanged ? { items: dtoItems } : {}),
      });

      if (res.success && res.data) {
        let updatedOrder = res.data;

        // If order status was changed, update it using status action
        if (orderStatus !== order.status) {
          const resStatus = await updateOrderStatusAction(orderId, orderStatus);
          if (!resStatus.success) {
            toast.error(resStatus.error || "Failed to update order status", {
              id: toastId,
            });
            setSaving(false);
            return;
          }
          // Fetch fresh order details to ensure accurate status and inventory deductions
          const freshOrder = await getOrderAction(orderId);
          if (freshOrder.success && freshOrder.data) {
            updatedOrder = freshOrder.data;
          } else {
            updatedOrder = { ...updatedOrder, status: orderStatus };
          }
        }

        setOrder(updatedOrder);
        setCustomerName(updatedOrder.customerName);
        setCustomerPhone(updatedOrder.customerPhone);
        setCustomerEmail(updatedOrder.customerEmail || "");
        setShippingAddress(updatedOrder.shippingAddress);
        setOrderStatus(updatedOrder.status);
        setPaymentType(updatedOrder.paymentType);
        setPaymentMethod(updatedOrder.paymentMethod);
        setMfsTxid(updatedOrder.mfsTxid || "");
        setLocalItems(updatedOrder.orderItems || []);
        setDeliveryCharge(Number(updatedOrder.deliveryCharge));
        setDiscountApplied(Number(updatedOrder.discountApplied));
        setAmountPaid(Number(updatedOrder.amountPaid));
        setCouponCode(updatedOrder.couponCode || "");

        toast.success("Order changes saved successfully!", { id: toastId });
        router.push("/admin/orders");
      } else {
        toast.error(res.error || "Failed to save order changes", {
          id: toastId,
        });
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred while saving", { id: toastId });
    } finally {
      setSaving(false);
    }
  }

  // Generate PDF invoice and download
  async function handlePrintInvoice() {
    if (!order) return;
    try {
      const { generateInvoicePdf } = await import("@/lib/generateInvoicePdf");
      await generateInvoicePdf({
        order,
        items: localItems,
        customerName,
        customerPhone,
        customerEmail,
        shippingAddress,
        deliveryCharge,
        discountApplied,
        amountPaid,
        couponCode,
        subtotal,
        amountPayable,
        dueAmount,
        paymentType,
        paymentMethod,
        bkashNumber,
        trxId,
        siteName: "NEUVANTE",
        siteSlogan: "Premium Fragrances",
        siteAddress: "Uttara, Dhaka, Bangladesh",
        sitePhone: "+880 1700-000000",
        siteEmail: "support@neuvante.com",
      });
    } catch (err) {
      console.error("Invoice generation failed:", err);
      alert("Failed to generate invoice. Please try again.");
    }
  }

  if (loading) {
    return <OrderDetailSkeleton />;
  }

  if (!order) {
    return (
      <div className="text-center py-20 font-sans">
        <p className="text-neutral-500 text-sm">Order not found.</p>
        <Link href="/admin/orders" passHref>
          <Button variant="outline" className="mt-4 text-xs font-sans">
            Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans relative">
      {/* Screen Area */}
      <div className="space-y-6">
        {/* Top Control Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link href="/admin/orders" passHref>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 border-neutral-200 hover:bg-neutral-100 rounded-md shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="size-4 text-neutral-600" />
                </Button>
              </Link>
              <h1 className="text-lg font-bold tracking-tight text-neutral-900 font-sans">
                Order details: {formatOrderId(order.id)}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 mt-1 pl-9">
              <span className="flex items-center gap-1">
                <Calendar className="size-3.5" /> Placed{" "}
                {formatOrderDate(order.createdAt)}
              </span>
              <span>&bull;</span>
              <span>ID: {order.id}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pl-9 md:pl-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintInvoice}
              className="text-xs h-8 border-neutral-200 bg-gray-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer rounded-md"
            >
              <Download className="size-3.5" /> Download Invoice
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSaveChanges}
              disabled={saving || isCancelled}
              className={cn(
                "text-xs h-8 bg-black text-white hover:bg-neutral-900 font-semibold flex items-center gap-1.5 cursor-pointer rounded-md",
                isCancelled && "opacity-50 cursor-not-allowed"
              )}
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              Save changes
            </Button>
          </div>
        </div>

        {isCancelled && (
          <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3.5 rounded-md flex items-center gap-2.5 font-semibold">
            <div className="size-2 rounded-full bg-red-600 animate-pulse shrink-0" />
            <span>This order is CANCELLED. Status is permanently locked, and stock has been restocked to the originating lot.</span>
          </div>
        )}

        {/* Detailed Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Columns - Items Table & Financials (Span 2) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card 1: Order Items & Real-time Database Product Addition */}
            <Card className="border border-neutral-200 shadow-none bg-white rounded-lg py-0 overflow-hidden">
              <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                      <Package className="size-4 text-neutral-700" /> Order
                      Items ({localItems.length})
                    </CardTitle>
                    <CardDescription className="text-[11px] text-neutral-450 mt-0.5">
                      Add, remove, or modify items and prices in the order.
                    </CardDescription>
                  </div>
                  {!isCancelled && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddModalOpen(true)}
                      className="text-xs h-8 border-neutral-200 font-semibold flex items-center gap-1.5 cursor-pointer rounded-md"
                    >
                      <Plus className="size-3.5" /> Add Product
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {/* Items list Table */}
                <div className="border border-neutral-200 rounded-md overflow-hidden">
                  <table className="w-full text-xs text-neutral-850">
                    <thead className="bg-neutral-50 border-b border-neutral-200">
                      <tr className="text-left font-bold text-neutral-500 uppercase tracking-wider">
                        <th className="px-3 py-2">Item Details</th>
                        <th className="px-3 py-2 text-center w-24">Qty</th>
                        <th className="px-3 py-2 text-right w-28">Price (৳)</th>
                        <th className="px-3 py-2 text-right w-24">Total</th>
                        {!isCancelled && <th className="px-3 py-2 text-center w-12" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 bg-white">
                      {localItems.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-neutral-50/20 group"
                        >
                          {/* Details */}
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-neutral-900 leading-snug">
                              {item.productName}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-neutral-450 uppercase font-medium">
                                {item.categoryName}{" "}
                                {item.subCategoryName
                                  ? `> ${item.subCategoryName}`
                                  : ""}
                              </span>
                              {item.variantLabel && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-[4px] text-[10px] font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                                  {item.variantLabel}
                                </span>
                              )}
                              {item.mlDeducted ? (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-[4px] text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  {item.mlDeducted}ml
                                </span>
                              ) : null}
                            </div>

                            {/* Lot Deduction Records */}
                            {item.lotDeductions && item.lotDeductions.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1 mt-1.5">
                                <span className="text-[10px] text-neutral-400 font-medium">From Lot:</span>
                                {item.lotDeductions.map((d, dIdx) => (
                                  <span
                                    key={d.id || dIdx}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-mono font-bold bg-amber-50 text-amber-900 border border-amber-250"
                                    title={d.lotItem?.lot?.title ? `${d.lotItem.lot.title} (${d.mlDeducted}ml)` : `${d.mlDeducted}ml`}
                                  >
                                    {d.lotItem?.lot?.lotNumber || `Lot #${d.lotItemId.slice(0, 8)}`}
                                    <span className="ml-1 text-[9px] font-sans font-semibold text-amber-700">({d.mlDeducted}ml)</span>
                                  </span>
                                ))}
                              </div>
                            ) : item.mlDeducted && item.mlDeducted > 0 ? (
                              <div className="flex items-center gap-1 mt-1 text-[10px] text-neutral-400 font-medium">
                                <span>Lot:</span>
                                <span className="font-semibold text-neutral-500">Active Lot</span>
                              </div>
                            ) : null}
                          </td>

                          {/* Editable Quantity */}
                          <td className="px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Input
                                type="number"
                                min="1"
                                disabled={isCancelled}
                                value={item.quantity}
                                onChange={(e) =>
                                  handleQuantityChange(
                                    item.id,
                                    parseInt(e.target.value) || 1,
                                  )
                                }
                                className={cn(
                                  "w-14 h-7 text-center text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-1 font-bold",
                                  isCancelled && "opacity-60 cursor-not-allowed"
                                )}
                              />
                            </div>
                          </td>

                          {/* Editable Price */}
                          <td className="px-3 py-2.5 text-right">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              disabled={isCancelled}
                              value={item.price}
                              onChange={(e) =>
                                handlePriceChange(
                                  item.id,
                                  parseFloat(e.target.value) || 0,
                                )
                              }
                              className={cn(
                                "w-20 h-7 text-right text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-1 font-bold inline-block",
                                isCancelled && "opacity-60 cursor-not-allowed"
                              )}
                            />
                          </td>

                          {/* Total */}
                          <td className="px-3 py-2.5 text-right font-bold text-neutral-950">
                            ৳{(Number(item.price) * item.quantity).toFixed(2)}
                          </td>

                          {/* Remove button */}
                          {!isCancelled && (
                            <td className="px-3 py-2.5 text-center">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleRemoveItem(item.id)}
                                className="size-6 text-neutral-400 hover:text-red-600 rounded-md hover:bg-neutral-100 cursor-pointer"
                                title="Remove item"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Real-time Math Recalculation Footer panel */}
                <div className="flex justify-end pt-3">
                  <div className="w-80 border border-neutral-200 rounded-md p-4 bg-neutral-50/50 space-y-3.5">
                    <h4 className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider">
                      Financial Breakdown
                    </h4>
                    <div className="space-y-2 text-xs">
                      {/* Subtotal */}
                      <div className="flex justify-between text-neutral-600">
                        <span>Items Subtotal</span>
                        <span className="font-semibold text-neutral-900">
                          ${subtotal.toFixed(2)}
                        </span>
                      </div>

                      {/* Delivery Charge Input */}
                      <div className="flex items-center justify-between text-neutral-600">
                        <span>Delivery Charge ($)</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={deliveryCharge}
                          onChange={(e) =>
                            setDeliveryCharge(
                              Math.max(0, parseFloat(e.target.value) || 0),
                            )
                          }
                          className="w-20 h-7 text-right text-xs bg-white text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-1 font-semibold"
                        />
                      </div>

                      {/* Discount Input */}
                      <div className="flex items-center justify-between text-neutral-600">
                        <div className="flex flex-col">
                          <span>Discount Applied ($)</span>
                          {couponCode && (
                            <span className="text-[9px] text-emerald-650 font-bold">
                              Coupon: {couponCode}
                            </span>
                          )}
                        </div>
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={discountApplied}
                          onChange={(e) =>
                            setDiscountApplied(
                              Math.max(0, parseFloat(e.target.value) || 0),
                            )
                          }
                          className="w-20 h-7 text-right text-xs bg-white text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-1 font-semibold"
                        />
                      </div>

                      <Separator className="bg-neutral-200 my-1" />

                      {/* Amount Payable */}
                      <div className="flex justify-between font-bold text-neutral-950 text-sm">
                        <span>Amount Payable</span>
                        <span>${amountPayable.toFixed(2)}</span>
                      </div>

                      {/* Amount Paid Input */}
                      <div className="flex items-center justify-between text-neutral-650">
                        <span className="font-semibold">Amount Paid ($)</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={amountPaid}
                          onChange={(e) =>
                            setAmountPaid(
                              Math.max(0, parseFloat(e.target.value) || 0),
                            )
                          }
                          className="w-20 h-7 text-right text-xs bg-white text-neutral-850 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-1 font-bold text-emerald-700"
                        />
                      </div>

                      <Separator className="bg-neutral-200 my-1" />

                      {/* Due Amount */}
                      <div className="flex justify-between items-center pt-0.5">
                        <span className="font-bold text-xs text-neutral-600">
                          Due Amount
                        </span>
                        {dueAmount > 0 ? (
                          <Badge
                            variant="outline"
                            className="text-red-700 border-red-250 bg-red-50/50 font-black text-xs px-2.5 py-0.5 uppercase tracking-wide"
                          >
                            ${dueAmount.toFixed(2)} Due
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-emerald-700 border-emerald-250 bg-emerald-50/50 font-black text-[10px] px-2 py-0.5 uppercase tracking-wider flex items-center gap-1"
                          >
                            <ShieldCheck className="size-3.5" /> Fully Paid
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Payment Details & Logistics Forms */}
            <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
              <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
                <CardTitle className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                  <CreditCard className="size-4 text-neutral-700" /> Payment &
                  Fulfillment
                </CardTitle>
                <CardDescription className="text-[11px] text-neutral-450 mt-0.5">
                  Manage logs, MFS reference IDs, and fulfillment status
                  timelines.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Payment Status / Type */}
                  <div className="space-y-1.5 font-sans">
                    <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                      Payment Status
                    </label>
                    <Select
                      value={paymentType}
                      onValueChange={(val) => {
                        const nextType = val as PaymentStatus;
                        setPaymentType(nextType);
                        if (nextType === "UNPAID") {
                          setPaymentMethod("CASH");
                          setMfsTxid("");
                          setTrxId("");
                        }
                      }}
                      disabled={isCancelled}
                    >
                      <SelectTrigger disabled={isCancelled} className="w-full h-8 text-xs bg-white text-neutral-850 border border-neutral-200 outline-none focus:ring-0 focus:border-neutral-900 rounded-md px-2.5 font-semibold disabled:opacity-60 disabled:cursor-not-allowed">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                        <SelectItem value="COD" className="cursor-pointer text-xs">Cash On Delivery (COD)</SelectItem>
                        <SelectItem value="UNPAID" className="cursor-pointer text-xs">Unpaid</SelectItem>
                        <SelectItem value="PARTIAL_PAID" className="cursor-pointer text-xs">Partially Paid</SelectItem>
                        <SelectItem value="PAID" className="cursor-pointer text-xs">Fully Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Payment Method */}
                  <div className="space-y-1.5 font-sans">
                    <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                      Payment Method
                    </label>
                    <Select
                      value={paymentMethod}
                      onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
                      disabled={isCancelled || paymentType === "UNPAID"}
                    >
                      <SelectTrigger disabled={isCancelled || paymentType === "UNPAID"} className="w-full h-8 text-xs bg-white text-neutral-850 border border-neutral-200 outline-none focus:ring-0 focus:border-neutral-900 rounded-md px-2.5 font-semibold disabled:opacity-60 disabled:cursor-not-allowed">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                        <SelectItem value="CASH" className="cursor-pointer text-xs">CASH</SelectItem>
                        <SelectItem value="BKASH" className="cursor-pointer text-xs">BKASH</SelectItem>
                        <SelectItem value="NAGAD" className="cursor-pointer text-xs">NAGAD</SelectItem>
                        <SelectItem value="ROCKET" className="cursor-pointer text-xs">ROCKET</SelectItem>
                        <SelectItem value="MFS" className="cursor-pointer text-xs">MFS (Legacy)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* MFS TxID Reference */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                      MFS Transaction ID (TxID)
                    </label>
                    <Input
                      placeholder="e.g. K8H2B89AS"
                      value={mfsTxid}
                      onChange={(e) => {
                        setMfsTxid(e.target.value);
                        setTrxId(e.target.value);
                      }}
                      disabled={paymentMethod === "CASH"}
                      className="h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-2 font-bold"
                    />
                  </div>
                </div>

                {["MFS", "BKASH", "NAGAD", "ROCKET"].includes(paymentMethod) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-neutral-50/50 p-4 rounded-xl border border-neutral-200/60 animate-fade-in space-y-2 md:space-y-0">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                        {paymentMethod === "BKASH" ? "bKash" : paymentMethod === "NAGAD" ? "Nagad" : paymentMethod === "ROCKET" ? "Rocket" : "bKash"} Sender Phone Number
                      </label>
                      <Input
                        placeholder="e.g. 01712345678"
                        value={bkashNumber}
                        onChange={(e) => setBkashNumber(e.target.value)}
                        className="h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-2 font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                        {paymentMethod === "BKASH" ? "bKash" : paymentMethod === "NAGAD" ? "Nagad" : paymentMethod === "ROCKET" ? "Rocket" : "bKash"} Transaction ID (TrxID)
                      </label>
                      <Input
                        placeholder="e.g. AM86K92L8X"
                        value={trxId}
                        onChange={(e) => {
                          setTrxId(e.target.value);
                          setMfsTxid(e.target.value);
                        }}
                        className="h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-2 font-mono font-bold"
                      />
                    </div>
                  </div>
                )}

                <Separator className="bg-neutral-200" />

                {/* Fulfillment Status Select Timeline roadmap */}
                <div className="space-y-4 font-sans">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                      Order Fulfillment Status
                    </label>
                    <Select
                      value={orderStatus}
                      onValueChange={(val) => setOrderStatus(val as OrderStatus)}
                      disabled={isCancelled}
                    >
                      <SelectTrigger disabled={isCancelled} className="h-8 w-40 text-xs bg-white text-neutral-850 border border-neutral-200 outline-none focus:ring-0 focus:border-neutral-900 rounded-md px-2.5 font-bold disabled:opacity-60 disabled:cursor-not-allowed">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-850">
                        <SelectItem value="PENDING" className="cursor-pointer text-xs">Pending</SelectItem>
                        <SelectItem value="PROCESSING" className="cursor-pointer text-xs">Processing</SelectItem>
                        <SelectItem value="SHIPPED" className="cursor-pointer text-xs">Shipped</SelectItem>
                        <SelectItem value="ON_THE_WAY" className="cursor-pointer text-xs">On The Way</SelectItem>
                        <SelectItem value="DELIVERED" className="cursor-pointer text-xs">Delivered</SelectItem>
                        <SelectItem value="CANCELLED" className="cursor-pointer text-xs">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Visual Stepper Tracker Timeline */}
                  <div className="relative pt-4 pb-2 px-1">
                    <div className="absolute top-[28px] left-4 right-4 h-0.5 bg-neutral-200 -z-10" />

                    {/* Active timeline bar */}
                    <div
                      className="absolute top-[28px] left-4 h-0.5 bg-black -z-10 transition-all duration-300"
                      style={{
                        width:
                          orderStatus === "CANCELLED"
                            ? "0%"
                            : orderStatus === "PENDING"
                              ? "0%"
                              : orderStatus === "PROCESSING"
                                ? "25%"
                                : orderStatus === "SHIPPED"
                                  ? "50%"
                                  : orderStatus === "ON_THE_WAY"
                                    ? "75%"
                                    : "100%",
                        backgroundColor:
                          orderStatus === "CANCELLED" ? "#ef4444" : "#000000",
                      }}
                    />

                    <div className="flex justify-between items-center text-center">
                      {[
                        { label: "Pending", state: "PENDING" },
                        { label: "Processing", state: "PROCESSING" },
                        { label: "Shipped", state: "SHIPPED" },
                        { label: "On Way", state: "ON_THE_WAY" },
                        { label: "Delivered", state: "DELIVERED" },
                      ].map((step, index) => {
                        const statesList = [
                          "PENDING",
                          "PROCESSING",
                          "SHIPPED",
                          "ON_THE_WAY",
                          "DELIVERED",
                        ];
                        const targetIdx = statesList.indexOf(orderStatus);
                        const isCompleted =
                          orderStatus !== "CANCELLED" && index <= targetIdx;
                        const isCurrent =
                          orderStatus !== "CANCELLED" &&
                          step.state === orderStatus;

                        return (
                          <div
                            key={step.state}
                            className="flex flex-col items-center flex-1"
                          >
                            <div
                              className={cn(
                                "size-6 rounded-full flex items-center justify-center border-2 text-[10px] font-bold bg-white transition-all duration-300",
                                isCompleted
                                  ? "border-black text-white bg-black"
                                  : "border-neutral-200 text-neutral-450",
                                isCurrent && "ring-4 ring-neutral-100",
                              )}
                            >
                              {isCompleted ? (
                                <CheckCircle2 className="size-3.5" />
                              ) : (
                                index + 1
                              )}
                            </div>
                            <span
                              className={cn(
                                "text-[10px] font-bold mt-2 font-sans tracking-wide block uppercase whitespace-nowrap",
                                isCompleted
                                  ? "text-neutral-900"
                                  : "text-neutral-400",
                              )}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {orderStatus === "CANCELLED" && (
                    <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-md flex items-center gap-2 font-semibold">
                      <div className="size-2 rounded-full bg-red-600 animate-pulse shrink-0" />
                      This order is CANCELLED. All delivery and payments are
                      blocked.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Customer Contact Profiling & Delivery Logistics (Span 1) */}
          <div className="space-y-6">
            {/* Card 3: Customer Information Profile */}
            <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
              <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
                <CardTitle className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                  <User className="size-4 text-neutral-700" /> Customer Profile
                </CardTitle>
                <CardDescription className="text-[11px] text-neutral-450 mt-0.5">
                  Review and edit customer contact accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-xs">
                {/* Customer Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                    Customer Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
                    <Input
                      placeholder="John Doe"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="pl-8 h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md font-semibold"
                    />
                  </div>
                </div>

                {/* Customer Phone */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
                    <Input
                      placeholder="e.g. +88017XXXXXXXX"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="pl-8 h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md font-semibold"
                    />
                  </div>
                </div>

                {/* Customer Email */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
                    <Input
                      type="email"
                      placeholder="john@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="pl-8 h-8 text-xs bg-white text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md font-semibold"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 4: Shipping Logistics Address details */}
            <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
              <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
                <CardTitle className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                  <MapPin className="size-4 text-neutral-700" /> Shipping
                  Logistics
                </CardTitle>
                <CardDescription className="text-[11px] text-neutral-450 mt-0.5">
                  Review and modify order shipping coordinates.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3.5 text-xs">
                {/* Shipping Address Textarea */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-neutral-450 uppercase tracking-wider block">
                    Logistics Shipping Address
                  </label>
                  <Textarea
                    placeholder="Enter complete shipping address..."
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    rows={4}
                    className="text-xs bg-white text-neutral-850 border border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-md p-2 font-semibold leading-relaxed"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AddProductModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        items={modalItems}
        onAdd={handleAddProductFromModal}
        onRemoveItem={handleRemoveFromModal}
      />
    </div>
  );
}
