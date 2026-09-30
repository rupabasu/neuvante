"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ChevronDown, ShoppingCart, User } from "lucide-react";
import { navLinks } from "./nav-config";
import { motion, AnimatePresence } from "framer-motion";

const MobileNav = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const toggleDropdown = (name: string) => {
    setOpenDropdown(openDropdown === name ? null : name);
  };

  return (
    <div className="lg:hidden flex items-center justify-between h-16 px-4 w-full">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2">
        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center shadow-md">
          <span className="text-white font-bold text-sm text-center">M</span>
        </div>
        <span className="text-xl font-bold tracking-tight text-black">
          projects-e-com<span className="text-primary">.</span>
        </span>
      </Link>

      <div className="flex items-center gap-4">
        <Link href="/cart" className="p-1 text-black relative">
          <ShoppingCart className="w-6 h-6" />
          <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 bg-primary text-[10px] font-black text-white rounded-full flex items-center justify-center ring-2 ring-white">
            2
          </span>
        </Link>
        <button
          onClick={() => setIsOpen(true)}
          className="p-1 text-black"
          aria-label="Open menu"
        >
          <Menu className="w-8 h-8" />
        </button>
      </div>

      {/* Slide-out Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[1000]"
            />

            {/* Content Sidebar */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 35, stiffness: 350 }}
              className="fixed top-0 right-0 bottom-0 h-dvh w-[85%] max-w-[340px] bg-white z-[1001] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-white sticky top-0 z-20">
                <span className="text-lg font-black uppercase tracking-widest text-black">Navigation</span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full text-black transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="flex-1 overflow-y-auto bg-white p-6">
                <div className="flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <div key={link.name} className="flex flex-col mb-1">
                      {link.dropdown ? (
                        <div className="bg-gray-50/50 rounded-2xl overflow-hidden border border-gray-100/50">
                          <button
                            onClick={() => toggleDropdown(link.name)}
                            className="flex items-center justify-between w-full p-4 text-base font-bold text-black group"
                          >
                            {link.name}
                            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${openDropdown === link.name ? "rotate-180" : ""}`} />
                          </button>
                          <AnimatePresence>
                            {openDropdown === link.name && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="bg-white px-2"
                              >
                                {link.dropdown.map((sub) => (
                                  <Link
                                    key={sub.name}
                                    href={sub.href}
                                    onClick={() => setIsOpen(false)}
                                    className="block py-3 px-4 text-sm text-gray-600 hover:text-primary font-bold transition-all border-l-2 border-transparent hover:border-primary ml-2 mb-2"
                                  >
                                    {sub.name}
                                  </Link>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ) : (
                        <Link
                          href={link.href}
                          onClick={() => setIsOpen(false)}
                          className="flex items-center justify-between p-4 text-base font-bold text-black rounded-2xl hover:bg-gray-50 hover:text-primary transition-all group"
                        >
                          {link.name}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </nav>

              {/* Drawer Footer */}
              <div className="p-6 border-t border-gray-100 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center gap-2 w-full py-4 bg-black text-white rounded-2xl font-black text-sm uppercase tracking-wider active:scale-[0.98] transition-all hover:bg-gray-900 shadow-xl"
                >
                  <User className="w-5 h-5 font-bold" />
                  Sign In
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileNav;


