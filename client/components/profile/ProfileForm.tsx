"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import React from "react";
import { updateProfileAction } from "@/actions/auth";

interface ProfileFormProps {
  initialUser: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    imageUrl: string;
  };
}

export default function ProfileForm({ initialUser }: ProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [firstName, setFirstName] = useState(initialUser.firstName);
  const [lastName, setLastName] = useState(initialUser.lastName);
  const [email] = useState(initialUser.email);
  const [phone, setPhone] = useState(initialUser.phone);
  const [imageUrl] = useState(initialUser.imageUrl);

  const handleSubmit = (e: React.FormEvent) => {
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
        setTimeout(() => {
          window.location.reload();
        }, 800);
      } else {
        toast.error(response.error || "Failed to update profile");
      }
    });
  };

  const getInitials = () => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "U";
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl bg-card p-8 shadow-soft space-y-6 border border-border/40"
    >
      <div>
        <h2 className="font-sans text-2xl font-bold text-primary">Profile information</h2>
        <p className="text-sm text-muted-foreground">Keep your details up to date.</p>
      </div>

      <div className="flex items-center gap-4 pb-2">
        <div className="h-16 w-16 rounded-full bg-secondary border border-border grid place-items-center font-sans text-primary text-xl font-semibold overflow-hidden">
          {imageUrl ? (
            <img src={imageUrl} alt={firstName} className="h-full w-full object-cover" />
          ) : (
            getInitials()
          )}
        </div>
        <Button variant="outline" className="rounded-full cursor-pointer" type="button" disabled>
          Verified Account
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-sans font-semibold text-primary">First name</label>
          <Input
            className="mt-1.5 h-11 rounded-xl"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            disabled={isPending}
            required
          />
        </div>
        <div>
          <label className="text-xs font-sans font-semibold text-primary">Last name</label>
          <Input
            className="mt-1.5 h-11 rounded-xl"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            disabled={isPending}
          />
        </div>
        <div>
          <label className="text-xs font-sans font-semibold text-primary">Email Address</label>
          <Input
            type="email"
            className="mt-1.5 h-11 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
            value={email}
            disabled
          />
        </div>
        <div>
          <label className="text-xs font-sans font-semibold text-primary">Phone Number</label>
          <Input
            className="mt-1.5 h-11 rounded-xl"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={isPending}
            placeholder="+880 1XXX-XXXXXX"
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-primary hover:bg-primary/90 h-11 px-7 cursor-pointer text-primary-foreground disabled:opacity-70"
      >
        {isPending ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}
