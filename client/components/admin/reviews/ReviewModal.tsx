"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/common/form/FormField";
import { AdminReview } from "@/actions/reviews";

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    reviewerName: string;
    reviewerEmail?: string;
    rating: number;
    comment?: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
  }) => void;
  editing?: AdminReview | null;
}

export function ReviewModal({
  open,
  onClose,
  onSave,
  editing,
}: ReviewModalProps) {
  const [reviewerName, setReviewerName] = useState(editing?.reviewerName ?? "");
  const [reviewerEmail, setReviewerEmail] = useState(editing?.reviewerEmail ?? "");
  const [comment, setComment] = useState(editing?.comment ?? "");
  const [rating, setRating] = useState(editing?.rating ?? 5);
  const [status, setStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">(editing?.status ?? "PENDING");

  useEffect(() => {
    if (open) {
      setReviewerName(editing?.reviewerName ?? "");
      setReviewerEmail(editing?.reviewerEmail ?? "");
      setComment(editing?.comment ?? "");
      setRating(editing?.rating ?? 5);
      setStatus(editing?.status ?? "PENDING");
    }
  }, [open, editing]);

  const isValid = reviewerName.trim() && comment.trim();

  function handleSave() {
    if (!isValid) return;
    onSave({
      reviewerName: reviewerName.trim(),
      reviewerEmail: reviewerEmail.trim() || undefined,
      comment: comment.trim(),
      rating,
      status,
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        key={open ? (editing?.id ?? "new") : "closed"}
        className="sm:max-w-md bg-white border border-border"
      >
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Review Details" : "New Review"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Modify this customer review's contents and approval status."
              : "Create a mockup review to associate with products."}
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="space-y-4">
          <FormField label="Reviewer Name" required>
            <Input
              placeholder="e.g. Sarah Johnson"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="bg-white border-border"
            />
          </FormField>

          <FormField label="Reviewer Email">
            <Input
              placeholder="e.g. sarah@example.com (Optional)"
              type="email"
              value={reviewerEmail}
              onChange={(e) => setReviewerEmail(e.target.value)}
              className="bg-white border-border"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Rating" required>
              <div className="flex items-center gap-1 h-9">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="text-xl leading-none focus:outline-none cursor-pointer hover:scale-110 transition-transform"
                  >
                    <span
                      className={
                        star <= rating
                          ? "text-amber-400 font-bold"
                          : "text-muted-foreground/30"
                      }
                    >
                      ★
                    </span>
                  </button>
                ))}
                <span className="ml-2 text-xs text-neutral-400 font-sans">
                  {rating} / 5
                </span>
              </div>
            </FormField>

            <FormField label="Status" required>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full h-9 rounded-md border border-neutral-200 bg-white px-2 text-sm outline-none focus-visible:border-neutral-900 font-sans text-neutral-800"
              >
                <option value="PENDING">Pending Approval</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </FormField>
          </div>

          <FormField label="Review Comment" required>
            <textarea
              rows={4}
              placeholder="Write the review comment here..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-md border border-border bg-white px-2.5 py-2 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary resize-none font-sans text-foreground"
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="cursor-pointer">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid} className="cursor-pointer bg-primary text-white hover:bg-primary/95">
            {editing ? "Save Changes" : "Create Review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
