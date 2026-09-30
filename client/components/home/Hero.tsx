import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative h-[90vh] min-h-[640px] overflow-hidden">
      <Image
        src="/products/hero-perfume.jpg"
        alt="Neuvante luxury perfume collection"
        fill
        className="absolute inset-0 w-full h-full object-cover"
        priority
      />
      <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/60 to-primary/20" />
      <div className="relative z-10 h-full flex items-center">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 w-full">
          <div className="max-w-xl animate-fade-in">
            <p className="font-sans text-[11px] tracking-[0.35em] uppercase text-primary-foreground/70 mb-5">
              Bangladesh's Premium Fragrance Destination
            </p>
            <h1 className="font-sans text-5xl md:text-6xl lg:text-7xl font-bold text-primary-foreground leading-[1.1] mb-7">
              Fragrance,<br />Refined
            </h1>
            <p className="font-sans text-base md:text-lg text-primary-foreground/85 mb-10 leading-relaxed max-w-md">
              Discover authentic perfumes in full presentations and carefully prepared decants. Only the real thing.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2.5 bg-primary-foreground text-primary px-9 py-4 font-sans text-[13px] font-semibold tracking-[0.15em] uppercase hover:bg-primary-foreground/90 transition-all duration-300 shadow-md"
              >
                Shop Now <ArrowRight size={15} />
              </Link>
              <Link
                href="/shop?type=decant"
                className="inline-flex items-center justify-center gap-2.5 border border-primary-foreground/30 text-primary-foreground px-9 py-4 font-sans text-[13px] tracking-[0.15em] uppercase hover:bg-primary-foreground/10 transition-all duration-300"
              >
                Explore Decants
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
