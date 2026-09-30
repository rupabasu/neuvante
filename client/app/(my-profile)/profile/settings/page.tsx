"use client";

import { useState, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse font-sans">
        <div className="rounded-3xl bg-card p-8 shadow-soft border border-border/40 space-y-6">
          <div className="h-7 w-32 bg-neutral-200 rounded" />
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex justify-between items-center py-3 border-b border-border/60 last:border-0">
              <div className="space-y-2">
                <div className="h-4 w-28 bg-neutral-200 rounded" />
                <div className="h-3.5 w-60 bg-neutral-200 rounded" />
              </div>
              <div className="h-6 w-11 bg-neutral-200 rounded-full" />
            </div>
          ))}
        </div>
        <div className="rounded-3xl bg-card p-8 shadow-soft border border-border/40 space-y-6">
          <div className="h-7 w-36 bg-neutral-200 rounded" />
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="h-3.5 w-24 bg-neutral-200 rounded" />
              <div className="h-11 bg-neutral-200 rounded-xl" />
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-24 bg-neutral-200 rounded" />
              <div className="h-11 bg-neutral-200 rounded-xl" />
            </div>
          </div>
          <div className="h-11 w-36 bg-neutral-200 rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-card p-8 shadow-soft space-y-5">
        <h2 className="font-sans text-2xl font-bold text-primary">Preferences</h2>
        {[
          {
            title: "Email updates",
            desc: "New drops, restocks and studio letters.",
          },
          {
            title: "Order notifications",
            desc: "Live updates from packing to delivery.",
          },
          {
            title: "Marketing offers",
            desc: "Occasional discounts and seasonal edits.",
          },
        ].map((s) => (
          <div
            key={s.title}
            className="flex items-center justify-between gap-4 py-3 border-b border-border/60 last:border-0"
          >
            <div>
              <div className="font-sans text-sm font-semibold text-primary">{s.title}</div>
              <div className="text-xs text-muted-foreground">{s.desc}</div>
            </div>
            <Switch defaultChecked />
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-card p-8 shadow-soft space-y-4">
        <h2 className="font-sans text-2xl font-bold text-primary">Change password</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-sans font-semibold text-primary">
              Current password
            </label>
            <Input type="password" className="mt-1.5 h-11 rounded-xl" />
          </div>
          <div>
            <label className="text-xs font-sans font-semibold text-primary">
              New password
            </label>
            <Input type="password" className="mt-1.5 h-11 rounded-xl" />
          </div>
        </div>
        <Button className="rounded-full bg-primary hover:bg-primary/90 h-11 px-7 cursor-pointer text-primary-foreground">
          Update password
        </Button>
      </div>

      <div className="rounded-3xl bg-card p-8 shadow-soft">
        <h2 className="font-sans text-2xl font-bold text-primary">Danger zone</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Delete your account and all associated data.
        </p>
        <Button
          variant="outline"
          className="mt-4 rounded-full border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
        >
          Delete account
        </Button>
      </div>
    </div>
  );
}
