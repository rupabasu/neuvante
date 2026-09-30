import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { getStoreProductsAction, getStoreBrandsAction } from "@/actions/store";
import { getFragranceAttributesAction } from "@/actions/fragrance-attributes";
import ShopContent from "@/components/shop/ShopContent";

// Enable ISR (Incremental Static Regeneration) on Vercel CDN Edge
export const revalidate = 60;

export default async function ShopPage() {
  const [productsResult, brandsResult, attributesResult] = await Promise.all([
    getStoreProductsAction({ limit: 100, revalidate: 30 }),
    getStoreBrandsAction(),
    getFragranceAttributesAction(),
  ]);

  const initialProducts =
    productsResult.success && productsResult.data ? productsResult.data.products : [];
  const initialBrands = brandsResult.success && brandsResult.data ? brandsResult.data : [];
  const initialScentProfiles =
    attributesResult.success && attributesResult.data
      ? attributesResult.data.scentProfiles || []
      : [];
  const initialOccasions =
    attributesResult.success && attributesResult.data
      ? attributesResult.data.occasions || []
      : [];
  const initialSeasons =
    attributesResult.success && attributesResult.data
      ? attributesResult.data.seasons || []
      : [];

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <ShopContent
        initialProducts={initialProducts}
        initialBrands={initialBrands}
        initialScentProfiles={initialScentProfiles}
        initialOccasions={initialOccasions}
        initialSeasons={initialSeasons}
      />
    </Suspense>
  );
}
