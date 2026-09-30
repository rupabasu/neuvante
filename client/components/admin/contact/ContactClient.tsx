"use client";

import { useState } from "react";
import { Search, Eye, Trash2, Loader2, MailCheck, ShieldAlert, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getAdminContactsAction, deleteAdminContactAction, type AdminContact } from "@/actions/contacts";
import { ContactDetailModal } from "./ContactDetailModal";

interface Props {
  initialContacts?: AdminContact[];
}

export function ContactClient({ initialContacts = [] }: Props) {
  const [contacts, setContacts] = useState<AdminContact[]>(initialContacts);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedContact, setSelectedContact] = useState<AdminContact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminContact | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Fetch contacts from server action
  async function loadContacts(silent = false) {
    if (!silent) setLoading(true);
    const res = await getAdminContactsAction();
    if (res.success && res.data) {
      setContacts(res.data);
    } else {
      toast.error(res.error || "Failed to load contact submissions");
    }
    if (!silent) setLoading(false);
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadContacts(true);
      toast.success("Contact messages refreshed");
    } catch {
      toast.error("Failed to refresh contact messages");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filter contacts based on search query
  const filteredContacts = contacts.filter((contact) => {
    const term = search.toLowerCase();
    return (
      contact.name.toLowerCase().includes(term) ||
      contact.email.toLowerCase().includes(term) ||
      contact.message.toLowerCase().includes(term)
    );
  });

  // Handle delete inquiry
  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    setActionLoading(deleteTarget.id);
    const res = await deleteAdminContactAction(deleteTarget.id);

    if (res.success) {
      toast.success("Contact inquiry deleted successfully");
      setDeleteTarget(null);
      loadContacts();
    } else {
      toast.error(res.error || "Failed to delete contact inquiry");
    }
    setActionLoading(null);
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans tracking-tight text-neutral-900">
            Contact Messages
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-1">
            View and respond to inquiries submitted by customers through the contact form.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh messages"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-600 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 bg-white p-4 rounded-lg border border-neutral-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
          <Input
            placeholder="Search by name, email, or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm bg-white border-neutral-200 font-sans text-neutral-800 focus-visible:border-neutral-950 focus-visible:ring-0"
          />
        </div>
        {search && (
          <Button
            variant="ghost"
            onClick={() => setSearch("")}
            className="text-xs h-9 font-sans font-medium text-neutral-500 hover:text-black cursor-pointer"
          >
            Clear Search
          </Button>
        )}
      </div>

      {/* Table grid */}
      <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/50">
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Sender
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Email
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Message
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Date
                </th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-neutral-500 font-sans uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-neutral-400 mx-auto mb-2" />
                    <span className="text-xs text-neutral-400 font-sans">Loading messages...</span>
                  </td>
                </tr>
              ) : filteredContacts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-16 text-center text-neutral-400 font-sans text-sm"
                  >
                    No messages found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className="hover:bg-neutral-50/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedContact(contact)}
                  >
                    {/* Sender Name */}
                    <td className="px-5 py-3">
                      <span className="font-semibold text-neutral-900 text-sm font-sans block group-hover:text-black">
                        {contact.name}
                      </span>
                    </td>

                    {/* Email */}
                    <td className="px-5 py-3">
                      <span className="text-xs text-neutral-500 font-mono block">
                        {contact.email}
                      </span>
                    </td>

                    {/* Truncated Message Preview */}
                    <td className="px-5 py-3 text-neutral-600 max-w-xs md:max-w-md truncate text-sm font-sans">
                      {contact.message}
                    </td>

                    {/* Date Received */}
                    <td className="px-5 py-3 whitespace-nowrap text-xs text-neutral-400 font-sans">
                      {new Date(contact.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>

                    {/* Action Buttons */}
                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setSelectedContact(contact)}
                          className="text-neutral-400 hover:text-black cursor-pointer h-8 w-8 p-0 hover:bg-neutral-100 rounded-md shrink-0 transition-colors"
                          title="View Inquiry"
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={actionLoading === contact.id}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer h-8 w-8 p-0 hover:bg-neutral-100 rounded-md shrink-0 transition-colors"
                          onClick={() => setDeleteTarget(contact)}
                          title="Delete Message"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="border-t border-neutral-200 bg-white px-5 py-3.5 flex items-center justify-between font-sans">
          <span className="text-xs text-neutral-500 font-sans">
            Total Messages: {filteredContacts.length}
          </span>
        </div>
      </div>

      {/* Details modal */}
      <ContactDetailModal
        open={!!selectedContact}
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
        onDeleteClick={(contact) => setDeleteTarget(contact)}
      />

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md bg-white border border-neutral-200 rounded-xl p-6 font-sans">
          <DialogHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 mb-3 border border-red-200">
              <ShieldAlert className="h-6 w-6 text-red-600" />
            </div>
            <DialogTitle className="text-center font-sans text-neutral-900 text-lg font-bold">
              Confirm Deletion
            </DialogTitle>
            <DialogDescription className="text-center font-sans text-sm text-neutral-500 mt-1.5">
              Are you sure you want to delete the message from <span className="font-semibold text-neutral-900">"{deleteTarget?.name}"</span>?
              This action is permanent and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-center gap-2 sm:gap-3">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer font-sans h-9 border-neutral-200 hover:bg-neutral-50"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={actionLoading === deleteTarget?.id}
              onClick={handleDeleteConfirm}
              className="cursor-pointer font-sans h-9 bg-red-600 hover:bg-red-700"
            >
              {actionLoading === deleteTarget?.id ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
