import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
 
export default function TrendingBento() {
  return (
    <section className="py-24 bg-[#FAF7FD]/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <span className="font-display text-xs uppercase tracking-[0.2em] text-[#6D28D9] font-bold">
            Weekly Favorites
          </span>
          <h2 className="mt-2 font-serif text-4xl text-[#1F0A38]">
            Trending Now
          </h2>
        </div>
 
        <div className="grid grid-cols-1 md:grid-cols-12 md:grid-rows-2 gap-6 h-auto md:h-[600px]">
          {/* Main Large Card (Best Seller 1) */}
          <div className="md:col-span-7 md:row-span-2 group relative overflow-hidden rounded-[4px] border border-border shadow-soft min-h-[400px] md:min-h-full">
            <Image
              src="/products/promo.jpg"
              alt="The Imperial Fragrance Collection"
              fill
              className="object-cover transition-transform duration-[1000ms] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1F0A38]/90 via-[#1F0A38]/40 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-white z-10">
              <span className="inline-block px-3 py-1 bg-[#120522]/80 backdrop-blur-md border border-[#6D28D9]/40 text-[10px] uppercase font-semibold tracking-widest rounded-[4px] mb-4">
                #1 Best Seller
              </span>
              <h3 className="font-serif text-3xl mb-2">The Imperial Collection</h3>
              <p className="font-sans text-sm opacity-90 mb-6 max-w-md">
                Our most-loved signatures of the season, blending rare niche essences with timeless elegance.
              </p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 border-b-2 border-white pb-1 font-display text-xs uppercase tracking-widest font-semibold hover:text-[#C4B5FD] hover:border-[#C4B5FD] transition-colors"
              >
                Shop Collection <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
 
          {/* Top Right Card (Best Seller 2) */}
          <div className="md:col-span-5 md:row-span-1 group relative overflow-hidden rounded-[4px] border border-border shadow-soft min-h-[250px] md:min-h-full">
            <Image
              src="/images/categories/full-presentations.jpg"
              alt="Extrait De Parfum"
              fill
              className="object-cover transition-transform duration-[1000ms] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-[#1F0A38]/30 group-hover:bg-[#1F0A38]/60 transition-colors duration-300" />
            <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#120522]/40 backdrop-blur-xs">
              <h3 className="font-serif text-2xl text-white mb-3">Extrait De Parfum</h3>
              <Link
                href="/shop?type=full"
                className="bg-white text-[#1F0A38] px-6 py-2.5 rounded-[4px] font-display text-xs uppercase tracking-widest font-semibold hover:bg-[#1F0A38] hover:text-white transition-all duration-300 shadow-md"
              >
                Explore Flacons
              </Link>
            </div>
          </div>
 
          {/* Bottom Right Card (Best Seller 3) */}
          <div className="md:col-span-5 md:row-span-1 group relative overflow-hidden rounded-[4px] border border-border shadow-soft min-h-[250px] md:min-h-full">
            <Image
              src="/images/categories/decants.jpg"
              alt="Artisan Decants"
              fill
              className="object-cover transition-transform duration-[1000ms] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-[#1F0A38]/30 group-hover:bg-[#1F0A38]/60 transition-colors duration-300" />
            <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#120522]/40 backdrop-blur-xs">
              <h3 className="font-serif text-2xl text-white mb-3">Artisan Decants</h3>
              <Link
                href="/shop?type=decant"
                className="bg-white text-[#1F0A38] px-6 py-2.5 rounded-[4px] font-display text-xs uppercase tracking-widest font-semibold hover:bg-[#1F0A38] hover:text-white transition-all duration-300 shadow-md"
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
