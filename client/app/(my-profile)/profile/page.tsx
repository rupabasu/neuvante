"use client";

import { useEffect, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import React from "react";
import {
  getCurrentUser,
  updateProfileAction,
  changePasswordAction,
} from "@/actions/auth";
import {
  Loader2,
  CheckCircle2,
  KeyRound,
} from "lucide-react";

export default function ProfilePage() {
  const [isPending, startTransition] = useTransition();
  const [isPasswordPending, startPasswordTransition] = useTransition();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await getCurrentUser();
        if (response.success && response.user) {
          const nameParts = (response.user.name || "").split(" ");
          setFirstName(nameParts[0] || "");
          setLastName(nameParts.slice(1).join(" ") || "");
          setEmail(response.user.email || "");
          setPhone(response.user.phone || "");
          setImageUrl(response.user.image_url || "");
        } else {
          setFirstName("Neuvante");
          setLastName("Customer");
          setEmail("customer@neuvante.com");
          setPhone("+880 1711-000000");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const fullName = `${firstName} ${lastName}`.trim();
    if (!fullName) {
      toast.error("Name cannot be empty");
      return;
    }

    startTransition(async () => {
      const response = await updateProfileAction({ name: fullName, phone });
      if (response.success) {
        toast.success("Profile updated successfully!");
      } else {
        toast.error(response.error || "Failed to update profile");
      }
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      return toast.error("Please enter your current password");
    }
    if (!newPassword || newPassword.length < 8) {
      return toast.error("New password must be at least 8 characters");
    }
    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match");
    }

    startPasswordTransition(async () => {
      const response = await changePasswordAction({
        currentPassword,
        oldPassword: currentPassword,
        newPassword,
      });

      if (response.success) {
        toast.success("Password changed successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(response.error || "Failed to change password");
      }
    });
  };

  const getInitials = () => {
    const f = firstName.trim() ? firstName.charAt(0) : "U";
    const l = lastName.trim() ? lastName.charAt(0) : "";
    return `${f}${l}`.toUpperCase();
  };

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse font-sans">
        <div className="rounded-sm bg-white p-5 sm:p-6 border border-neutral-200 space-y-5 shadow-none">
          <div className="h-5 w-40 bg-neutral-200 rounded-sm" />
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-neutral-200" />
            <div className="h-7 w-28 bg-neutral-200 rounded-full" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="h-3 w-16 bg-neutral-200 rounded-sm" />
                <div className="h-9 bg-neutral-200 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans">
      {/* Card 1: Personal Information */}
      <form
        onSubmit={handleProfileSubmit}
        className="rounded-sm bg-white p-5 sm:p-6 border border-neutral-200 shadow-none space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-[#1F0A38] text-white border border-[#31145A] grid place-items-center text-xs font-bold overflow-hidden shrink-0">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={firstName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials()
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1F0A38]">
                {firstName} {lastName}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">{email}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-medium self-start sm:self-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified Account
          </div>
        </div>

        <div className="space-y-0.5">
          <h3 className="text-xs font-semibold text-[#1F0A38]">
            Personal Details
          </h3>
          <p className="text-[11px] text-neutral-500">
            Update your personal contact details below
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              First Name <span className="text-red-500">*</span>
            </label>
            <Input
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={isPending}
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              Last Name
            </label>
            <Input
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              Email Address
            </label>
            <Input
              type="email"
              className="h-9 text-xs border-neutral-200 bg-neutral-50 text-neutral-500 cursor-not-allowed rounded-sm shadow-none"
              value={email}
              disabled
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              Phone Number
            </label>
            <Input
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isPending}
              placeholder="+880 1XXX-XXXXXX"
            />
          </div>
        </div>

        <div className="pt-1 flex justify-end">
          <Button
            type="submit"
            disabled={isPending}
            className="h-8 px-4 bg-[#1F0A38] hover:bg-[#2D124D] text-white text-xs font-medium rounded-sm cursor-pointer shadow-none flex items-center gap-1.5"
          >
            {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isPending ? "Saving..." : "Save Details"}
          </Button>
        </div>
      </form>

      {/* Card 2: Security & Password */}
      <form
        onSubmit={handlePasswordSubmit}
        className="rounded-sm bg-white p-5 sm:p-6 border border-neutral-200 shadow-none space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
          <KeyRound className="w-4 h-4 text-[#1F0A38]" />
          <div>
            <h3 className="text-xs font-semibold text-[#1F0A38]">
              Security & Password
            </h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Change your password to keep your account secure
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              Current Password
            </label>
            <Input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={isPasswordPending}
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              New Password
            </label>
            <Input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isPasswordPending}
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">
              Confirm New Password
            </label>
            <Input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isPasswordPending}
              className="h-9 text-xs border-neutral-300 focus-visible:ring-1 focus-visible:ring-[#1F0A38] rounded-sm shadow-none"
            />
          </div>
        </div>

        <div className="pt-1 flex justify-end">
          <Button
            type="submit"
            disabled={isPasswordPending}
            variant="outline"
            className="h-8 px-4 border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-medium rounded-sm cursor-pointer shadow-none flex items-center gap-1.5"
          >
            {isPasswordPending && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            )}
            {isPasswordPending ? "Updating..." : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
