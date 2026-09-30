"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LoanItem,
  LoanRepaymentItem,
  deleteLoanAction,
  deleteLoanRepaymentAction,
} from "@/actions/finance";
import {
  Plus,
  Pencil,
  Trash2,
  Landmark,
  Clock,
  CheckCircle2,
  AlertCircle,
  History,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AddLoanModal } from "./modals/AddLoanModal";
import { RepayLoanModal } from "./modals/RepayLoanModal";
import { LoanHistoryModal } from "./modals/LoanHistoryModal";

interface Props {
  loans: LoanItem[];
  repayments: LoanRepaymentItem[];
  loading: boolean;
  onRefresh: () => void;
}

export function LoansTab({ loans, repayments, loading, onRefresh }: Props) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loanToEdit, setLoanToEdit] = useState<LoanItem | null>(null);

  // Repayment modal state
  const [selectedLoanForRepay, setSelectedLoanForRepay] = useState<LoanItem | null>(null);
  const [isRepayModalOpen, setIsRepayModalOpen] = useState(false);

  // History modal state
  const [historyLoanId, setHistoryLoanId] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [deletingLoanId, setDeletingLoanId] = useState<string | null>(null);
  const [deletingRepaymentId, setDeletingRepaymentId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setLoanToEdit(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (loan: LoanItem) => {
    setLoanToEdit(loan);
    setIsAddModalOpen(true);
  };

  const handleOpenRepay = (loan: LoanItem) => {
    setSelectedLoanForRepay(loan);
    setIsRepayModalOpen(true);
  };

  const handleOpenHistory = (loanId: string) => {
    setHistoryLoanId(loanId);
    setIsHistoryModalOpen(true);
  };

  const handleDeleteLoan = async (id: string) => {
    if (!confirm("Are you sure you want to delete this loan? All recorded repayments will also be removed.")) {
      return;
    }
    setDeletingLoanId(id);
    try {
      const res = await deleteLoanAction(id);
      if (res.success) {
        toast.success("Loan deleted successfully");
        onRefresh();
      } else {
        toast.error(res.error || "Failed to delete loan");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete loan");
    } finally {
      setDeletingLoanId(null);
    }
  };

  const handleDeleteRepayment = async (id: string) => {
    if (!confirm("Are you sure you want to reverse this repayment? The loan balance will be restored.")) {
      return;
    }
    setDeletingRepaymentId(id);
    try {
      const res = await deleteLoanRepaymentAction(id);
      if (res.success) {
        toast.success("Repayment reversed successfully");
        onRefresh();
      } else {
        toast.error(res.error || "Failed to reverse repayment");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to reverse repayment");
    } finally {
      setDeletingRepaymentId(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Active Loans Table */}
      <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] overflow-hidden py-0 gap-0">
        <div className="px-5 py-3.5 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
              <Landmark className="w-4 h-4 text-neutral-600" />
              <span>Loans (Debt Obligations)</span>
            </h3>
            <p className="text-xs text-neutral-500 font-sans">
              Track borrowed funds, supplier debts, and outstanding balances per lender.
            </p>
          </div>

          <Button
            onClick={handleOpenAdd}
            size="sm"
            className="h-8 px-3.5 gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-white" />
            <span>Add loan</span>
          </Button>
        </div>

        <CardContent className="p-0 font-sans">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm bg-white font-sans text-neutral-800">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 font-semibold text-neutral-600 uppercase text-[10px] sm:text-xs tracking-wider">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Lender</th>
                  <th className="px-5 py-3 text-right">Principal</th>
                  <th className="px-5 py-3 text-right">Repaid</th>
                  <th className="px-5 py-3 text-right">Outstanding</th>
                  <th className="px-5 py-3 text-left">Note</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-20" />
                      </td>
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-28" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-16 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-16 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-16 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-32" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-7 w-20 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : loans.length > 0 ? (
                  loans.map((loan) => {
                    const isSettled = loan.outstanding <= 0;
                    return (
                      <tr key={loan.id} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="px-5 py-3.5 text-neutral-600 font-medium whitespace-nowrap">
                          {new Date(loan.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-neutral-900 whitespace-nowrap">
                          {loan.lenderName}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-neutral-900 whitespace-nowrap">
                          ৳{loan.principal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-emerald-700 whitespace-nowrap">
                          ৳{loan.repaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {isSettled ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>৳0 (Settled)</span>
                            </span>
                          ) : (
                            <span className="font-extrabold text-red-700">
                              ৳{loan.outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-neutral-500 max-w-xs truncate font-medium">
                          {loan.note || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isSettled && (
                              <Button
                                size="sm"
                                onClick={() => handleOpenRepay(loan)}
                                className="h-7 px-2.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded cursor-pointer"
                              >
                                Repay
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenHistory(loan.id)}
                              className="h-7 px-2 text-xs text-neutral-700 hover:bg-neutral-100 rounded"
                              title="View detailed payment history"
                            >
                              <History className="w-3.5 h-3.5 mr-1" />
                              <span>{loan.repaymentCount}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenEdit(loan)}
                              className="h-7 w-7 p-0 text-neutral-500 hover:text-neutral-900 rounded"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={deletingLoanId === loan.id}
                              onClick={() => handleDeleteLoan(loan.id)}
                              className="h-7 w-7 p-0 text-neutral-400 hover:text-red-600 rounded"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-xs text-neutral-400 font-medium"
                    >
                      <Landmark className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                      <p>No active loans or borrowings recorded.</p>
                      <Button
                        onClick={handleOpenAdd}
                        size="sm"
                        variant="outline"
                        className="mt-3 text-xs h-8"
                      >
                        Record First Loan
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 2. Loan Repayments Master Log Table */}
      <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] overflow-hidden py-0 gap-0">
        <div className="px-5 py-3.5 border-b border-neutral-200/80 flex flex-row items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-700" />
              <span>Loan repayments</span>
            </h3>
            <p className="text-xs text-neutral-500 font-sans">
              Master ledger of all loan repayments made to lenders.
            </p>
          </div>
        </div>

        <CardContent className="p-0 font-sans">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm bg-white font-sans text-neutral-800">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 font-semibold text-neutral-600 uppercase text-[10px] sm:text-xs tracking-wider">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Lender / Loan</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-left">Note / Payment Source</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-20" />
                      </td>
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-28" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-36" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-7 w-8 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : repayments.length > 0 ? (
                  repayments.map((r) => (
                    <tr key={r.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-5 py-3.5 text-neutral-600 font-medium whitespace-nowrap">
                        {new Date(r.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-neutral-900 whitespace-nowrap">
                        {r.lenderName}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-emerald-700 whitespace-nowrap">
                        ৳{r.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3.5 text-neutral-500 max-w-sm truncate font-medium">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700 font-semibold border border-neutral-200 shrink-0">
                            {r.paymentSource.replace(/_/g, " ")}
                          </span>
                          <span className="truncate">{r.note || "—"}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingRepaymentId === r.id}
                          onClick={() => handleDeleteRepayment(r.id)}
                          className="h-7 w-7 p-0 text-neutral-400 hover:text-red-600 rounded"
                          title="Reverse / delete this repayment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-xs text-neutral-400 font-medium"
                    >
                      No loan repayments have been made yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <AddLoanModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={onRefresh}
        loanToEdit={loanToEdit}
      />

      <RepayLoanModal
        isOpen={isRepayModalOpen}
        onClose={() => setIsRepayModalOpen(false)}
        onSuccess={onRefresh}
        loan={selectedLoanForRepay}
      />

      <LoanHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        loanId={historyLoanId}
        onOpenRepayModal={() => {
          const matched = loans.find((l) => l.id === historyLoanId);
          if (matched) handleOpenRepay(matched);
        }}
        onRefreshParent={onRefresh}
      />
    </div>
  );
}
