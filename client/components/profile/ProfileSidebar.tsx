"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  User,
  ShoppingBag,
  Lock,
  Heart,
  Bell,
  ChevronRight,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const sidebarLinks = [
  {
    title: "My Account",
    href: "/profile",
    icon: User,
  },
  {
    title: "My Orders",
    href: "/profile/orders",
    icon: ShoppingBag,
  },
  {
    title: "Change Password",
    href: "/profile/change-password",
    icon: Lock,
  },
  {
    title: "Wishlists",
    href: "/profile/wishlist",
    icon: Heart,
  },
  {
    title: "Notification",
    href: "/profile/notifications",
    icon: Bell,
  },
];

const ProfileSidebar = () => {
  const pathname = usePathname();

  return (
    <aside className="w-full lg:w-80 flex flex-col gap-4">
      {/* User Info Card */}
      <Card className="bg-white border-neutral-100 shadow-sm rounded-xl gap-0 overflow-hidden">
        <div className="px-4 py-2 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-neutral-100 overflow-hidden border-2 border-primary/10">
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=xyz"
              alt="User"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <h3 className="font-bold text-neutral-800">Mr XYZ</h3>
            <div className="flex items-center gap-1 text-sm text-neutral-500">
              <Wallet className="w-3.5 h-3.5 text-orange-500" />
              <span>projects-e-com Cash: </span>
              <span className="font-semibold text-orange-500">৳10</span>
            </div>
            <Link
              href="/profile"
              className="text-xs text-primary font-medium hover:underline mt-1"
            >
              View profile
            </Link>
          </div>
        </div>

        <hr />
        {/* Navigation Links */}
        <nav className="flex flex-col">
          {sidebarLinks.map((link, index) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;

            return (
              <React.Fragment key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "flex items-center justify-between px-6 py-4 group",
                    isActive
                      ? "bg-primary/5 text-primary border-l-4 border-primary"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 border-l-4 border-transparent",
                  )}
                >
                  <div className="flex items-center gap-4">
                    <Icon
                      className={cn(
                        "w-5 h-5",
                        isActive
                          ? "text-primary"
                          : "text-neutral-400 group-hover:text-neutral-600",
                      )}
                    />
                    <span className="font-medium text-[15px]">
                      {link.title}
                    </span>
                  </div>
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 text-neutral-300",
                      isActive ? "text-primary" : "",
                    )}
                  />
                </Link>
                {index < sidebarLinks.length - 1 && (
                  <Separator className="mx-6 bg-neutral-50" />
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </Card>

      {/* Footer link style item like the screenshot */}
      <div className="px-6 py-2 flex items-center gap-4">
        <Link
          href=""
          className="text-sm font-medium text-neutral-400 hover:text-neutral-600 transition-colors"
        >
          Privacy Policy
        </Link>
        <Link
          href=""
          className="text-sm font-medium text-neutral-400 hover:text-neutral-600 transition-colors"
        >
          Terms & Conditions
        </Link>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
