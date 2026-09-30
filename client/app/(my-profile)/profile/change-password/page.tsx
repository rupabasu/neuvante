"use client";

import React, { useState, useTransition, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { changePasswordAction } from "@/actions/auth";

const ChangePasswordPage = () => {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-6 animate-pulse font-sans">
        <Card className="bg-white border-neutral-100 shadow-sm rounded-xl overflow-hidden">
          <CardHeader className="pb-4 border-b border-neutral-50 px-8 py-6 space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-neutral-200 rounded-lg" />
              <div className="h-7 w-48 bg-neutral-200 rounded" />
            </div>
            <div className="h-4 w-96 bg-neutral-200 rounded" />
          </CardHeader>
          <CardContent className="px-8 py-8 space-y-6 max-w-md">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <div className="h-4 w-28 bg-neutral-200 rounded" />
                <div className="h-10 bg-neutral-200 rounded-xl" />
              </div>
            ))}
            <div className="h-11 bg-neutral-200 rounded-full w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      toast.error("Please enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    startTransition(async () => {
      const response = await changePasswordAction({
        currentPassword,
        newPassword,
      });

      if (response.success) {
        toast.success("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(response.error || "Failed to update password");
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="bg-white border-neutral-100 shadow-sm rounded-xl overflow-hidden">
        <CardHeader className="pb-4 border-b border-neutral-50 px-8 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold text-neutral-800">
              Change Password
            </CardTitle>
          </div>
          <CardDescription className="text-neutral-500">
            Ensure your account is using a long, random password to stay secure.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 py-8">
          <form className="max-w-md space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="current">Current Password</Label>
              <div className="relative">
                <Input 
                  id="current" 
                  type={showCurrent ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="pr-10"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={isPending}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new">New Password</Label>
              <div className="relative">
                <Input 
                  id="new" 
                  type={showNew ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="pr-10"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isPending}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="text-[11px] text-neutral-400">Password must be at least 8 characters long.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm New Password</Label>
              <div className="relative">
                <Input 
                  id="confirm" 
                  type={showConfirm ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="pr-10"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isPending}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button 
              type="submit"
              disabled={isPending}
              className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-6 disabled:opacity-70"
            >
              {isPending ? "Updating Password..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChangePasswordPage;
