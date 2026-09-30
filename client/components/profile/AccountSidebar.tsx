"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Package, Heart, LogOut, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCurrentUser, logoutAction } from "@/actions/auth";

const navItems = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/profile/orders", label: "My Orders", icon: Package },
  { href: "/profile/wishlist", label: "Wishlist", icon: Heart },
] as const;

interface UserSession {
  id: string;
  name: string;
  email: string;
  role: string;
  image_url?: string | null;
}

export function AccountSidebar() {
  const path = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);

  useEffect(() => {
    async function loadUser() {
      const response = await getCurrentUser();
      if (response.success && response.user) {
        setUser(response.user);
      }
    }
    loadUser();
  }, []);

  const handleLogout = async () => {
    const response = await logoutAction();
    if (response.success) {
      window.location.href = "/login";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div className="sticky top-24 self-start z-20 space-y-4 font-sans">
      {/* --- Mobile Horizontal Navigation Bar --- */}
      <div className="flex lg:hidden overflow-x-auto gap-1.5 p-1.5 bg-white/95 backdrop-blur-md rounded-sm border border-neutral-200 scrollbar-none shadow-xs">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/profile"
              ? path === "/profile"
              : path.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs font-semibold whitespace-nowrap transition cursor-pointer shrink-0",
                active
                  ? "bg-[#1F0A38] text-white shadow-none"
                  : "text-neutral-600 hover:bg-white hover:text-[#1F0A38]",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs font-semibold text-neutral-600 hover:bg-red-50 hover:text-red-600 transition cursor-pointer whitespace-nowrap shrink-0 ml-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </div>

      {/* --- Desktop Vertical Sidebar Card --- */}
      <aside className="hidden lg:block rounded-sm bg-white border border-neutral-200 p-4 shadow-none space-y-4">
        {/* User Avatar & Info */}
        <div className="flex items-center gap-3 pb-3 border-b border-neutral-100">
          <div className="relative h-10 w-10 rounded-full bg-[#1F0A38] text-white border border-[#31145A] grid place-items-center font-sans text-xs font-bold overflow-hidden shrink-0">
            {user?.image_url ? (
              <img
                src={user.image_url}
                alt={user.name}
                className="h-full w-full object-cover"
              />
            ) : user ? (
              getInitials(user.name)
            ) : (
              "U"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-xs text-[#1F0A38] truncate">
              {user?.name || "Customer Account"}
            </div>
            <div className="text-[11px] text-neutral-500 truncate">
              {user?.email || "Signed in"}
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex flex-col gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/profile"
                ? path === "/profile"
                : path.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium transition cursor-pointer",
                  active
                    ? "bg-[#1F0A38] text-white font-semibold shadow-none"
                    : "text-neutral-600 hover:bg-[#F5F0FB] hover:text-[#1F0A38]",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium text-neutral-600 hover:bg-red-50 hover:text-red-600 transition cursor-pointer w-full text-left mt-0.5"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" /> Logout
          </button>
        </nav>

        {/* Info Banner */}
        <div className="p-3 rounded-sm bg-[#FAF7FD] border border-[#E9DCFC] text-xs text-neutral-700 space-y-0.5">
          <div className="flex items-center gap-1.5 font-semibold text-[#1F0A38] text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />{" "}
            Safe & Secure
          </div>
          <p className="text-[10px] text-neutral-500 leading-tight">
            Your personal information and order security are protected.
          </p>
        </div>
      </aside>
    </div>
  );
}
