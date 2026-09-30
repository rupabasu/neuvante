"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

const seasons = [
  {
    label: "Summer",
    tagline: "Aquatic & Citrus",
    href: "/shop?season=summer",
    image: "/images/categories/summer.jpg",
    desc: "Invigorating bergamot, neroli, and crisp marine breezes crafted for warmth.",
  },
  {
    label: "Spring",
    tagline: "Floral & Verdant",
    href: "/shop?season=spring",
    image: "/images/categories/spring.jpg",
    desc: "Dewy jasmine, green botanicals, and delicate blossoms celebrating renewal.",
  },
  {
    label: "Autumn",
    tagline: "Golden Woods & Amber",
    href: "/shop?season=autumn",
    image: "/images/categories/autumn.jpg",
    desc: "Warm amber resins, earthy spices, and foliage notes for crisp golden afternoons.",
  },
  {
    label: "Fall",
    tagline: "Spiced & Cozy",
    href: "/shop?season=fall",
    image: "/images/categories/fall.jpg",
    desc: "Cinnamon bark, toasted cedar, and rich golden warmth for crisp seasonal days.",
  },
  {
    label: "Winter",
    tagline: "Amber & Smoky Oud",
    href: "/shop?season=winter",
    image: "/images/categories/winter.jpg",
    desc: "Smoky oud, roasted tonka, and intoxicating amber accords for cold nights.",
  },
  {
    label: "Late Autumn",
    tagline: "Moody Woods & Balsam",
    href: "/shop?season=late-autumn",
    image: "/images/categories/late-autumn.jpg",
    desc: "Deep frosted pine, smoky incense, and mystical balsam accords for chilly twilight.",
  },
];

export default function ShopByCategory() {
  return (
    <section className="py-20 md:py-28 bg-white border-y border-border/40 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 md:mb-16 gap-6">
          <div className="max-w-2xl">
            <p className="font-sans text-[11px] tracking-[0.3em] uppercase text-[#7C3AED] mb-3 font-semibold">
              Curated Seasonal Fragrances
            </p>
            <h2 className="font-serif text-3xl md:text-5xl font-normal text-primary tracking-tight">
              Shop by Season
            </h2>
            <p className="font-sans text-sm md:text-base text-muted-foreground mt-3">
              Explore rare compositions crafted for every season and olfactive mood.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.15em] uppercase text-primary hover:text-[#7C3AED] transition-colors"
          >
            Explore All Fragrances
            <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {seasons.map((cat, index) => (
            <motion.div
              key={cat.href}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: index * 0.08, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              <Link
                href={cat.href}
                className="group relative block h-[380px] md:h-[440px] rounded-[4px] overflow-hidden bg-[#160B2E] shadow-sm transition-all duration-500 hover:shadow-xl hover:-translate-y-1"
              >
                {/* Full-bleed background image with subtle zoom */}
                <Image
                  src={cat.image}
                  alt={cat.label}
                  fill
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />

                {/* Dark violet gradient overlay for typography contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#160B2E]/95 via-[#160B2E]/40 to-black/20 transition-opacity duration-500 group-hover:from-[#160B2E] group-hover:via-[#160B2E]/50" />

                {/* Top bar with category tagline and arrow affordance */}
                <div className="absolute top-6 inset-x-6 flex items-center justify-between z-10">
                  <span className="font-sans text-[10px] uppercase tracking-[0.2em] font-medium text-white/90 px-3 py-1 rounded-[4px] bg-[#25144A]/70 backdrop-blur-md border border-white/15">
                    {cat.tagline}
                  </span>
                  <div
                    aria-hidden="true"
                    className="w-10 h-10 rounded-[4px] border border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-center text-white transition-all duration-300 group-hover:bg-[#7C3AED] group-hover:text-white group-hover:border-[#7C3AED] group-hover:scale-105"
                  >
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>

                {/* Bottom text block */}
                <div className="absolute bottom-6 inset-x-6 z-10">
                  <h3 className="font-serif text-2xl md:text-3xl font-normal text-white mb-2 tracking-tight group-hover:text-[#EDE9FE] transition-colors">
                    {cat.label}
                  </h3>
                  <p className="font-sans text-xs md:text-sm text-white/80 leading-relaxed line-clamp-2">
                    {cat.desc}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
