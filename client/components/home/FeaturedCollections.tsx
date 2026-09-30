import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
 
interface CategoryItem {
  name: string;
  slug: string;
  imageUrl?: string | null;
  _count?: {
    products: number;
    subClassProducts: number;
  } | null;
}
 
interface FeaturedCollectionsProps {
  categories: CategoryItem[];
}
 
export default function FeaturedCollections({ categories }: FeaturedCollectionsProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 pb-20 lg:pb-32 bg-background">
      <div className="flex items-end justify-between mb-12">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#6D28D9] font-bold font-display">
            Shop by mood
          </p>
          <h2 className="mt-2 font-serif text-4xl text-[#1F0A38]">
            Explore Collections
          </h2>
        </div>
        <Link
          href="/shop"
          className="font-display text-xs uppercase tracking-widest text-[#1F0A38] underline underline-offset-8 decoration-border hover:decoration-[#1F0A38] transition-all font-semibold"
        >
          View All Categories
        </Link>
      </div>
 
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        {categories.slice(0, 4).map((c, idx) => {
          const imagePath = c.imageUrl || "/images/categories/full-presentations.jpg";
          const productCount =
            (c._count?.products || 0) + (c._count?.subClassProducts || 0);
          return (
            <Link
              key={c.slug}
              href={`/shop?categorySlug=${c.slug}`}
              className={cn(
                "group relative aspect-[3/4] overflow-hidden rounded-[4px] border border-border shadow-soft transition-transform duration-500 hover:-translate-y-1.5",
                idx % 2 === 1 && "lg:mt-8"
              )}
            >
              <Image
                src={imagePath}
                alt={c.name}
                fill
                loading="lazy"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F0A38]/85 via-[#1F0A38]/30 to-transparent transition-colors duration-300 group-hover:from-[#1F0A38]/95" />
              <div className="absolute bottom-6 left-6 text-white z-10">
                <span className="block text-[10px] font-display uppercase tracking-widest text-[#D4C7E8] mb-1 font-semibold">
                  Collection
                </span>
                <h4 className="font-serif text-xl sm:text-2xl font-semibold leading-tight">{c.name}</h4>
                <p className="text-xs opacity-75 mt-1 font-display">
                  {productCount} {productCount === 1 ? "creation" : "creations"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

