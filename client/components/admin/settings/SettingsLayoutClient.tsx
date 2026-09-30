"use client";

import React, { useState } from "react";
import {
  SlidersHorizontal,
  Store,
  Bell,
  ShieldCheck,
  ChevronRight,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DecantSettingsClient } from "./DecantSettingsClient";
import type { DecantConfig } from "@/actions/decant-configs";

type SettingsTab = "decants" | "general" | "notifications" | "security";

interface SettingsNavItem {
  id: SettingsTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: string;
}

interface SettingsNavGroup {
  group: string;
  items: SettingsNavItem[];
}

interface Props {
  initialDecantConfigs?: DecantConfig[];
}

export function SettingsLayoutClient({ initialDecantConfigs = [] }: Props) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("decants");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey((prev) => prev + 1);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Settings refreshed");
    }, 400);
  };

  const navGroups: SettingsNavGroup[] = [
    {
      group: "Fragrance & Pricing",
      items: [
        {
          id: "decants",
          label: "Decant Settings",
          description: "Bottle sizes, packaging cost & margins",
          icon: SlidersHorizontal,
          active: activeTab === "decants",
        },
      ],
    },
    {
      group: "Store Preferences",
      items: [
        {
          id: "general",
          label: "General Settings",
          description: "Store name, currency & formats",
          icon: Store,
          active: activeTab === "general",
          badge: "Soon",
        },
        {
          id: "notifications",
          label: "Notifications",
          description: "Email & order status alerts",
          icon: Bell,
          active: activeTab === "notifications",
          badge: "Soon",
        },
        {
          id: "security",
          label: "Security & Access",
          description: "Roles, permissions & audit",
          icon: ShieldCheck,
          active: activeTab === "security",
          badge: "Soon",
        },
      ],
    },
  ];

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
            Settings
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Manage system configurations, pricing calculations, and store preferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh settings"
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

      {/* Main Settings Layout with Internal Sidebar */}
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-start">
        {/* Settings Internal Sidebar */}
        <aside className="bg-white border border-neutral-200 rounded-[4px] p-3 shadow-xs space-y-4">
          {navGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider px-3 py-1 block">
                {group.group}
              </span>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isSelected = item.active;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!item.badge) {
                          setActiveTab(item.id);
                        }
                      }}
                      disabled={!!item.badge}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] text-left transition-colors cursor-pointer text-xs font-sans ${
                        isSelected
                          ? "bg-neutral-900 text-white font-semibold shadow-xs"
                          : item.badge
                          ? "text-neutral-400 hover:bg-transparent cursor-not-allowed opacity-60"
                          : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`size-4 shrink-0 ${
                            isSelected ? "text-white" : "text-neutral-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="block truncate">{item.label}</span>
                        </div>
                      </div>

                      {item.badge ? (
                        <span className="text-[10px] font-semibold uppercase tracking-wider bg-neutral-100 text-neutral-500 px-1.5 py-0.5 rounded-[4px]">
                          {item.badge}
                        </span>
                      ) : (
                        isSelected && (
                          <ChevronRight className="size-3.5 text-neutral-400 shrink-0" />
                        )
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Settings Content Area */}
        <section className="min-w-0">
          {activeTab === "decants" && (
            <DecantSettingsClient
              key={refreshKey}
              initialConfigs={refreshKey === 0 ? initialDecantConfigs : undefined}
            />
          )}

          {activeTab !== "decants" && (
            <div className="bg-white border border-neutral-200 rounded-[4px] p-12 text-center space-y-3">
              <div className="size-12 rounded-[4px] bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
                <Store className="size-6" />
              </div>
              <h3 className="font-bold text-sm text-neutral-900">
                Coming Soon
              </h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                This configuration panel is under development and will be available in an upcoming update.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
