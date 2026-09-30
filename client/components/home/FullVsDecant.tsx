"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { motion } from "framer-motion";

export default function FullVsDecant() {
  return (
    <section className="py-24 md:py-32 bg-[#120522] text-[#F5F0FB] relative overflow-hidden">
      {/* Subtle background ambient glow */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-[#6D28D9]/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-[#31145A]/25 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-20">
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-normal text-white tracking-tight mb-5">
            Full Presentations vs. Decants
          </h2>
          <p className="font-sans text-sm sm:text-base text-[#D4C7E8] leading-relaxed max-w-2xl mx-auto">
            Whether committing to an iconic centerpiece flacon or expanding your wardrobe through accessible discovery portions, explore the format tailored to your fragrance ritual.
          </p>
        </div>

        {/* Dual Showcase Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          {/* Card 1: Full Presentations */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="group relative rounded-[4px] overflow-hidden border border-[#31145A]/60 bg-[#1F0A38]/70 backdrop-blur-sm flex flex-col justify-between shadow-2xl transition-all duration-500 hover:border-[#6D28D9]/60"
          >
            {/* Image Header with Gradient Mask */}
            <div className="relative h-64 sm:h-72 w-full overflow-hidden">
              <Image
                src="/images/categories/full-presentations.jpg"
                alt="Full Presentation Luxury Perfume"
                fill
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F0A38] via-[#1F0A38]/50 to-transparent" />
              
              <div className="absolute top-5 left-5 z-10">
                <span className="inline-flex items-center px-3 py-1 rounded-[4px] bg-[#120522]/80 backdrop-blur-md border border-[#6D28D9]/40 text-[10px] font-sans font-medium uppercase tracking-[0.2em] text-white">
                  Original Flacon
                </span>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-7 sm:p-9 flex flex-col flex-grow justify-between gap-6">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white mb-3 tracking-tight group-hover:text-[#F5F0FB] transition-colors">
                  Full Presentations
                </h3>
                <p className="font-sans text-sm text-[#D4C7E8] leading-relaxed mb-6">
                  The complete, factory-sealed presentation directly from the heritage perfume house. Ideal for signature staples and collector mantlepieces where uncompromised design is essential.
                </p>

                {/* Key Benefits */}
                <ul className="space-y-3 pt-2 border-t border-white/10">
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>100% factory-sealed bottle with authentic batch code and bespoke box</span>
                  </li>
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>Full volumes: 50ml, 100ml, 125ml, or 200ml investment presentations</span>
                  </li>
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>Permanent addition to your personal fragrance display</span>
                  </li>
                </ul>
              </div>

              {/* Action CTA */}
              <div className="pt-4">
                <Link
                  href="/shop?type=full"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-[4px] bg-white text-[#1F0A38] hover:bg-[#6D28D9] hover:text-white font-sans text-xs font-semibold tracking-[0.14em] uppercase transition-all duration-300 shadow-md group-hover:shadow-lg"
                >
                  <span>Acquire Full Presentations</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Decants */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="group relative rounded-[4px] overflow-hidden border border-[#31145A]/60 bg-[#1F0A38]/70 backdrop-blur-sm flex flex-col justify-between shadow-2xl transition-all duration-500 hover:border-[#6D28D9]/60"
          >
            {/* Image Header with Gradient Mask */}
            <div className="relative h-64 sm:h-72 w-full overflow-hidden">
              <Image
                src="/images/categories/decants.jpg"
                alt="Decant Discovery Sprays"
                fill
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F0A38] via-[#1F0A38]/50 to-transparent" />
              
              <div className="absolute top-5 left-5 z-10">
                <span className="inline-flex items-center px-3 py-1 rounded-[4px] bg-[#120522]/80 backdrop-blur-md border border-[#6D28D9]/40 text-[10px] font-sans font-medium uppercase tracking-[0.2em] text-white">
                  Discovery & Travel
                </span>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-7 sm:p-9 flex flex-col flex-grow justify-between gap-6">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white mb-3 tracking-tight group-hover:text-[#F5F0FB] transition-colors">
                  Curated Decants
                </h3>
                <p className="font-sans text-sm text-[#D4C7E8] leading-relaxed mb-6">
                  Hand-decanted under sterile laboratory conditions into heavy glass travel atomizers. Test how rare niche formulations dry down on your skin before committing to a full flacon.
                </p>

                {/* Key Benefits */}
                <ul className="space-y-3 pt-2 border-t border-white/10">
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>100% genuine formulation transferred from authentic retail master bottles</span>
                  </li>
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>Versatile formats: 2ml, 3ml, 5ml, 10ml, 15ml, and 30ml discovery vials</span>
                  </li>
                  <li className="flex items-center gap-3 text-xs sm:text-sm text-[#E6DFEF]">
                    <span className="w-5 h-5 rounded-full bg-[#6D28D9]/25 text-[#C4B5FD] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>TSA-compliant pocket atomizers with ultra-fine mist sprayers</span>
                  </li>
                </ul>
              </div>

              {/* Action CTA */}
              <div className="pt-4">
                <Link
                  href="/shop?type=decant"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-[4px] border border-white/25 bg-white/5 hover:bg-[#6D28D9] hover:border-[#6D28D9] hover:text-white font-sans text-xs font-semibold tracking-[0.14em] uppercase text-white transition-all duration-300 shadow-md group-hover:shadow-lg backdrop-blur-sm"
                >
                  <span>Explore Decants</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
