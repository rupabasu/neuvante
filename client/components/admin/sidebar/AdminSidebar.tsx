"use client";

import { getCurrentUser, logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import {
  ExternalLink,
  Globe,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { adminNavGroups } from "./admin-nav-config";

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

interface UserSession {
  id: string;
  name: string;
  email: string;
  role: string;
  image_url?: string | null;
}

const PUBLIC_STORE_URL =
  process.env.NEXT_PUBLIC_STORE_URL || "https://neuvante.vercel.app";

export function AdminSidebar({ collapsed, onToggle }: AdminSidebarProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);

  // Load the current user profile dynamically on mount
  useEffect(() => {
    async function loadUser() {
      const response = await getCurrentUser();
      if (response.success && response.user) {
        setUser(response.user);
      }
    }
    loadUser();
  }, []);

  // Handle logout trigger
  const handleLogout = async () => {
    const response = await logoutAction();
    if (response.success) {
      window.location.href = "/login";
    }
  };

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "group relative flex h-screen flex-col border-r border-neutral-200 bg-white text-neutral-900 transition-all duration-300 ease-in-out",
        collapsed ? "w-[60px]" : "w-[240px]",
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex items-center px-3 transition-all duration-300",
          collapsed
            ? "h-20 flex-col justify-center gap-1.5"
            : "h-14 justify-between",
        )}
      >
        {!collapsed && (
          <span className="truncate text-md font-black tracking-widest text-neutral-900 uppercase">
            Admin Portal
          </span>
        )}

        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggle}
              className="size-7 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="size-4" />
            </Button>

            <a
              href={PUBLIC_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Live Store (neuvante.vercel.app)"
              className="flex size-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
              aria-label="Open Live Store"
            >
              <ExternalLink className="size-4" />
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-1 shrink-0">
            <a
              href={PUBLIC_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Live Store (neuvante.vercel.app)"
              className="flex size-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
              aria-label="Open Live Store"
            >
              <ExternalLink className="size-4" />
            </a>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggle}
              className="size-7 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          </div>
        )}
      </div>

      <Separator className="bg-neutral-200" />

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden px-2 py-4">
        {adminNavGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            {!collapsed && (
              <p className="mb-1.5 px-2 text-[9px] font-bold uppercase tracking-widest text-neutral-400">
                {group.title}
              </p>
            )}
            {group.items.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-all duration-150",
                    isActive
                      ? "bg-black text-white font-semibold shadow-sm"
                      : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User Session Footer */}
      {user && (
        <>
          <hr className="h-px bg-gray-300" />
          <div
            className={cn(
              "flex items-center px-3 py-3.5 transition-all duration-300 ease-in-out bg-white",
              collapsed ? "justify-center h-auto flex-col gap-3" : "h-16",
            )}
          >
            {collapsed ? (
              <div className="flex flex-col items-center gap-3">
                <Link
                  href="/admin"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black border border-neutral-800 text-white font-bold text-lg shadow-sm hover:opacity-80 transition overflow-hidden"
                  title={`${user.name} — Go to Dashboard`}
                >
                  {user.image_url ? (
                    <img
                      src={user.image_url}
                      alt={user.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </Link>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleLogout}
                  className="text-neutral-500 hover:bg-neutral-100 hover:text-red-600 cursor-pointer rounded-md shrink-0"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 w-full">
                <Link
                  href="/admin"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black border border-neutral-800 text-white font-bold text-lg shadow-sm hover:opacity-80 transition overflow-hidden"
                  title="Go to Dashboard"
                >
                  {user.image_url ? (
                    <img
                      src={user.image_url}
                      alt={user.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </Link>
                <Link href="/admin" className="flex flex-1 flex-col min-w-0 hover:opacity-70 transition">
                  <span className="truncate text-sm font-semibold text-neutral-900">
                    {user.name}
                  </span>
                  <span className="truncate text-[9px] text-neutral-500 uppercase font-bold tracking-wider mt-0.5">
                    {user.role.replace("_", " ")}
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleLogout}
                  className="text-neutral-500 hover:bg-neutral-100 hover:text-red-600 cursor-pointer rounded-md shrink-0"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut className="size-4" />
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
