"use client";

import Link from "next/link";
import { RiFacebookFill, RiInstagramLine, RiWhatsappLine } from "react-icons/ri";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <h3 className="font-sans text-xl tracking-[0.25em] font-semibold mb-4">NEUVANTE</h3>
            <p className="text-sm opacity-60 leading-relaxed mb-6 font-sans">
              Authentic fragrances, carefully curated. Full presentations and precision decants from Bangladesh's premium fragrance destination.
            </p>
            <div className="flex items-center gap-2.5">
              <a
                href="https://www.facebook.com/profile.php?id=61574378510551"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-[4px] bg-white/10 hover:bg-[#1877F2] text-white/80 hover:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 border border-white/10 hover:border-[#1877F2]"
              >
                <RiFacebookFill className="w-4 h-4" />
              </a>
              <a
                href="https://www.instagram.com/neuvante_"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-[4px] bg-white/10 hover:bg-[#E4405F] text-white/80 hover:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 border border-white/10 hover:border-[#E4405F]"
              >
                <RiInstagramLine className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/8801995189877"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-[4px] bg-white/10 hover:bg-[#25D366] text-white/80 hover:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 border border-white/10 hover:border-[#25D366]"
              >
                <RiWhatsappLine className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-xs font-semibold tracking-[0.2em] uppercase mb-5 opacity-70 font-sans">Shop</h4>
            <div className="space-y-3">
              <Link href="/shop" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Shop All</Link>
              <Link href="/shop?type=full" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Full Presentations</Link>
              <Link href="/shop?type=decant" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Decants</Link>
              <Link href="/shop?season=summer" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Summer</Link>
              <Link href="/shop?season=winter" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Winter</Link>
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-semibold tracking-[0.2em] uppercase mb-5 opacity-70 font-sans">Company</h4>
            <div className="space-y-3">
              <Link href="/about" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">About Us</Link>
              <Link href="/faq" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">FAQ</Link>
              <Link href="/contact" className="block text-sm opacity-60 hover:opacity-100 transition-opacity font-sans">Contact</Link>
            </div>
          </div>

          {/* Policies */}
          <div>
            <h4 className="text-xs font-semibold tracking-[0.2em] uppercase mb-5 opacity-70 font-sans">Policies</h4>
            <div className="space-y-3 font-sans">
              <span className="block text-sm opacity-60">Shipping Policy</span>
              <span className="block text-sm opacity-60">Return Policy</span>
              <span className="block text-sm opacity-60">Privacy Policy</span>
              <span className="block text-sm opacity-60">Terms of Service</span>
            </div>
          </div>
        </div>

        <div className="border-t border-primary-foreground/10 mt-14 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs opacity-45 font-sans">© 2026 Neuvante. All rights reserved. Based in Bangladesh.</p>
          <p className="text-xs opacity-45 font-sans">All prices in BDT (৳)</p>
        </div>
      </div>
    </footer>
  );
}
