"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Mail, Calendar, User, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { type AdminContact } from "@/actions/contacts";

interface ContactDetailModalProps {
  open: boolean;
  onClose: () => void;
  contact: AdminContact | null;
  onDeleteClick: (contact: AdminContact) => void;
}

export function ContactDetailModal({ open, onClose, contact, onDeleteClick }: ContactDetailModalProps) {
  if (!contact) return null;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(contact.email);
    toast.success("Email address copied to clipboard!");
  };

  const formattedDate = new Date(contact.createdAt).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl bg-white border border-neutral-200 shadow-xl rounded-xl p-6 font-sans">
        <DialogHeader className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-400 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded-full font-sans">
              Inquiry Detail
            </span>
          </div>
          <DialogTitle className="text-xl font-bold font-sans text-neutral-900 flex items-center gap-2 mt-1">
            <User className="size-5 text-neutral-500" />
            {contact.name}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-500 font-sans mt-1.5">
            <span className="flex items-center gap-1.5 font-mono">
              <Mail className="size-3.5 text-neutral-400" />
              {contact.email}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="size-3.5 text-neutral-400" />
              {formattedDate}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-4">
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 font-sans">
              Message
            </h4>
            <div className="p-4 bg-neutral-50 rounded-lg border border-neutral-200 text-neutral-800 text-sm font-sans whitespace-pre-wrap leading-relaxed min-h-[120px] max-h-[280px] overflow-y-auto">
              {contact.message}
            </div>
          </div>
        </div>

        <DialogFooter className="border-t border-neutral-100 pt-4 flex flex-row items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyEmail}
            className="flex items-center gap-1.5 h-9 font-sans text-xs border-neutral-200 bg-white hover:bg-neutral-50 hover:text-black cursor-pointer"
          >
            <Copy className="size-3.5" />
            Copy Email
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onClose();
                onDeleteClick(contact);
              }}
              className="flex items-center gap-1.5 h-9 font-sans text-xs text-white bg-red-600 hover:bg-red-700 cursor-pointer"
            >
              <Trash2 className="size-3.5" />
              Delete Inquiry
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 font-sans text-xs border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
            >
              Close
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
