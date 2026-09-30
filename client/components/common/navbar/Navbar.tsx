"use client";

import { getCurrentUser, logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import {
    Compass,
    Heart,
    Home,
    LogOut,
    Menu,
    Search,
    ShoppingBag,
    User,
    X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navLinks } from "./nav-config";

interface UserSession {
  id: string;
  name: string;
  email: string;
  role: string;
  image_url?: string | null;
}

export default function Header() {
  const cartCount = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const wishCount = useWishlist((s) => s.ids.length);
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<UserSession | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setOpen(false);
    }
  };

  useEffect(() => {
    async function loadUser() {
      const response = await getCurrentUser();
      if (response.success && response.user) {
        setUser(response.user as any);
      }
    }
    loadUser();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const response = await logoutAction();
    if (response.success) {
      setUser(null);
      setDropdownOpen(false);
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
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#25144A] text-white border-b border-[#3B1F75]/50 transition-all duration-200 ease-in-out shadow-sm">
        <nav className="flex justify-between items-center px-4 sm:px-6 lg:px-8 h-16 md:h-20 max-w-7xl mx-auto">
          <div className="flex items-center gap-8 lg:gap-12">
            {/* Logo */}
            <Link
              href="/"
              className="font-sans text-xl md:text-2xl tracking-[0.25em] font-semibold text-white hover:opacity-90 transition-opacity shrink-0"
            >
              NEUVANTE
            </Link>

            {/* Navigation Links */}
            <div className="hidden md:flex gap-6 lg:gap-8">
              {navLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "font-sans text-[13px] tracking-wide transition-opacity py-1 relative",
                    pathname === l.href
                      ? "text-white opacity-100 font-semibold"
                      : "text-white/75 hover:text-white hover:opacity-100"
                  )}
                >
                  {l.name}
                  {pathname === l.href && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#A78BFA] rounded-full shadow-[0_0_8px_rgba(167,139,250,0.7)]" />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Right side items */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Desktop Search Bar */}
            <form onSubmit={onSearchSubmit} className="hidden lg:flex items-center px-4 py-1.5 bg-[#381A6B]/60 rounded-full border border-[#522998]/60 focus-within:border-[#8B5CF6] focus-within:bg-[#381A6B]/90 transition-all">
              <Search className="h-4 w-4 text-white/70" />
              <input
                type="text"
                placeholder="Search premium fragrances..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none focus:outline-none focus:ring-0 text-xs ml-2 w-36 lg:w-48 placeholder:text-white/50 text-white font-sans"
              />
            </form>

            {/* Wishlist */}
            <Link
              href="/profile/wishlist"
              className="relative h-9 w-9 flex items-center justify-center rounded-full hover:bg-[#381A6B]/70 transition text-white"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-[#7C3AED] text-[9px] font-bold text-white grid place-items-center shadow-xs">
                  {wishCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              className="relative h-9 w-9 flex items-center justify-center rounded-full hover:bg-[#381A6B]/70 transition text-white"
              aria-label="Cart"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-[#7C3AED] text-[9px] font-bold text-white grid place-items-center shadow-xs">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Profile */}
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="h-9 w-9 overflow-hidden flex items-center justify-center rounded-full bg-[#381A6B] text-white hover:bg-[#49228C] transition cursor-pointer border border-[#522998]/60 font-sans text-xs font-semibold"
                >
                  {user.image_url ? (
                    <img
                      src={user.image_url}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(user.name)
                  )}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-[4px] bg-white text-slate-800 border border-slate-100 shadow-hover py-2 animate-fade-in z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-[#25144A] font-sans truncate">
                        {user.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <div className="py-1">
                      <Link
                        href={user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "STAFF" ? "/admin" : "/profile"}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs text-slate-600 hover:bg-[#F5F0FB] hover:text-[#25144A] transition font-sans"
                      >
                        <User className="h-3.5 w-3.5" /> {user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "STAFF" ? "Dashboard" : "My Profile"}
                      </Link>
                      <Link
                        href="/profile/orders"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs text-slate-600 hover:bg-[#F5F0FB] hover:text-[#25144A] transition font-sans"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" /> My Orders
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 py-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition font-sans text-left cursor-pointer font-medium"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="h-9 w-9 flex items-center justify-center rounded-full hover:bg-[#381A6B]/70 transition text-white"
                aria-label="Account"
              >
                <User className="h-4 w-4" />
              </Link>
            )}

            {/* Mobile hamburger menu toggle */}
            <button
              onClick={() => setOpen(!open)}
              className="md:hidden p-1.5 rounded-full hover:bg-[#381A6B]/70 text-white transition"
              aria-label="Menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Top Mobile Navigation Dropdown */}
        {open && (
          <nav className="md:hidden px-4 pb-4 flex flex-col gap-1 animate-fade-in border-t border-[#3B1F75]/40 bg-[#25144A] pt-2">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "px-3 py-2 rounded-[4px] text-sm font-sans transition-colors",
                  pathname === l.href
                    ? "bg-[#381A6B] text-white font-medium"
                    : "text-white/80 hover:text-white hover:bg-[#381A6B]/40"
                )}
              >
                {l.name}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href={user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "STAFF" ? "/admin" : "/profile"}
                  onClick={() => setOpen(false)}
                  className="px-3 py-2 rounded-[4px] text-sm font-sans text-white/80 hover:text-white hover:bg-[#381A6B]/40"
                >
                  {user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "STAFF" ? `Dashboard (${user.name})` : `My Profile (${user.name})`}
                </Link>
                <button
                  onClick={() => {
                    setOpen(false);
                    handleLogout();
                  }}
                  className="px-3 py-2 rounded-[4px] text-sm font-sans text-red-300 text-left hover:bg-[#381A6B]/40 cursor-pointer"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-[4px] text-sm font-sans text-white/80 hover:text-white hover:bg-[#381A6B]/40"
              >
                Login / Register
              </Link>
            )}
          </nav>
        )}
      </header>

      {/* Mobile Navigation Shell (Bottom Navigation Bar) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#25144A]/95 backdrop-blur-md border-t border-[#3B1F75]/50 shadow-elegant flex justify-around items-center h-16 z-50 px-2 pb-safe">
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center gap-0.5 text-xs transition",
            pathname === "/" ? "text-white font-semibold" : "text-[#C4B5FD]/70 hover:text-white"
          )}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px]">Home</span>
        </Link>
        <Link
          href="/shop"
          className={cn(
            "flex flex-col items-center gap-0.5 text-xs transition",
            pathname === "/shop" ? "text-white font-semibold" : "text-[#C4B5FD]/70 hover:text-white"
          )}
        >
          <ShoppingBag className="h-5 w-5" />
          <span className="text-[10px]">Shop</span>
        </Link>
        <Link
          href="/categories"
          className={cn(
            "flex flex-col items-center gap-0.5 text-xs transition",
            pathname === "/categories" ? "text-white font-semibold" : "text-[#C4B5FD]/70 hover:text-white"
          )}
        >
          <Compass className="h-5 w-5" />
          <span className="text-[10px]">Explore</span>
        </Link>
        <Link
          href="/cart"
          className={cn(
            "flex flex-col items-center gap-0.5 text-xs transition relative",
            pathname === "/cart" ? "text-white font-semibold" : "text-[#C4B5FD]/70 hover:text-white"
          )}
        >
          <ShoppingBag className="h-5 w-5" />
          {cartCount > 0 && (
            <span className="absolute top-0.5 right-3.5 h-3.5 min-w-3.5 px-0.5 rounded-full bg-[#7C3AED] text-[8px] font-bold text-white grid place-items-center">
              {cartCount}
            </span>
          )}
          <span className="text-[10px]">Cart</span>
        </Link>
        <Link
          href="/profile"
          className={cn(
            "flex flex-col items-center gap-0.5 text-xs transition",
            pathname.startsWith("/profile") ? "text-white font-semibold" : "text-[#C4B5FD]/70 hover:text-white"
          )}
        >
          <User className="h-5 w-5" />
          <span className="text-[10px]">Profile</span>
        </Link>
      </div>
    </>
  );
}

