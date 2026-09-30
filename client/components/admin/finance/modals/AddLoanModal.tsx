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
import { createLoanAction, updateLoanAction, LoanItem } from "@/actions/finance";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  loanToEdit?: LoanItem | null;
}

export function AddLoanModal({
  isOpen,
  onClose,
  onSuccess,
  loanToEdit,
}: Props) {
  const [lenderName, setLenderName] = useState("");
  const [principal, setPrincipal] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (loanToEdit) {
      setLenderName(loanToEdit.lenderName);
      setPrincipal(loanToEdit.principal.toString());
      setDate(
        loanToEdit.date ? new Date(loanToEdit.date).toISOString().slice(0, 10) : ""
      );
      setNote(loanToEdit.note || "");
    } else {
      setLenderName("");
      setPrincipal("");
      setDate(new Date().toISOString().slice(0, 10));
      setNote("");
    }
  }, [loanToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lenderName.trim()) {
      toast.error("Please enter a lender name");
      return;
    }
    const parsedPrincipal = parseFloat(principal);
    if (isNaN(parsedPrincipal) || parsedPrincipal <= 0) {
      toast.error("Please enter a valid positive principal amount");
      return;
    }

    setLoading(true);
    try {
      if (loanToEdit) {
        const res = await updateLoanAction(loanToEdit.id, {
          lenderName: lenderName.trim(),
          principal: parsedPrincipal,
          date: date ? new Date(date).toISOString() : undefined,
          note: note.trim() || undefined,
        });
        if (res.success) {
          toast.success("Loan updated successfully");
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Failed to update loan");
        }
      } else {
        const res = await createLoanAction({
          lenderName: lenderName.trim(),
          principal: parsedPrincipal,
          date: date ? new Date(date).toISOString() : undefined,
          note: note.trim() || undefined,
        });
        if (res.success) {
          toast.success("Loan recorded successfully");
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Failed to record loan");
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
            {loanToEdit ? "Edit Loan" : "Record New Loan"}
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-500 font-sans">
            Track borrowed capital, supplier advances, or third-party liabilities.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 font-sans">
          {/* Lender Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Lender / Source <span className="text-red-500">*</span>
            </Label>
            <Input
              value={lenderName}
              onChange={(e) => setLenderName(e.target.value)}
              placeholder="e.g. Bank, organization, or individual"
              className="h-9 text-xs rounded-md"
              required
            />
          </div>

          {/* Principal */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Principal Amount (৳) <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-xs">
                ৳
              </span>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="0.00"
                className="pl-7 h-9 text-xs font-semibold rounded-md"
                required
              />
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-neutral-700">
              Date Borrowed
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
              Note / Purpose
            </Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Eclaire er jonne nea, fragile tape, perfume purchase advance"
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
              {loading ? "Saving..." : loanToEdit ? "Save Changes" : "Record Loan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
