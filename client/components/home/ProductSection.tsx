import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/shop/ProductCard";
import type { StoreProduct } from "@/actions/store";

interface ProductSectionProps {
  title: string;
  overline: string;
  products: StoreProduct[];
  variant?: "white" | "gray";
}

export default function ProductSection({ title, overline, products, variant = "white" }: ProductSectionProps) {
  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className={`${variant === "gray" ? "bg-[#F7F5FA]" : "bg-white"} py-20 md:py-28`}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 md:mb-16 gap-4">
        <div>
          <p className="font-sans text-[11px] tracking-[0.3em] uppercase text-muted-foreground mb-3 font-semibold">
            {overline}
          </p>
          <h2 className="font-serif text-3xl md:text-5xl font-normal text-primary tracking-tight">
            {title}
          </h2>
        </div>
        <Link
          href="/shop"
          className="hidden sm:inline-flex items-center gap-2 font-sans text-xs font-semibold text-primary tracking-[0.15em] uppercase hover:text-gold transition-colors"
        >
          View All Fragrances <ArrowRight className="h-4 w-4 text-gold" />
        </Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-14 lg:gap-x-8">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      <div className="mt-8 text-center sm:hidden">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 font-sans text-xs font-semibold text-primary tracking-[0.15em] uppercase hover:text-gold transition-colors"
        >
          View All Fragrances <ArrowRight className="h-4 w-4 text-gold" />
        </Link>
      </div>
    </div>
    </section>
  );
}
