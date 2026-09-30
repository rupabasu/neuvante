"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Brand } from "@/actions/brands";

interface OurBrandsProps {
  brands: Brand[];
}

export default function OurBrands({ brands }: OurBrandsProps) {
  if (!brands || brands.length === 0) {
    return null;
  }

  const isMarquee = brands.length >= 6;
  // Duplicate for seamless infinite loop when using marquee
  const displayBrands = isMarquee ? [...brands, ...brands] : brands;

  return (
    <section className="py-20 md:py-28 bg-[#F7F5FA] border-b border-border/30 overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
              Our Curated Brands
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.15em] uppercase text-primary hover:text-gold transition-colors self-start sm:self-auto"
          >
            Explore All Fragrances
            <ArrowRight className="h-4 w-4 text-gold" />
          </Link>
        </div>
      </div>

      {isMarquee ? (
        <div className="relative w-full">
          {/* Edge fade gradients */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 md:w-32 bg-gradient-to-r from-[#F7F5FA] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 md:w-32 bg-gradient-to-l from-[#F7F5FA] to-transparent z-10" />

          {/* Marquee track */}
          <div className="flex items-center gap-5 w-max animate-marquee hover:[animation-play-state:paused] py-2 px-4">
            {displayBrands.map((brand, idx) => (
              <BrandTile key={`${brand.id}-${idx}`} brand={brand} />
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6">
            {brands.map((brand) => (
              <BrandTile key={brand.id} brand={brand} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function BrandTile({ brand }: { brand: Brand }) {
  return (
    <Link
      href="/shop"
      className="group relative h-24 w-44 md:h-28 md:w-52 shrink-0 flex flex-col items-center justify-center p-4 rounded-[4px] border border-border/40 bg-card hover:border-gold/40 hover:bg-gold-light/20 hover:shadow-soft transition-all duration-300 text-center"
      title={brand.name}
    >
      {brand.logoUrl ? (
        <div className="relative w-full h-12 flex items-center justify-center">
          <img
            src={brand.logoUrl}
            alt={brand.name}
            className="max-h-10 max-w-[140px] object-contain opacity-75 group-hover:opacity-100 transition-all duration-300 filter grayscale group-hover:grayscale-0"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center">
          <span className="font-serif text-sm md:text-base font-semibold text-primary/80 group-hover:text-primary tracking-wider uppercase transition-colors line-clamp-1 px-1">
            {brand.name}
          </span>
          {brand._count?.products ? (
            <span className="font-sans text-[10px] text-muted-foreground/70 tracking-wider uppercase mt-1 group-hover:text-gold transition-colors">
              {brand._count.products} {brand._count.products === 1 ? "Creation" : "Creations"}
            </span>
          ) : (
            <span className="font-sans text-[9px] text-muted-foreground/50 tracking-[0.2em] uppercase mt-0.5">
              Parfums
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
