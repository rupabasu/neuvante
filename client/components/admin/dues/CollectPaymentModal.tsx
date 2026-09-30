"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UnpaidSaleItem, collectDuePaymentAction } from "@/actions/dues";
import { toast } from "sonner";
import { Loader2, DollarSign, CheckCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  sale: UnpaidSaleItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CollectPaymentModal({
  sale,
  isOpen,
  onClose,
  onSuccess,
}: Props) {
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("CASH");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sale) {
      setAmount(String(sale.dueAmount));
      setPaymentMethod("CASH");
      setNotes("");
    }
  }, [sale]);

  if (!sale) return null;

  const numericAmount = parseFloat(amount) || 0;
  const remainingDue = Math.max(0, Math.round((sale.dueAmount - numericAmount) * 100) / 100);
  const isOverpayment = numericAmount > sale.dueAmount + 0.01;
  const isFullSettlement = Math.abs(numericAmount - sale.dueAmount) <= 0.01;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (numericAmount <= 0) {
      toast.error("Please enter a valid payment amount greater than 0");
      return;
    }

    if (isOverpayment) {
      toast.error(
        `Payment amount (৳${numericAmount}) cannot exceed outstanding due (৳${sale.dueAmount})`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await collectDuePaymentAction({
        orderId: sale.id,
        amount: numericAmount,
        paymentMethod,
        notes: notes.trim() || undefined,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to record payment");
        return;
      }

      toast.success(res.data?.message || `Payment recorded for ${sale.customerName}`);
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Collect payment error:", err);
      toast.error("An error occurred while saving payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 font-sans">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-bold text-neutral-900 font-sans flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <span>Mark Sale as Paid</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-500">
            Record full or partial payment collection from customer.
          </DialogDescription>
        </DialogHeader>

        {/* Customer & Order Summary Card */}
        <div className="bg-neutral-50 p-3.5 rounded-lg border border-neutral-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500 font-medium">Customer:</span>
            <span className="font-semibold text-neutral-900">
              {sale.customerName} {sale.customerPhone ? `(${sale.customerPhone})` : ""}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500 font-medium">Perfume:</span>
            <span className="font-semibold text-neutral-900">
              {sale.perfumeName}
              {sale.brandName ? ` • ${sale.brandName}` : ""}
              {sale.additionalItemsCount > 0 ? ` +${sale.additionalItemsCount} more` : ""}
            </span>
          </div>

          <div className="pt-2 border-t border-neutral-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-600 uppercase tracking-wider">
              Total Outstanding Due:
            </span>
            <span className="text-base font-black text-red-600 font-sans">
              ৳{sale.dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1 font-sans">
          {/* Quick Pay Full Shortcut */}
          <div className="flex items-center justify-between">
            <Label htmlFor="amount" className="text-xs font-semibold text-neutral-700">
              Collection Amount (৳) <span className="text-red-500">*</span>
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAmount(String(sale.dueAmount))}
              className="h-6 px-2 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
            >
              Pay Full (৳{sale.dueAmount.toFixed(2)})
            </Button>
          </div>

          {/* Amount input */}
          <div className="space-y-1">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-sm">
                ৳
              </span>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                max={sale.dueAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Max ${sale.dueAmount}`}
                className={cn(
                  "pl-7 text-sm font-semibold",
                  isOverpayment && "border-red-500 focus-visible:ring-red-500"
                )}
                required
              />
            </div>

            {/* Helper status text */}
            <div className="flex items-center justify-between text-[11px] px-1">
              {isOverpayment ? (
                <span className="text-red-600 font-medium">
                  Amount cannot exceed ৳{sale.dueAmount.toFixed(2)}
                </span>
              ) : (
                <span className="text-neutral-500">
                  {isFullSettlement ? (
                    <span className="text-emerald-700 font-semibold">
                      ✓ Full settlement (Order will be marked Paid)
                    </span>
                  ) : (
                    <span>
                      Remaining balance:{" "}
                      <strong className="text-neutral-800">৳{remainingDue.toFixed(2)}</strong>
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-1.5">
            <Label htmlFor="paymentMethod" className="text-xs font-semibold text-neutral-700">
              Payment Method
            </Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger id="paymentMethod" className="w-full text-xs font-medium h-9">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent className="text-xs font-sans">
                <SelectItem value="CASH">Cash in Hand</SelectItem>
                <SelectItem value="BKASH">bKash</SelectItem>
                <SelectItem value="NAGAD">Nagad</SelectItem>
                <SelectItem value="ROCKET">Rocket</SelectItem>
                <SelectItem value="MFS">Bank Transfer / Other MFS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes / Reference */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold text-neutral-700">
              Payment Note / TrxID <span className="text-neutral-400 font-normal">(optional)</span>
            </Label>
            <Input
              id="notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. TrxID 9K48XJ, counter cash"
              className="text-xs"
            />
          </div>

          <DialogFooter className="pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={loading}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={loading || isOverpayment || numericAmount <= 0}
              className="text-xs bg-neutral-900 hover:bg-neutral-800 text-white font-semibold cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              <span>{isFullSettlement ? "Confirm Full Settlement" : "Confirm Payment"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
