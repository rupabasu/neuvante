"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PartnerContributionItem,
  ProfitSplitData,
  deletePartnerContributionAction,
} from "@/actions/finance";
import { Plus, Pencil, Trash2, Users, PieChart, Sparkles, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AddContributionModal } from "./modals/AddContributionModal";
import { SetProfitSharesModal } from "./modals/SetProfitSharesModal";

interface Props {
  contributions: PartnerContributionItem[];
  profitSplit: ProfitSplitData | null;
  loading: boolean;
  onRefresh: () => void;
}

export function PartnerCapitalTab({
  contributions,
  profitSplit,
  loading,
  onRefresh,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSharesModalOpen, setIsSharesModalOpen] = useState(false);
  const [contributionToEdit, setContributionToEdit] =
    useState<PartnerContributionItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setContributionToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: PartnerContributionItem) => {
    setContributionToEdit(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this partner contribution?")) return;
    setDeletingId(id);
    try {
      const res = await deletePartnerContributionAction(id);
      if (res.success) {
        toast.success("Contribution deleted successfully");
        onRefresh();
      } else {
        toast.error(res.error || "Failed to delete contribution");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete contribution");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Partner Capital Log Card */}
      <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] overflow-hidden py-0 gap-0">
        <div className="px-5 py-3.5 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
              <Users className="w-4 h-4 text-neutral-600" />
              <span>Partner capital</span>
            </h3>
            <p className="text-xs text-neutral-500 font-sans">
              Track equity cash contributions deposited by business partners.
            </p>
          </div>

          <Button
            onClick={handleOpenAdd}
            size="sm"
            className="h-8 px-3.5 gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-white" />
            <span>Add contribution</span>
          </Button>
        </div>

        <CardContent className="p-0 font-sans">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm bg-white font-sans text-neutral-800">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 font-semibold text-neutral-600 uppercase text-[10px] sm:text-xs tracking-wider">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Partner</th>
                  <th className="px-5 py-3 text-right">Amount</th>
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
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-32" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-7 w-14 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : contributions.length > 0 ? (
                  contributions.map((c) => (
                    <tr key={c.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-5 py-3.5 text-neutral-600 font-medium whitespace-nowrap">
                        {new Date(c.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-neutral-900 whitespace-nowrap">
                        {c.partnerName}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-neutral-900 whitespace-nowrap">
                        ৳{c.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3.5 text-neutral-500 max-w-sm truncate font-medium">
                        {c.note || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(c)}
                            className="h-7 w-7 p-0 text-neutral-500 hover:text-neutral-900 rounded"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deletingId === c.id}
                            onClick={() => handleDelete(c.id)}
                            className="h-7 w-7 p-0 text-neutral-400 hover:text-red-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-xs text-neutral-400 font-medium"
                    >
                      <Users className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                      <p>No partner capital contributions recorded yet.</p>
                      <Button
                        onClick={handleOpenAdd}
                        size="sm"
                        variant="outline"
                        className="mt-3 text-xs h-8"
                      >
                        Record First Contribution
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 2. Profit Split Card */}
      <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] overflow-hidden py-0 gap-0">
        <div className="px-5 py-3.5 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
              <PieChart className="w-4 h-4 text-indigo-600" />
              <span>Profit split</span>
            </h3>
            <p className="text-xs text-neutral-500 font-sans">
              Custom profit distribution based on agreed percentage shares set by admin.
            </p>
          </div>

          <Button
            onClick={() => setIsSharesModalOpen(true)}
            variant="outline"
            size="sm"
            className="h-8 px-3 gap-1.5 text-xs font-semibold rounded-md border-neutral-300 text-neutral-800 hover:bg-neutral-100 cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-600" />
            <span>Set profit shares</span>
          </Button>
        </div>

        <CardContent className="p-0 font-sans">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm bg-white font-sans text-neutral-800">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 font-semibold text-neutral-600 uppercase text-[10px] sm:text-xs tracking-wider">
                  <th className="px-5 py-3 text-left">Partner</th>
                  <th className="px-5 py-3 text-right">Invested</th>
                  <th className="px-5 py-3 text-right">Share %</th>
                  <th className="px-5 py-3 text-right">Profit Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {loading ? (
                  Array.from({ length: 2 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-3.5">
                        <Skeleton className="h-4 w-28" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-14 ml-auto" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : profitSplit && profitSplit.partners.length > 0 ? (
                  profitSplit.partners.map((p) => (
                    <tr key={p.partnerName} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-neutral-900 whitespace-nowrap">
                        {p.partnerName}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-neutral-900 whitespace-nowrap">
                        ৳{p.invested.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <span className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border",
                            p.isCustomShare
                              ? "bg-neutral-100 text-neutral-900 border-neutral-300"
                              : "bg-neutral-50 text-neutral-500 border-neutral-200"
                          )}>
                            {p.sharePercentage.toFixed(1)}%
                          </span>
                          {p.isCustomShare ? (
                            <span
                              className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"
                              title="Agreed custom share percentage"
                            >
                              Configured
                            </span>
                          ) : (
                            <span
                              className="text-[10px] font-semibold text-neutral-600 bg-neutral-100 border border-neutral-200 px-1.5 py-0.5 rounded"
                              title="Profit share not set yet"
                            >
                              Not Set
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                        ৳{p.profitShare.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-8 text-center text-xs text-neutral-400 font-medium"
                    >
                      Record partner contributions above and click "Set profit shares" to configure agreed profit distribution.
                    </td>
                  </tr>
                )}
              </tbody>
              {/* Summary row: Net Profit to Date */}
              {profitSplit && (
                <tfoot>
                  <tr className="border-t-2 border-neutral-200 bg-neutral-50/80 font-bold text-xs sm:text-sm">
                    <td colSpan={3} className="px-5 py-3.5 text-neutral-900 uppercase tracking-wider text-xs">
                      Net profit to date
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-emerald-700 text-sm sm:text-base">
                      ৳{profitSplit.netProfitToDate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>

      <AddContributionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={onRefresh}
        contributionToEdit={contributionToEdit}
      />

      <SetProfitSharesModal
        isOpen={isSharesModalOpen}
        onClose={() => setIsSharesModalOpen(false)}
        onSuccess={onRefresh}
        partners={profitSplit?.partners || []}
        totalCapital={profitSplit?.totalCapital || 0}
      />
    </div>
  );
}
