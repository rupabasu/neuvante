"use client";

import {
  createOrderAction,
  updateOrderAction,
  type Order,
  type OrderSource,
  type PaymentMethod,
  type PaymentStatus,
} from "@/actions/orders";
import { type Product, type ProductVariant } from "@/actions/products";
import {
  AddProductModal,
  getAvailableStock,
  type AddProductModalItem,
  type AddProductModalResult,
} from "./AddProductModal";
import { Select, type SelectOption } from "@/components/common/form/Select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, resolveImageUrl } from "@/lib/utils";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react";
import { Roboto } from "next/font/google";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
});

export interface SelectedItem {
  product: Product;
  variant: ProductVariant | null;
  /** Set instead of `variant` when the admin poured a manual, non-preset ml amount. */
  customMl?: number;
  quantity: number;
  sellingPrice: number;
}

/** Stable identity for a line item: same product+variant (or same custom ml) merge. */
function selectedItemKey(item: SelectedItem): string {
  if (item.variant) return `${item.product.id}_${item.variant.id}`;
  if (item.customMl) return `${item.product.id}_custom_${item.customMl}`;
  return item.product.id;
}

const SOURCE_OPTIONS: SelectOption<OrderSource>[] = [
  { value: "MANUAL", label: "Manual / Direct" },
  { value: "FACEBOOK", label: "Facebook Page" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "WEBSITE", label: "Website Sync" },
];

const PAYMENT_TYPE_OPTIONS: SelectOption<PaymentStatus>[] = [
  { value: "COD", label: "Cash on Delivery (COD)" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PAID", label: "Fully Paid" },
  { value: "PARTIAL_PAID", label: "Partial Paid" },
];

const PAYMENT_METHOD_OPTIONS: SelectOption<PaymentMethod>[] = [
  { value: "CASH", label: "Cash" },
  { value: "BKASH", label: "bKash" },
  { value: "NAGAD", label: "Nagad" },
  { value: "ROCKET", label: "Rocket" },
];

const DELIVERY_METHOD_OPTIONS: SelectOption<string>[] = [
  { value: "standard", label: "Inside Dhaka (Standard)" },
  { value: "express", label: "Outside Dhaka (Express)" },
  { value: "pickup", label: "Studio Pickup (Free)" },
  { value: "custom", label: "Custom Charge" },
];

export interface CreateOrderClientProps {
  /** When provided, the form operates in edit mode against this existing order. */
  orderId?: string;
  initialOrder?: Order | null;
  /** Full product records (with variants) for every existing order item's productId, fetched server-side. */
  initialItemProducts?: Record<string, Product>;
}

function buildInitialSelectedItems(
  initialOrder?: Order | null,
  initialItemProducts?: Record<string, Product>
): SelectedItem[] {
  if (!initialOrder?.orderItems) return [];
  const items: SelectedItem[] = [];
  for (const oi of initialOrder.orderItems) {
    if (!oi.productId) continue;
    const product = initialItemProducts?.[oi.productId];
    if (!product) continue;
    const variant = oi.variantId
      ? product.variants?.find((v) => v.id === oi.variantId) ?? null
      : null;
    items.push({
      product,
      variant,
      quantity: oi.quantity,
      sellingPrice: oi.price,
    });
  }
  return items;
}

export function CreateOrderClient({
  orderId,
  initialOrder,
  initialItemProducts,
}: CreateOrderClientProps = {}) {
  const router = useRouter();
  const isEditMode = Boolean(orderId);
  const [submitting, setSubmitting] = useState(false);

  // Order items whose product record could no longer be resolved (e.g. product was
  // later deleted). The backend leaves these untouched on update regardless of what's
  // submitted, so they're shown read-only here rather than folded into selectedItems.
  const orphanedItems =
    initialOrder?.orderItems?.filter(
      (oi) => !oi.productId || !initialItemProducts?.[oi.productId]
    ) ?? [];

  // Customer Info State
  const [customerName, setCustomerName] = useState(initialOrder?.customerName ?? "");
  const [customerPhone, setCustomerPhone] = useState(initialOrder?.customerPhone ?? "");
  const [customerEmail, setCustomerEmail] = useState(initialOrder?.customerEmail ?? "");
  const [shippingAddress, setShippingAddress] = useState(initialOrder?.shippingAddress ?? "");
  const [orderDate, setOrderDate] = useState(
    initialOrder?.createdAt ? initialOrder.createdAt.slice(0, 10) : ""
  );

  // Order Details State
  const [source, setSource] = useState<OrderSource>(initialOrder?.source ?? "MANUAL");
  const [notes, setNotes] = useState(initialOrder?.notes ?? "");
  const [paymentType, setPaymentType] = useState<PaymentStatus>(
    initialOrder?.paymentType ?? "COD"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialOrder?.paymentMethod ?? "CASH"
  );
  const [deliveryMethod, setDeliveryMethod] = useState<string>(
    initialOrder ? "custom" : "standard"
  );
  const [deliveryCharge, setDeliveryCharge] = useState<number>(
    initialOrder ? Number(initialOrder.deliveryCharge) || 0 : 60
  );

  // Selected Products State (Single Source of Truth)
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>(() =>
    buildInitialSelectedItems(initialOrder, initialItemProducts)
  );

  // Inline editing of price in right column
  const [editingPriceKey, setEditingPriceKey] = useState<string | null>(null);
  const [tempPriceInput, setTempPriceInput] = useState<string>("");

  // Discount State. Only the resulting flat amount (discountApplied) is persisted on the
  // order, not the original type/value, so edit mode starts from that flat amount.
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FLAT">(
    initialOrder ? "FLAT" : "PERCENTAGE"
  );
  const [discountValue, setDiscountValue] = useState<number>(
    initialOrder?.discountApplied ? Number(initialOrder.discountApplied) : 0
  );

  // Partial Payment State
  const [partialAmountPaid, setPartialAmountPaid] = useState<number>(
    initialOrder?.paymentType === "PARTIAL_PAID" ? Number(initialOrder.amountPaid) || 0 : 0
  );

  // MFS Transaction State
  const [mfsNumber, setMfsNumber] = useState(initialOrder?.bkashNumber ?? "");
  const [mfsTxId, setMfsTxId] = useState(initialOrder?.mfsTxid ?? "");

  // --- Add Product modal ---
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  // Merge an item configured in the Add Product modal into the order.
  const handleModalAdd = (result: AddProductModalResult) => {
    const newItem: SelectedItem = {
      product: result.product,
      variant: result.variant,
      customMl: result.customMl,
      quantity: result.quantity,
      sellingPrice: result.sellingPrice,
    };
    const key = selectedItemKey(newItem);

    setSelectedItems((prev) => {
      const existing = prev.find((item) => selectedItemKey(item) === key);
      if (!existing) return [...prev, newItem];

      // A custom pour isn't limited by variant stock — the modal already checked
      // there's enough liquid in the lots for it.
      const combinedQty = existing.quantity + result.quantity;
      if (result.customMl) {
        return prev.map((item) =>
          selectedItemKey(item) === key
            ? { ...item, quantity: combinedQty, sellingPrice: result.sellingPrice }
            : item
        );
      }

      const availableStock = getAvailableStock(result.product, result.variant);
      if (combinedQty > availableStock) {
        toast.warning(`Quantity clamped to maximum available stock (${availableStock}).`);
      }
      return prev.map((item) =>
        selectedItemKey(item) === key
          ? {
              ...item,
              quantity: Math.min(combinedQty, availableStock),
              sellingPrice: result.sellingPrice,
            }
          : item
      );
    });
  };

  const modalItems: AddProductModalItem[] = selectedItems.map((item) => ({
    key: selectedItemKey(item),
    name: item.product.name,
    imageUrl: item.product.images?.[0],
    variantLabel: item.variant
      ? `${item.variant.ml}ml ${item.variant.type === "DECANT" ? "Decant" : "Full"}`
      : item.customMl
      ? `${item.customMl}ml Custom`
      : undefined,
    quantity: item.quantity,
    price: item.sellingPrice,
  }));

  // Quantity stepper in main page
  const updateItemQuantity = (key: string, newQty: number) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (selectedItemKey(item) !== key) return item;
        let qty = Math.max(1, newQty);
        // A custom pour is bounded by liquid, not by a variant's unit stock.
        if (!item.customMl) {
          const maxStock = getAvailableStock(item.product, item.variant);
          if (qty > maxStock) {
            qty = maxStock;
            toast.warning(`Maximum available stock (${maxStock} units) reached.`);
          }
        }
        return { ...item, quantity: qty };
      })
    );
  };

  // Update item custom selling price directly on right side
  const handleSaveInlinePrice = (key: string) => {
    const val = Number(tempPriceInput);
    if (isNaN(val) || val <= 0) {
      toast.error("Please enter a valid price greater than 0.");
      return;
    }

    setSelectedItems((prev) =>
      prev.map((item) =>
        selectedItemKey(item) === key ? { ...item, sellingPrice: val } : item
      )
    );
    setEditingPriceKey(null);
    setTempPriceInput("");
    toast.success("Selling price updated.");
  };

  // Remove item
  const removeItem = (key: string) => {
    setSelectedItems((prev) => prev.filter((item) => selectedItemKey(item) !== key));
  };

  // Calculations based on custom sellingPrice
  const subtotal = selectedItems.reduce((acc, item) => {
    return acc + item.sellingPrice * item.quantity;
  }, 0);

  const discountApplied =
    discountValue > 0
      ? discountType === "PERCENTAGE"
        ? Math.min((subtotal * discountValue) / 100, subtotal)
        : Math.min(discountValue, subtotal)
      : 0;

  // Delivery charge sync
  useEffect(() => {
    if (deliveryMethod === "standard") {
      setDeliveryCharge(subtotal >= 5000 || subtotal === 0 ? 0 : 60);
    } else if (deliveryMethod === "express") {
      setDeliveryCharge(150);
    } else if (deliveryMethod === "pickup") {
      setDeliveryCharge(0);
    }
  }, [deliveryMethod, subtotal]);

  const amountPayable = Math.max(
    0,
    subtotal - discountApplied + Number(deliveryCharge || 0)
  );

  const isCancelledOrder = isEditMode && initialOrder?.status === "CANCELLED";

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isCancelledOrder) {
      toast.error("This order is cancelled and cannot be edited.");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Please enter a customer name.");
      return;
    }
    if (selectedItems.length === 0) {
      toast.error("Please add at least one product to the order.");
      return;
    }
    if (paymentType === "PARTIAL_PAID" && partialAmountPaid <= 0) {
      toast.error("Please enter how much has been paid for partial payment.");
      return;
    }
    if (paymentType === "PARTIAL_PAID" && partialAmountPaid >= amountPayable) {
      toast.error(
        'Partial amount paid cannot equal or exceed total. Use "Fully Paid" instead.'
      );
      return;
    }

    setSubmitting(true);
    const payload = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      customerEmail: customerEmail.trim() || undefined,
      shippingAddress: shippingAddress.trim() || undefined,
      source,
      createdAt: orderDate ? new Date(orderDate).toISOString() : undefined,
      notes: notes.trim() || undefined,
      paymentType,
      paymentMethod,
      bkashNumber:
        ["BKASH", "NAGAD", "ROCKET", "MFS"].includes(paymentMethod) &&
        mfsNumber.trim()
          ? mfsNumber.trim()
          : undefined,
      mfsTxid:
        ["BKASH", "NAGAD", "ROCKET", "MFS"].includes(paymentMethod) &&
        mfsTxId.trim()
          ? mfsTxId.trim()
          : undefined,
      deliveryCharge: Number(deliveryCharge) || 0,
      amountPaid:
        paymentType === "PARTIAL_PAID" ? partialAmountPaid : undefined,
      discountType: discountValue > 0 ? discountType : undefined,
      discountValue: discountValue > 0 ? discountValue : undefined,
      items: selectedItems.map((item) => ({
        productId: item.product.id,
        variantId: item.variant?.id,
        customMl: item.customMl,
        quantity: item.quantity,
        price: item.sellingPrice,
      })),
    };

    const loadingToastId = toast.loading(
      isEditMode ? "Updating order..." : "Creating order..."
    );
    try {
      const res = isEditMode
        ? await updateOrderAction(orderId!, payload)
        : await createOrderAction(payload);
      if (res.success) {
        toast.success(
          isEditMode
            ? "Order updated successfully!"
            : "Manual order created successfully!",
          { id: loadingToastId }
        );
        router.push(
          isEditMode ? `/admin/orders/${orderId}` : "/admin/orders"
        );
      } else {
        toast.error(
          res.error || (isEditMode ? "Failed to update order" : "Failed to create order"),
          { id: loadingToastId }
        );
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred.", { id: loadingToastId });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={cn("w-full space-y-6 pb-16", roboto.className)}>
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200/80 pb-5">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() =>
              router.push(
                isEditMode ? `/admin/orders/${orderId}` : "/admin/orders"
              )
            }
            className="text-neutral-500 hover:text-neutral-900 h-9 w-9 hover:bg-neutral-100 rounded-[4px] border border-neutral-200/70 bg-white shadow-2xs transition-all cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
              {isEditMode ? "Edit Order" : "Create Manual Order"}
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              {isEditMode
                ? `Editing order #${orderId} — changes are saved via the same order-processing logic used everywhere else.`
                : "Create orders received via Facebook, Instagram, WhatsApp, or manual entries."}
            </p>
          </div>
        </div>

        {/* Top Right Add Product Button */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => setIsProductModalOpen(true)}
            className="bg-neutral-900 hover:bg-black text-white rounded-[4px] h-10 px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all hover:shadow-md cursor-pointer"
          >
            <PackagePlus className="size-4" />
            Add Product
            {selectedItems.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-white text-neutral-950 rounded-[4px]">
                {selectedItems.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      {isCancelledOrder && (
        <div className="bg-red-50 border border-red-200 rounded-[4px] px-4 py-3 text-xs font-semibold text-red-700">
          This order is cancelled and cannot be edited. Any changes below cannot be saved.
        </div>
      )}

      {orphanedItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-[4px] px-4 py-3 text-xs text-amber-800">
          <p className="font-semibold mb-1">
            {orphanedItems.length} item{orphanedItems.length !== 1 ? "s" : ""} on this order reference a product that no longer exists and can&apos;t be edited here.
          </p>
          <ul className="list-disc list-inside space-y-0.5">
            {orphanedItems.map((oi) => (
              <li key={oi.id}>
                {oi.productName} — qty {oi.quantity} @ ৳{Number(oi.price).toFixed(2)}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-amber-700">
            They will remain on the order untouched when you save.
          </p>
        </div>
      )}

      {/* Main Form Layout: Full-Width 2-Column Grid */}
      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start"
      >
        {/* Left Column (60%): Customer & Order Details */}
        <div className="lg:col-span-3 space-y-6">
          {/* Card 1: Customer Details */}
          <div className="bg-white rounded-[4px] border border-neutral-200/80 p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-neutral-100">
              <div className="size-8 rounded-[4px] bg-neutral-900 flex items-center justify-center text-white shadow-2xs">
                <User className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                  Customer Information
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Contact details and delivery address
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Customer Name <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g. John Doe"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="h-10 text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-[4px] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Customer Phone
                </label>
                <Input
                  placeholder="e.g. 017XXXXXXXX"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="h-10 text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-[4px] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Customer Email
                </label>
                <Input
                  placeholder="e.g. john@example.com"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="h-10 text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-[4px] transition-colors"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Shipping Address
                </label>
                <textarea
                  placeholder="Full shipping address details (street, area, city)..."
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  rows={3}
                  className="flex min-h-[70px] w-full bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus:border-neutral-900 rounded-[4px] border p-3 text-sm placeholder:text-neutral-400 focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Order & Payment Info */}
          <div className="bg-white rounded-[4px] border border-neutral-200/80 p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-neutral-100">
              <div className="size-8 rounded-[4px] bg-neutral-900 flex items-center justify-center text-white shadow-2xs">
                <CreditCard className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                  Order & Payment Info
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Channel origin, payment mode, and delivery fee
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Order Date
                </label>
                <Input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="h-10 text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-[4px] w-full transition-colors"
                />
                <p className="text-[10px] text-neutral-400 mt-1">
                  Leave empty to use current time.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Order Source <span className="text-red-500">*</span>
                </label>
                <Select
                  value={source}
                  onChange={(val) => setSource(val as OrderSource)}
                  options={SOURCE_OPTIONS}
                  className="bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px] h-10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Payment Status <span className="text-red-500">*</span>
                </label>
                <Select
                  value={paymentType}
                  onChange={(val) => {
                    const nextType = val as PaymentStatus;
                    setPaymentType(nextType);
                    if (nextType !== "PARTIAL_PAID") setPartialAmountPaid(0);
                    if (nextType === "UNPAID") {
                      setPaymentMethod("CASH");
                      setMfsNumber("");
                      setMfsTxId("");
                    }
                  }}
                  options={PAYMENT_TYPE_OPTIONS}
                  className="bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px] h-10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <Select
                  value={paymentMethod}
                  onChange={(val) => {
                    setPaymentMethod(val as PaymentMethod);
                    if (!["BKASH", "NAGAD", "ROCKET", "MFS"].includes(val)) {
                      setMfsNumber("");
                      setMfsTxId("");
                    }
                  }}
                  disabled={paymentType === "UNPAID"}
                  options={PAYMENT_METHOD_OPTIONS}
                  className={cn(
                    "bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px] h-10",
                    paymentType === "UNPAID" && "opacity-50 cursor-not-allowed bg-neutral-100"
                  )}
                />
              </div>

              {/* Partial Payment Amount */}
              {paymentType === "PARTIAL_PAID" && (
                <div className="md:col-span-2 bg-amber-50/80 border border-amber-200 rounded-[4px] p-3.5">
                  <label className="block text-xs font-semibold text-amber-800 uppercase tracking-wide mb-1">
                    Amount Already Paid (৳) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min="0"
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="Enter amount paid in advance..."
                    value={partialAmountPaid || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPartialAmountPaid(val >= 0 ? val : 0);
                    }}
                    className="h-9 text-sm bg-white text-neutral-900 border-amber-300 focus-visible:border-amber-600 focus-visible:ring-0 rounded-[4px]"
                  />
                  {partialAmountPaid > 0 && amountPayable > 0 && (
                    <p className="text-[11px] text-amber-700 font-semibold mt-1.5">
                      Due after payment: ৳
                      {Math.max(0, amountPayable - partialAmountPaid).toFixed(2)}
                    </p>
                  )}
                </div>
              )}

              {/* MFS Details */}
              {paymentType !== "UNPAID" && ["BKASH", "NAGAD", "ROCKET", "MFS"].includes(paymentMethod) && (
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3 bg-sky-50/70 border border-sky-200 rounded-[4px] p-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-sky-800 uppercase tracking-wide mb-1">
                      Sender Phone Number
                    </label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 017XXXXXXXX"
                      value={mfsNumber}
                      onChange={(e) => setMfsNumber(e.target.value)}
                      className="h-9 text-sm bg-white text-neutral-900 border-sky-200 focus-visible:border-sky-600 focus-visible:ring-0 rounded-[4px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sky-800 uppercase tracking-wide mb-1">
                      Transaction ID (TxID)
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. 9J28KM9"
                      value={mfsTxId}
                      onChange={(e) => setMfsTxId(e.target.value)}
                      className="h-9 text-sm bg-white text-neutral-900 border-sky-200 focus-visible:border-sky-600 focus-visible:ring-0 rounded-[4px] font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Delivery Method <span className="text-red-500">*</span>
                </label>
                <Select
                  value={deliveryMethod}
                  onChange={(val) => setDeliveryMethod(val)}
                  options={DELIVERY_METHOD_OPTIONS}
                  className="bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px] h-10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Delivery Charge (৳)
                </label>
                <Input
                  type="number"
                  min="0"
                  onWheel={(e) => e.currentTarget.blur()}
                  value={deliveryCharge}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDeliveryCharge(val);
                    const standardCharge =
                      subtotal >= 5000 || subtotal === 0 ? 0 : 60;
                    if (deliveryMethod === "standard" && val !== standardCharge) {
                      setDeliveryMethod("custom");
                    } else if (deliveryMethod === "express" && val !== 150) {
                      setDeliveryMethod("custom");
                    } else if (deliveryMethod === "pickup" && val !== 0) {
                      setDeliveryMethod("custom");
                    }
                  }}
                  className="h-10 text-sm bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 rounded-[4px] transition-colors"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1.5">
                  Order Notes
                </label>
                <textarea
                  placeholder="Staff instructions or internal customer notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full text-sm p-3 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border border-neutral-200 focus:border-neutral-900 rounded-[4px] focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (40%): Products in Order & Financial Summary */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[4px] border border-neutral-200/80 p-6 shadow-2xs flex flex-col">
            {/* Header with Quick Add Button */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-[4px] bg-neutral-900 flex items-center justify-center text-white">
                  <ShoppingBag className="size-3.5" />
                </div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                  Products in Order
                </h2>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded-[4px] tabular-nums">
                {selectedItems.length} item{selectedItems.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Selected Items List */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {selectedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-neutral-200/70 rounded-[4px] bg-neutral-50/40 p-6">
                  <ShoppingBag className="size-10 text-neutral-300 stroke-[1.5] mb-2" />
                  <p className="text-sm font-semibold text-neutral-700">
                    No products added yet
                  </p>
                  <p className="text-xs text-neutral-400 mt-0.5 max-w-xs mb-4">
                    Click below to search and add perfume products or decants.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setIsProductModalOpen(true)}
                    variant="outline"
                    className="h-9 px-3.5 text-xs font-bold border-neutral-300 hover:bg-neutral-900 hover:text-white rounded-[4px] transition-all cursor-pointer"
                  >
                    <Plus className="size-3.5 mr-1" /> Add Products
                  </Button>
                </div>
              ) : (
                selectedItems.map((item) => {
                  const uniqueKey = selectedItemKey(item);
                  const lineTotal = item.sellingPrice * item.quantity;
                  const isEditingPrice = editingPriceKey === uniqueKey;

                  return (
                    <div
                      key={uniqueKey}
                      className="group flex flex-col p-3 rounded-[4px] border border-neutral-200/70 hover:border-neutral-300 bg-white hover:shadow-2xs transition-all gap-2"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.product.images && item.product.images[0] ? (
                            <img
                              src={resolveImageUrl(item.product.images[0])}
                              alt={item.product.name}
                              className="size-11 object-cover rounded-[4px] border border-neutral-100 shrink-0"
                            />
                          ) : (
                            <div className="size-11 bg-neutral-100 rounded-[4px] flex items-center justify-center shrink-0 border border-neutral-200">
                              <ShoppingBag className="size-4.5 text-neutral-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p
                              className="text-xs font-bold text-neutral-900 truncate"
                              title={item.product.name}
                            >
                              {item.product.name}
                            </p>
                            {item.variant ? (
                              <span className="inline-block mt-1 px-2 py-0.5 bg-neutral-100 border border-neutral-200 rounded-[4px] text-[10px] font-bold text-neutral-700 tracking-wide uppercase">
                                {item.variant.ml}ml{" "}
                                {item.variant.type === "DECANT"
                                  ? "Decant"
                                  : "Full"}
                              </span>
                            ) : item.customMl ? (
                              <span className="inline-block mt-1 px-2 py-0.5 bg-purple-50 border border-purple-200 rounded-[4px] text-[10px] font-bold text-purple-700 tracking-wide uppercase">
                                {item.customMl}ml Custom
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* Remove item button */}
                        <button
                          type="button"
                          onClick={() => removeItem(uniqueKey)}
                          className="text-neutral-300 hover:text-red-500 p-1 rounded-[4px] hover:bg-red-50 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      {/* Controls Row: Price & Quantity */}
                      <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
                        {/* Inline Selling Price */}
                        <div className="flex items-center gap-1.5">
                          {isEditingPrice ? (
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-neutral-500">
                                ৳
                              </span>
                              <input
                                type="number"
                                min="1"
                                autoFocus
                                value={tempPriceInput}
                                onChange={(e) =>
                                  setTempPriceInput(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleSaveInlinePrice(uniqueKey);
                                  } else if (e.key === "Escape") {
                                    setEditingPriceKey(null);
                                  }
                                }}
                                className="w-16 h-7 text-xs font-bold px-1.5 rounded-[4px] border border-neutral-300 focus:border-neutral-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlinePrice(uniqueKey)}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-[4px]"
                              >
                                <Check className="size-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceKey(uniqueKey);
                                setTempPriceInput(String(item.sellingPrice));
                              }}
                              className="flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-neutral-950 p-1 rounded-[4px] hover:bg-neutral-100 transition-colors"
                              title="Click to edit selling price"
                            >
                              <span>
                                ৳{item.sellingPrice.toFixed(2)}
                              </span>
                              <Pencil className="size-2.5 text-neutral-400" />
                            </button>
                          )}
                        </div>

                        {/* Quantity Stepper & Line Total */}
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center border border-neutral-200 rounded-[4px] bg-white overflow-hidden shadow-2xs">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemQuantity(uniqueKey, item.quantity - 1)
                              }
                              className="px-2 py-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-neutral-900 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateItemQuantity(uniqueKey, item.quantity + 1)
                              }
                              className="px-2 py-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                          <span className="text-xs font-bold text-neutral-900 min-w-[60px] text-right tabular-nums">
                            ৳{lineTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Discount Section */}
            <div className="border-t border-neutral-100 pt-4 mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  Discount
                </span>
                <div className="flex border border-neutral-200 rounded-[4px] overflow-hidden bg-neutral-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDiscountType("PERCENTAGE")}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-bold rounded-[4px] cursor-pointer transition-colors",
                      discountType === "PERCENTAGE"
                        ? "bg-neutral-900 text-white shadow-2xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    )}
                  >
                    Percentage (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType("FLAT")}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-bold rounded-[4px] cursor-pointer transition-colors",
                      discountType === "FLAT"
                        ? "bg-neutral-900 text-white shadow-2xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    )}
                  >
                    Flat (৳)
                  </button>
                </div>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                  {discountType === "PERCENTAGE" ? "%" : "৳"}
                </span>
                <Input
                  type="number"
                  min="0"
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="Enter discount value"
                  value={discountValue || ""}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDiscountValue(val >= 0 ? val : 0);
                  }}
                  className="pl-8 h-9 text-xs bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-neutral-900 border-neutral-200 focus-visible:border-neutral-900 rounded-[4px]"
                />
              </div>
            </div>

            {/* Financial Summary */}
            <div className="border-t border-neutral-100 pt-4 mt-5 space-y-2.5">
              <div className="flex justify-between text-xs text-neutral-500">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-900 tabular-nums">
                  ৳{subtotal.toFixed(2)}
                </span>
              </div>
              {discountApplied > 0 && (
                <div className="flex justify-between text-xs font-medium text-red-600">
                  <span>
                    Discount (
                    {discountType === "PERCENTAGE"
                      ? `${discountValue}%`
                      : "Flat"}
                    )
                  </span>
                  <span className="tabular-nums font-semibold">
                    -৳{discountApplied.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-xs text-neutral-500">
                <span>Delivery Charge</span>
                <span className="font-semibold text-neutral-900 tabular-nums">
                  ৳{Number(deliveryCharge || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold border-t border-neutral-100 pt-3 text-neutral-900">
                <span>Total Amount</span>
                <span className="tabular-nums text-lg">
                  ৳{amountPayable.toFixed(2)}
                </span>
              </div>

              {paymentType === "PARTIAL_PAID" && partialAmountPaid > 0 && (
                <div className="bg-amber-50/60 rounded-[4px] p-2.5 border border-amber-200 space-y-1 mt-2">
                  <div className="flex justify-between text-xs font-semibold text-emerald-700">
                    <span>Paid Advance</span>
                    <span className="tabular-nums">
                      ৳{Math.min(partialAmountPaid, amountPayable).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-amber-800">
                    <span>Due Balance</span>
                    <span className="tabular-nums">
                      ৳
                      {Math.max(0, amountPayable - partialAmountPaid).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex flex-col gap-2.5 mt-6 pt-4 border-t border-neutral-100">
              <Button
                type="submit"
                disabled={submitting || selectedItems.length === 0 || isCancelledOrder}
                className="w-full h-11 text-xs font-bold uppercase tracking-wider bg-neutral-900 text-white hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 rounded-[4px] shadow-sm transition-all"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                {isEditMode ? "Update Order" : "Place Order"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() =>
                  router.push(
                    isEditMode ? `/admin/orders/${orderId}` : "/admin/orders"
                  )
                }
                className="w-full h-10 text-xs font-semibold border-neutral-200 text-neutral-600 hover:bg-neutral-100 rounded-[4px] transition-colors cursor-pointer"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>

      <AddProductModal
        open={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        items={modalItems}
        onAdd={handleModalAdd}
        onRemoveItem={removeItem}
      />
    </div>
  );
}
