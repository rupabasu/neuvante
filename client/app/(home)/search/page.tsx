import Link from "next/link";
import ProductCard from "@/components/shop/ProductCard";
import { Search, ArrowRight } from "lucide-react";
import { getStoreProductsAction } from "@/actions/store";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q || "").trim();

  let products: any[] = [];
  let error: string | null = null;

  if (query) {
    const res = await getStoreProductsAction({
      search: query,
      limit: 100,
      revalidate: 30,
    });
    if (res.success && res.data) {
      products = res.data.products || [];
    } else {
      error = res.error || "Failed to load search results.";
    }
  }

  return (
    <div className="min-h-screen bg-background font-sans pt-6 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Search header status */}
        <div className="border-b border-border/40 pb-6 mb-10">
          <div className="flex items-center gap-3 text-muted-foreground text-xs font-semibold uppercase tracking-widest mb-2">
            <Search className="size-3.5" />
            <span>Search Results</span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl text-primary font-normal">
            {query ? (
              <>
                Showing results for <span className="italic font-medium text-gold">"{query}"</span>
              </>
            ) : (
              "Search Fragrances"
            )}
          </h1>
          {query && (
            <p className="text-xs text-muted-foreground mt-2 font-medium">
              We found {products.length} {products.length === 1 ? "match" : "matches"} matching your query.
            </p>
          )}
        </div>

        {/* Search Results Display */}
        {error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50/40 p-8 text-center text-sm font-medium text-red-650 max-w-md mx-auto">
            {error}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 lg:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="max-w-md mx-auto text-center py-20">
            <div className="h-16 w-16 rounded-full bg-secondary/50 border border-border grid place-items-center mx-auto mb-6">
              <Search className="h-6 w-6 text-primary/60" />
            </div>
            <h2 className="font-serif text-2xl font-normal text-primary mb-3">
              No fragrances found
            </h2>
            <p className="text-sm text-muted-foreground mb-8 font-medium">
              We couldn't find anything matching "{query}". Try checking for spelling errors or search for common accords like "citrus" or "woody".
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold tracking-wider uppercase transition cursor-pointer"
              >
                Browse Shop <ArrowRight className="size-3.5 ml-2" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
