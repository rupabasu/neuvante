"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/common/form/FormField";
import type { Coupon } from "@/actions/coupons";


interface CouponModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    code: string;
    discountType: "PERCENTAGE" | "FLAT";
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    startsAt: string;
    expiresAt: string;
    usageLimitTotal: number | null;
    isActive: boolean;
  }) => void;
  editing?: Coupon | null;
}

// Convert DB Date/ISO string to YYYY-MM-DDTHH:MM local format for datetime-local input
function formatToDatetimeLocal(dateStr?: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";

  const pad = (num: number) => String(num).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function CouponModal({ open, onClose, onSave, editing }: CouponModalProps) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FLAT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState<string>("0");
  const [minOrderAmount, setMinOrderAmount] = useState<string>("0");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>("");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [usageLimitTotal, setUsageLimitTotal] = useState<string>("");
  const [isActive, setIsActive] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);

  // Load editing coupon details or set default values
  useEffect(() => {
    if (open) {
      setFormError(null);
      if (editing) {
        setCode(editing.code);
        setDiscountType(editing.discountType);
        setDiscountValue(String(editing.discountValue));
        setMinOrderAmount(String(editing.minOrderAmount));
        setMaxDiscountAmount(editing.maxDiscountAmount !== null ? String(editing.maxDiscountAmount) : "");
        setStartsAt(formatToDatetimeLocal(editing.startsAt));
        setExpiresAt(formatToDatetimeLocal(editing.expiresAt));
        setUsageLimitTotal(editing.usageLimitTotal !== null ? String(editing.usageLimitTotal) : "");
        setIsActive(editing.isActive);
      } else {
        setCode("");
        setDiscountType("PERCENTAGE");
        setDiscountValue("0");
        setMinOrderAmount("0");
        setMaxDiscountAmount("");
        
        // Defaults: starts today, expires in 30 days
        const now = new Date();
        const future = new Date();
        future.setDate(now.getDate() + 30);
        
        setStartsAt(formatToDatetimeLocal(now.toISOString()));
        setExpiresAt(formatToDatetimeLocal(future.toISOString()));
        setUsageLimitTotal("");
        setIsActive(true);
      }
    }
  }, [open, editing]);

  const validateForm = () => {
    if (!code.trim()) {
      return "Coupon code is required.";
    }
    if (!/^[A-Z0-9_-]+$/i.test(code)) {
      return "Coupon code can only contain letters, numbers, hyphens, and underscores.";
    }
    
    const discVal = parseFloat(discountValue);
    if (isNaN(discVal) || discVal <= 0) {
      return "Discount value must be a number greater than 0.";
    }
    if (discountType === "PERCENTAGE" && discVal > 100) {
      return "Percentage discount value cannot exceed 100%.";
    }

    const minOrder = parseFloat(minOrderAmount);
    if (isNaN(minOrder) || minOrder < 0) {
      return "Minimum order amount cannot be negative.";
    }

    if (maxDiscountAmount) {
      const maxCap = parseFloat(maxDiscountAmount);
      if (isNaN(maxCap) || maxCap < 0) {
        return "Maximum discount cap cannot be negative.";
      }
    }

    if (!startsAt) return "Validity start date is required.";
    if (!expiresAt) return "Validity expiration date is required.";

    const startDate = new Date(startsAt);
    const endDate = new Date(expiresAt);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return "Invalid date selection.";
    }
    if (endDate <= startDate) {
      return "Expiration date must be later than the start date.";
    }

    if (usageLimitTotal) {
      const limit = parseInt(usageLimitTotal, 10);
      if (isNaN(limit) || limit < 1) {
        return "Usage limit must be at least 1.";
      }
    }

    return null;
  };

  const handleSave = () => {
    const errorMsg = validateForm();
    if (errorMsg) {
      setFormError(errorMsg);
      return;
    }

    setFormError(null);
    onSave({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: parseFloat(discountValue),
      minOrderAmount: parseFloat(minOrderAmount) || 0,
      maxDiscountAmount: discountType === "PERCENTAGE" && maxDiscountAmount ? parseFloat(maxDiscountAmount) : null,
      startsAt: new Date(startsAt).toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
      usageLimitTotal: usageLimitTotal ? parseInt(usageLimitTotal, 10) : null,
      isActive,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        key={open ? (editing?.id ?? "new") : "closed"}
        className="sm:max-w-lg bg-white border border-neutral-200 text-neutral-900 font-sans shadow-lg max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="font-sans text-md font-bold text-neutral-900">
            {editing ? "Edit Coupon" : "New Coupon"}
          </DialogTitle>
          <DialogDescription className="font-sans text-xs text-neutral-500 mt-1">
            {editing
              ? "Update coupon codes, discount rates, and availability constraints."
              : "Fill in details to release a new promo or discount code."}
          </DialogDescription>
        </DialogHeader>

        <Separator className="bg-neutral-150" />

        <div className="space-y-4 font-sans">
          {formError && (
            <div className="bg-red-50/70 border border-red-200 text-red-700 py-2.5 px-3 rounded-md flex items-start gap-2 text-xs font-sans font-medium">
              <AlertCircle className="size-4 mt-0.5 text-red-600 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Code Input */}
          <FormField label="Coupon Code" required hint="Alphanumeric code, e.g. SUMMERSALE20">
            <Input
              placeholder="e.g. EXTRA15"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="font-sans font-mono tracking-wider text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9 uppercase"
            />
          </FormField>

          {/* Type and Value grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Discount Type" required>
              <Select
                value={discountType}
                onValueChange={(val) => {
                  setDiscountType(val as "PERCENTAGE" | "FLAT");
                  if (val === "FLAT") setMaxDiscountAmount("");
                }}
              >
                <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-800 outline-none focus:ring-0 focus:border-neutral-900">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-800">
                  <SelectItem value="PERCENTAGE" className="cursor-pointer">Percentage (%)</SelectItem>
                  <SelectItem value="FLAT" className="cursor-pointer">Flat Amount ($)</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label={discountType === "PERCENTAGE" ? "Discount Rate (%)" : "Discount Amount ($)"} required>
              <Input
                type="number"
                min="0"
                step={discountType === "PERCENTAGE" ? "0.1" : "1"}
                placeholder="e.g. 15"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
              />
            </FormField>
          </div>

          {/* Min Order & Max Discount grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Min Order Amount ($)" hint="0 for no minimum order">
              <Input
                type="number"
                min="0"
                step="1"
                placeholder="e.g. 50"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
              />
            </FormField>

            {discountType === "PERCENTAGE" ? (
              <FormField label="Max Discount Cap ($)" hint="Blank for no ceiling">
                <Input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 20"
                  value={maxDiscountAmount}
                  onChange={(e) => setMaxDiscountAmount(e.target.value)}
                  className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
                />
              </FormField>
            ) : (
              <div />
            )}
          </div>

          {/* Validity dates grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Starts At" required>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
              />
            </FormField>

            <FormField label="Expires At" required>
              <Input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
              />
            </FormField>
          </div>

          {/* Usage limits and active toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Usage Limit" hint="Blank for unlimited uses">
              <Input
                type="number"
                min="1"
                placeholder="e.g. 100"
                value={usageLimitTotal}
                onChange={(e) => setUsageLimitTotal(e.target.value)}
                className="font-sans text-neutral-800 border-neutral-200 focus-visible:border-neutral-900 focus-visible:ring-0 h-9"
              />
            </FormField>

            <FormField label="Availability Status" required>
              <Select
                value={isActive ? "true" : "false"}
                onValueChange={(val) => setIsActive(val === "true")}
              >
                <SelectTrigger className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm font-sans text-neutral-800 outline-none focus:ring-0 focus:border-neutral-900">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-neutral-200 font-sans text-neutral-800">
                  <SelectItem value="true" className="cursor-pointer">Active (Redeemable)</SelectItem>
                  <SelectItem value="false" className="cursor-pointer">Inactive (Disabled)</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-5 font-sans">
          <Button
            variant="outline"
            onClick={onClose}
            className="font-sans text-xs border-neutral-300 hover:bg-neutral-50 text-neutral-700 h-8 rounded-md"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="font-sans text-xs bg-neutral-900 hover:bg-neutral-800 text-white h-8 rounded-md"
          >
            {editing ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
