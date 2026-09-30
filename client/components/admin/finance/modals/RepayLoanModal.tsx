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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  createLoanRepaymentAction,
  LoanItem,
  PaymentSource,
} from "@/actions/finance";
import { CheckCircle2, DollarSign } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  loan: LoanItem | null;
}

export function RepayLoanModal({ isOpen, onClose, onSuccess, loan }: Props) {
  const [payMode, setPayMode] = useState<"full" | "partial">("full");
  const [amount, setAmount] = useState("");
  const [paymentSource, setPaymentSource] = useState<PaymentSource>("BANK_TRANSFER");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (loan && isOpen) {
      setPayMode("full");
      setAmount(loan.outstanding.toString());
      setPaymentSource("BANK_TRANSFER");
      setDate(new Date().toISOString().slice(0, 10));
      setNote("");
    }
  }, [loan, isOpen]);

  if (!loan) return null;

  const handleModeChange = (mode: "full" | "partial") => {
    setPayMode(mode);
    if (mode === "full") {
      setAmount(loan.outstanding.toString());
    } else {
      setAmount("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid positive payment amount");
      return;
    }

    if (parsedAmount > loan.outstanding + 0.01) {
      toast.error(
        `Amount cannot exceed the remaining loan balance of ৳${loan.outstanding.toLocaleString()}`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await createLoanRepaymentAction({
        loanId: loan.id,
        amount: parsedAmount,
        paymentSource,
        date: date ? new Date(date).toISOString() : undefined,
        note: note.trim() || undefined,
      });

      if (res.success) {
        toast.success(
          parsedAmount >= loan.outstanding
            ? "Loan fully settled! Balance is now ৳0."
            : `Partial payment of ৳${parsedAmount.toLocaleString()} recorded successfully.`
        );
        onSuccess();
        onClose();
      } else {
        toast.error(res.error || "Failed to record loan repayment");
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md font-sans bg-white p-6 rounded-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-neutral-900 font-sans">
            Record Loan Repayment
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-500 font-sans">
            Log a partial payment or full loan settlement.
          </DialogDescription>
        </DialogHeader>

        {/* Loan Balance Summary Card */}
        <div className="bg-neutral-50 border border-neutral-200/80 rounded-lg p-3.5 space-y-2 font-sans my-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">Lender</span>
            <span className="text-xs font-bold text-neutral-900">{loan.lenderName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">Principal Borrowed</span>
            <span className="text-xs font-medium text-neutral-700">
              ৳{loan.principal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">Already Repaid</span>
            <span className="text-xs font-medium text-emerald-700">
              ৳{loan.repaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="pt-1.5 border-t border-neutral-200/60 flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-900">Remaining Balance</span>
            <span className="text-sm font-extrabold text-red-700">
              ৳{loan.outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 py-1 font-sans">
          {/* Quick Mode Toggle */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Payment Option <span className="text-red-500">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleModeChange("full")}
                className={`py-2 px-3 text-xs font-bold rounded-md border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  payMode === "full"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900 shadow-xs"
                    : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Full Pay (৳{loan.outstanding.toLocaleString()})</span>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("partial")}
                className={`py-2 px-3 text-xs font-bold rounded-md border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  payMode === "partial"
                    ? "bg-neutral-900 border-neutral-900 text-white shadow-xs"
                    : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                <span>Partial Installment</span>
              </button>
            </div>
          </div>

          {/* Amount Input */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Repayment Amount (৳) <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-xs">
                ৳
              </span>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                max={loan.outstanding}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                disabled={payMode === "full"}
                className="pl-7 h-9 text-xs font-semibold rounded-md disabled:bg-neutral-100 disabled:text-neutral-900"
                required
              />
            </div>
          </div>

          {/* Payment Source */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Paid Via / Account <span className="text-red-500">*</span>
            </Label>
            <Select
              value={paymentSource}
              onValueChange={(val) => setPaymentSource(val as PaymentSource)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="BKASH">bKash</SelectItem>
                <SelectItem value="STEADFAST_PAYOUT">Steadfast Account Payout</SelectItem>
                <SelectItem value="CASH">Cash in Hand</SelectItem>
                <SelectItem value="NAGAD">Nagad</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Payment Date
            </Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 text-xs rounded-md"
            />
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Note / Reference
            </Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Bank transfer, courier payout, cash settlement"
              rows={2}
              className="text-xs rounded-md resize-none"
            />
          </div>

          <DialogFooter className="pt-2 flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs h-8 px-4"
              disabled={loading}
            >
              Discard
            </Button>
            <Button
              type="submit"
              size="sm"
              className={`text-xs h-8 px-5 font-semibold text-white ${
                payMode === "full"
                  ? "bg-emerald-700 hover:bg-emerald-800"
                  : "bg-neutral-900 hover:bg-neutral-800"
              }`}
              disabled={loading}
            >
              {loading
                ? "Processing..."
                : payMode === "full"
                ? `Confirm Full Pay (৳${loan.outstanding.toLocaleString()})`
                : `Confirm Partial Pay (৳${amount || "0"})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
