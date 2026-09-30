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
import { toast } from "sonner";
import { setPartnerSharesAction, ProfitSplitPartner } from "@/actions/finance";
import { Percent, CheckCircle2, AlertCircle } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  partners: ProfitSplitPartner[];
  totalCapital: number;
}

export function SetProfitSharesModal({
  isOpen,
  onClose,
  onSuccess,
  partners,
  totalCapital,
}: Props) {
  // Map of partnerName -> share percentage string
  const [shares, setShares] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && partners.length > 0) {
      const initial: Record<string, string> = {};
      partners.forEach((p) => {
        initial[p.partnerName] = p.sharePercentage.toString();
      });
      setShares(initial);
    }
  }, [isOpen, partners]);

  const handleShareChange = (partnerName: string, val: string) => {
    setShares((prev) => ({
      ...prev,
      [partnerName]: val,
    }));
  };

  // Compute live total
  const totalPercentage = Object.values(shares).reduce((acc, val) => {
    const num = parseFloat(val);
    return acc + (isNaN(num) ? 0 : num);
  }, 0);

  const roundedTotal = Math.round(totalPercentage * 10) / 10;
  const isBalanced = Math.abs(roundedTotal - 100) < 0.01;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: { partnerName: string; profitSharePercentage: number }[] = [];

    for (const p of partners) {
      const valStr = shares[p.partnerName] ?? "";
      const num = parseFloat(valStr);
      if (isNaN(num) || num < 0 || num > 100) {
        toast.error(`Please specify a valid profit share % (0-100) for ${p.partnerName}`);
        return;
      }
      payload.push({
        partnerName: p.partnerName,
        profitSharePercentage: Math.round(num * 100) / 100,
      });
    }

    if (!isBalanced) {
      toast.error(`Total percentage must equal exactly 100%. Currently: ${roundedTotal}%`);
      return;
    }

    setLoading(true);
    try {
      const res = await setPartnerSharesAction(payload);
      if (res.success) {
        toast.success("Partner profit shares configured successfully");
        onSuccess();
        onClose();
      } else {
        toast.error(res.error || "Failed to save profit shares");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to save profit shares");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg font-sans bg-white p-6 rounded-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
              <Percent className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-neutral-900 font-sans">
                Set Partner Profit Shares
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-sans">
                Define the agreed profit distribution percentage for each partner.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 font-sans">
          {/* Helper toolbar */}
          <div className="bg-neutral-50 border border-neutral-200/80 rounded-md p-2.5 px-3 text-xs text-neutral-600">
            Profit shares are custom set by admin. Enter the agreed percentage for each partner (must total 100%).
          </div>

          {/* Partner list */}
          <div className="border border-neutral-200 rounded-md divide-y divide-neutral-100 max-h-[320px] overflow-y-auto">
            {partners.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                No partner records found yet.
              </div>
            ) : (
              partners.map((partner) => {
                return (
                  <div
                    key={partner.partnerName}
                    className="p-3 flex items-center justify-between gap-4 hover:bg-neutral-50/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-900 truncate">
                          {partner.partnerName}
                        </span>
                        {partner.isCustomShare && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Configured
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Capital Invested: ৳{partner.invested.toLocaleString()}
                      </p>
                    </div>

                    <div className="w-32 flex-shrink-0">
                      <div className="relative">
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          value={shares[partner.partnerName] ?? ""}
                          onChange={(e) =>
                            handleShareChange(partner.partnerName, e.target.value)
                          }
                          placeholder="0.0"
                          className="pr-7 h-8 text-xs font-semibold rounded-md text-right"
                          required
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-xs pointer-events-none">
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Live total readout */}
          <div className="flex items-center justify-between text-xs px-1">
            <span className="text-neutral-500">Combined Allocation:</span>
            <div className="flex items-center gap-1.5 font-bold">
              <span
                className={
                  isBalanced
                    ? "text-emerald-600"
                    : roundedTotal > 100
                    ? "text-red-600"
                    : "text-amber-600"
                }
              >
                {roundedTotal}%
              </span>
              {isBalanced ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 100% Balanced
                </span>
              ) : roundedTotal > 100 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
                  <AlertCircle className="w-3.5 h-3.5" /> Exceeds 100% by{" "}
                  {(roundedTotal - 100).toFixed(1)}%
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600">
                  <AlertCircle className="w-3.5 h-3.5" /> Remaining:{" "}
                  {(100 - roundedTotal).toFixed(1)}%
                </span>
              )}
            </div>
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
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="text-xs h-8 px-5 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold"
              disabled={loading || partners.length === 0}
            >
              {loading ? "Saving..." : "Save Profit Shares"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
