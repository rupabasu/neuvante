"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ShoppingCart, User } from "lucide-react";
import { navLinks } from "./nav-config";
import { motion, AnimatePresence } from "framer-motion";

const DesktopNav = () => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  return (
    <div className="hidden lg:flex items-center justify-between w-full h-20 px-8 container mx-auto">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 group">
        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform duration-300">
          <span className="text-primary-foreground font-bold text-xl">M</span>
        </div>
        <span className="text-2xl font-bold tracking-tight text-foreground">
          projects-e-com<span className="text-primary">.</span>
        </span>
      </Link>

      {/* Menu Items */}
      <nav className="flex items-center gap-8">
        {navLinks.map((link) => (
          <div
            key={link.name}
            className="relative"
            onMouseEnter={() => link.dropdown && setOpenDropdown(link.name)}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            {link.dropdown ? (
              <button className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-2 cursor-pointer">
                {link.name}
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${openDropdown === link.name ? "rotate-180" : ""}`} />
              </button>
            ) : (
              <Link
                href={link.href}
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-2 relative group"
              >
                {link.name}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full" />
              </Link>
            )}

            {/* Dropdown Menu */}
            <AnimatePresence>
              {link.dropdown && openDropdown === link.name && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className="absolute top-full left-0 w-56 bg-card border border-border rounded-xl shadow-xl py-2 z-50 overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
                  {link.dropdown.map((sub) => (
                    <Link
                      key={sub.name}
                      href={sub.href}
                      className="block px-4 py-3 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </nav>

      {/* Right Actions */}
      <div className="flex items-center gap-4">
        <Link
          href="/cart"
          className="relative p-2 text-muted-foreground hover:text-foreground transition-all hover:bg-muted rounded-full"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="absolute top-0 right-0 w-4 h-4 bg-primary text-[10px] font-bold text-primary-foreground rounded-full flex items-center justify-center">
            2
          </span>
        </Link>
        <div className="h-6 w-[1px] bg-border mx-2" />
        <Link
          href="/login"
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-full text-sm font-semibold hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20 transition-all active:scale-95"
        >
          <User className="w-4 h-4" />
          Login
        </Link>
      </div>
    </div>
  );
};

export default DesktopNav;
