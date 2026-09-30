import Link from "next/link";
import Image from "next/image";
import { getStoreCategoriesAction } from "@/actions/store";
import { ArrowRight } from "lucide-react";

export const revalidate = 60;

export default async function CategoriesPage() {
  const result = await getStoreCategoriesAction();
  const categoriesList = result.success ? result.data : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-xl mx-auto animate-fade-in">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-display">
          By collection
        </p>
        <h1 className="mt-2 font-serif text-5xl text-neutral-900">All categories</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Find your next favourite piece.
        </p>
      </div>

      <div className="mt-16 space-y-16">
        {categoriesList.map((c) => {
          return (
            <div key={c.slug} className="space-y-6 animate-fade-in">
              {/* Parent Category Title */}
              <div className="flex items-center justify-between border-b border-secondary pb-4">
                <Link
                  href={`/shop?categorySlug=${c.slug}`}
                  className="hover:opacity-85 transition"
                >
                  <h2 className="font-serif text-3xl text-neutral-900">{c.name}</h2>
                </Link>
                <Link
                  href={`/shop?categorySlug=${c.slug}`}
                  className="inline-flex items-center gap-1 text-sm font-display text-muted-foreground hover:text-neutral-900 transition-all group"
                >
                  Shop all {c.name}{" "}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              {/* Subcategories Grid using the exact Card UI but more compact */}
              {c.subcategories && c.subcategories.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {c.subcategories.map((sub) => {
                    const subImagePath =
                      sub.imageUrl || "/products/bracelet-2.jpg";
                    return (
                      <div
                        key={sub.slug}
                        className="group relative overflow-hidden rounded-[1.5rem] shadow-soft aspect-[3/4] block bg-neutral-100 animate-fade-in"
                      >
                        {/* Subcategory Image */}
                        <Link
                          href={`/shop?subcategorySlug=${sub.slug}`}
                          className="absolute inset-0 z-0"
                        >
                          <Image
                            src={subImagePath}
                            alt={sub.name}
                            fill
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/30 to-transparent" />
                        </Link>

                        {/* Content overlaid */}
                        <div className="absolute bottom-0 inset-x-0 p-4 text-white z-10 pointer-events-none">
                          <Link
                            href={`/shop?subcategorySlug=${sub.slug}`}
                            className="pointer-events-auto block"
                          >
                            <h3 className="mt-2 font-serif text-lg md:text-xl text-white hover:text-neutral-300 transition-colors inline-block leading-tight">
                              {sub.name}
                            </h3>
                          </Link>

                          <div className="mt-3 pointer-events-auto">
                            <Link
                              href={`/shop?subcategorySlug=${sub.slug}`}
                              className="inline-flex items-center gap-1 text-xs font-display text-neutral-300 hover:text-white transition-all group-hover:gap-2"
                            >
                              Shop collection <ArrowRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No subcategories available.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
