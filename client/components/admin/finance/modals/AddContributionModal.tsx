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
import { toast } from "sonner";
import {
  createPartnerContributionAction,
  updatePartnerContributionAction,
  PartnerContributionItem,
} from "@/actions/finance";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  contributionToEdit?: PartnerContributionItem | null;
}

export function AddContributionModal({
  isOpen,
  onClose,
  onSuccess,
  contributionToEdit,
}: Props) {
  const [partnerName, setPartnerName] = useState("");
  const [amount, setAmount] = useState("");
  const [profitShare, setProfitShare] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (contributionToEdit) {
      setPartnerName(contributionToEdit.partnerName);
      setAmount(contributionToEdit.amount.toString());
      setProfitShare("");
      setDate(
        contributionToEdit.date
          ? new Date(contributionToEdit.date).toISOString().slice(0, 10)
          : ""
      );
      setNote(contributionToEdit.note || "");
    } else {
      setPartnerName("");
      setAmount("");
      setProfitShare("");
      setDate(new Date().toISOString().slice(0, 10));
      setNote("");
    }
  }, [contributionToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim()) {
      toast.error("Please enter a partner name");
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid positive amount");
      return;
    }

    const parsedShare = profitShare.trim() !== "" ? parseFloat(profitShare) : undefined;
    if (parsedShare !== undefined && (isNaN(parsedShare) || parsedShare < 0 || parsedShare > 100)) {
      toast.error("Profit share percentage must be between 0 and 100");
      return;
    }

    setLoading(true);
    try {
      if (contributionToEdit) {
        const res = await updatePartnerContributionAction(contributionToEdit.id, {
          partnerName: partnerName.trim(),
          amount: parsedAmount,
          profitSharePercentage: parsedShare,
          date: date ? new Date(date).toISOString() : undefined,
          note: note.trim() || undefined,
        });
        if (res.success) {
          toast.success("Contribution updated successfully");
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Failed to update contribution");
        }
      } else {
        const res = await createPartnerContributionAction({
          partnerName: partnerName.trim(),
          amount: parsedAmount,
          profitSharePercentage: parsedShare,
          date: date ? new Date(date).toISOString() : undefined,
          note: note.trim() || undefined,
        });
        if (res.success) {
          toast.success("Partner contribution added successfully");
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Failed to record contribution");
        }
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
            {contributionToEdit ? "Edit Partner Contribution" : "Add Partner Contribution"}
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-500 font-sans">
            Record equity capital injected into the business by a partner.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 font-sans">
          {/* Partner Name Input */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Partner Name <span className="text-red-500">*</span>
            </Label>
            <Input
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="Enter partner name"
              className="h-9 text-xs rounded-md"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Amount */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">
                Amount (৳) <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-xs">
                  ৳
                </span>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="pl-7 h-9 text-xs font-semibold rounded-md"
                  required
                />
              </div>
            </div>

            {/* Agreed Profit Share % (Optional) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700 flex items-center justify-between">
                <span>Profit Share %</span>
                <span className="text-[10px] text-neutral-400 font-normal">Optional</span>
              </Label>
              <div className="relative">
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={profitShare}
                  onChange={(e) => setProfitShare(e.target.value)}
                  placeholder="e.g. 50"
                  className="pr-7 h-9 text-xs rounded-md"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-xs">
                  %
                </span>
              </div>
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Contribution Date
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
              placeholder="e.g. Converted from loan, initial business capital"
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
              className="text-xs h-8 px-5 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold"
              disabled={loading}
            >
              {loading ? "Saving..." : contributionToEdit ? "Save Changes" : "Record Contribution"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
