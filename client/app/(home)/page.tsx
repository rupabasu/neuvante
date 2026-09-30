import { getStoreProductsAction, getStoreBrandsAction } from "@/actions/store";
import type { Metadata } from "next";

// Modularized Components
import FAQPreview from "@/components/home/FAQPreview";
import FullVsDecant from "@/components/home/FullVsDecant";
import Hero from "@/components/home/Hero";
import OurBrands from "@/components/home/OurBrands";
import ProductSection from "@/components/home/ProductSection";
import ShopByCategory from "@/components/home/ShopByCategory";
import TrustStrip from "@/components/home/TrustStrip";

export const metadata: Metadata = {
  title: "Neuvante — Premium Fragrances",
  description:
    "Discover authentic perfumes in full presentations and carefully prepared decants. Only the real thing.",
  openGraph: {
    title: "Neuvante — Premium Fragrances",
    description:
      "Discover authentic perfumes in full presentations and carefully prepared decants. Only the real thing.",
  },
};

// Enable ISR (Incremental Static Regeneration) with 60 seconds revalidation for zero landing load time
export const revalidate = 60;

export default async function HomePage() {
  const [featuredResult, newArrivalsResult, bestSellersResult, brandsResult] =
    await Promise.all([
      getStoreProductsAction({ isFeatured: true, limit: 4, revalidate: 60 }),
      getStoreProductsAction({ badge: "NEW_ARRIVAL", limit: 4, revalidate: 30 }),
      getStoreProductsAction({ badge: "BEST_SELLING", limit: 4, revalidate: 60 }),
      getStoreBrandsAction(),
    ]);

  // If no featured products exist yet, fallback to new arrivals
  let featuredList =
    featuredResult.success && featuredResult.data && featuredResult.data.products.length > 0
      ? featuredResult.data.products
      : [];

  const newArrivalsList =
    newArrivalsResult.success && newArrivalsResult.data
      ? newArrivalsResult.data.products
      : [];

  if (featuredList.length === 0 && newArrivalsList.length > 0) {
    featuredList = newArrivalsList;
  }

  const bestSellersList =
    bestSellersResult.success && bestSellersResult.data
      ? bestSellersResult.data.products
      : [];

  const brandsList =
    brandsResult.success && brandsResult.data
      ? brandsResult.data
      : [];

  return (
    <div>
      <Hero />
      <TrustStrip />
      <ShopByCategory />
      <ProductSection
        title="Featured Fragrances"
        overline="Our Collection"
        products={featuredList}
        variant="gray"
      />
      {newArrivalsList.length > 0 && (
        <ProductSection
          title="New Arrivals"
          overline="Latest Releases"
          products={newArrivalsList}
          variant="white"
        />
      )}
      <OurBrands brands={brandsList} />
      <FullVsDecant />
      <ProductSection
        title="Best Sellers"
        overline="Most Coveted"
        products={bestSellersList}
        variant="gray"
      />
      <FAQPreview />
    </div>
  );
}
