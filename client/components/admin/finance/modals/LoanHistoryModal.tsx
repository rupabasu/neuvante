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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  getLoanHistoryAction,
  deleteLoanRepaymentAction,
  LoanHistoryData,
} from "@/actions/finance";
import {
  Trash2,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  loanId: string | null;
  onOpenRepayModal?: () => void;
  onRefreshParent: () => void;
}

export function LoanHistoryModal({
  isOpen,
  onClose,
  loanId,
  onOpenRepayModal,
  onRefreshParent,
}: Props) {
  const [data, setData] = useState<LoanHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadHistory = async () => {
    if (!loanId) return;
    setLoading(true);
    const res = await getLoanHistoryAction(loanId);
    if (res.success && res.data) {
      setData(res.data);
    } else {
      toast.error(res.error || "Failed to load loan payment history");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen && loanId) {
      loadHistory();
    }
  }, [isOpen, loanId]);

  const handleDeleteRepayment = async (repaymentId: string) => {
    if (!confirm("Are you sure you want to reverse this repayment? The loan balance will be restored.")) {
      return;
    }
    setDeletingId(repaymentId);
    try {
      const res = await deleteLoanRepaymentAction(repaymentId);
      if (res.success) {
        toast.success("Repayment reversed successfully");
        await loadHistory();
        onRefreshParent();
      } else {
        toast.error(res.error || "Failed to reverse repayment");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete repayment");
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return null;

  const loan = data?.loan;
  const ledger = data?.ledger || [];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl font-sans bg-white p-6 rounded-lg max-h-[85vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-base font-bold text-neutral-900 font-sans flex items-center justify-between pr-6">
            <span>Loan Payment Ledger & History</span>
            {loan && (
              <span
                className={cn(
                  "text-xs px-2.5 py-0.5 rounded-full font-bold border",
                  loan.status === "SETTLED"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : loan.status === "PARTIALLY_PAID"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-blue-50 text-blue-800 border-blue-200"
                )}
              >
                {loan.status === "SETTLED" ? "✓ Fully Settled" : loan.status === "PARTIALLY_PAID" ? "Partially Paid" : "Active"}
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-500 font-sans">
            Audit trail of all installments and payments recorded for this loan.
          </DialogDescription>
        </DialogHeader>

        {/* Loan Summary Header Card */}
        {loading ? (
          <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2 my-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-48" />
          </div>
        ) : loan ? (
          <div className="bg-neutral-50 border border-neutral-200/80 rounded-lg p-3.5 my-2 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div>
              <p className="text-[10px] font-semibold text-neutral-500 uppercase">Lender</p>
              <p className="text-sm font-bold text-neutral-900 truncate">{loan.lenderName}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-neutral-500 uppercase">Principal</p>
              <p className="text-sm font-bold text-neutral-900">
                ৳{loan.principal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-neutral-500 uppercase">Total Repaid</p>
              <p className="text-sm font-bold text-emerald-700">
                ৳{loan.repaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-neutral-500 uppercase">Outstanding</p>
              <p
                className={cn(
                  "text-sm font-extrabold",
                  loan.outstanding > 0 ? "text-red-700" : "text-emerald-700"
                )}
              >
                ৳{loan.outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        ) : null}

        {/* Repayment History Ledger */}
        <div className="overflow-y-auto flex-1 my-2 border border-neutral-100 rounded-md">
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between p-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          ) : ledger.length > 0 ? (
            <table className="w-full text-xs bg-white font-sans text-neutral-800">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/80 font-semibold text-neutral-600 uppercase text-[10px]">
                  <th className="px-4 py-2.5 text-left">Date</th>
                  <th className="px-4 py-2.5 text-left">Payment Source</th>
                  <th className="px-4 py-2.5 text-right">Amount Paid</th>
                  <th className="px-4 py-2.5 text-right">Remaining Balance</th>
                  <th className="px-4 py-2.5 text-left">Note</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {ledger.map((entry) => (
                  <tr key={entry.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-2.5 text-neutral-600 font-medium whitespace-nowrap">
                      {new Date(entry.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200/60">
                        {entry.paymentSource.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-700 whitespace-nowrap">
                      ৳{entry.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-neutral-900 whitespace-nowrap">
                      ৳{entry.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-500 max-w-xs truncate">
                      {entry.note || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === entry.id}
                        onClick={() => handleDeleteRepayment(entry.id)}
                        className="h-7 w-7 p-0 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded"
                        title="Reverse / delete this payment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-neutral-300 mx-auto" />
              <p className="text-xs text-neutral-500 font-medium">
                No repayments have been recorded for this loan yet.
              </p>
              {loan && loan.outstanding > 0 && onOpenRepayModal && (
                <Button
                  size="sm"
                  onClick={() => {
                    onClose();
                    onOpenRepayModal();
                  }}
                  className="h-7 text-xs bg-neutral-900 hover:bg-neutral-800 text-white font-semibold"
                >
                  Record First Repayment
                </Button>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 shrink-0 flex justify-between items-center sm:justify-between">
          <p className="text-[11px] text-neutral-400">
            Reversing a payment will automatically recalculate the loan&apos;s outstanding balance.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs h-8 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
