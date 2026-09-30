import Link from "next/link";
import {
  getStoreProductAction,
  getStoreProductsAction,
  type StoreProduct,
} from "@/actions/store";
import { findProduct } from "@/data/products";
import ProductDetailInteractive from "@/components/shop/ProductDetailInteractive";

// Enable ISR on Vercel CDN Edge
export const revalidate = 60;

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const staticProd = findProduct(slug);

  // Fetch matching product from NestJS DB to sync reviews and basic info
  const result = await getStoreProductAction(slug);

  let resolvedProduct: any = null;
  let dbProductId: string | null = null;
  let dbReviews: any[] = [];

  if (result.success && result.data) {
    const dbProd = result.data;
    dbProductId = dbProd.id;
    dbReviews = dbProd.reviews || [];

    if (staticProd) {
      resolvedProduct = {
        ...staticProd,
        id: dbProd.id,
        name: dbProd.name,
        slug: dbProd.slug,
        brand: dbProd.brand?.name || staticProd.brand || "NEUVANTE",
        description: dbProd.description || staticProd.description,
        shortDescription: dbProd.shortDescription || "",
        price: Number(dbProd.sellingPrice),
        regularPrice: Number(
          dbProd.regularPrice || (staticProd as any)?.regularPrice || 0,
        ),
        sellingPrice: Number(
          dbProd.sellingPrice || (staticProd as any)?.sellingPrice || 0,
        ),
        rating: dbProd.rating ?? staticProd.rating,
        reviews: dbProd.reviewCount ?? staticProd.reviews,
        seasons:
          dbProd.seasons?.length > 0 ? dbProd.seasons : staticProd.seasons,
        occasions:
          dbProd.occasions?.length > 0
            ? dbProd.occasions
            : staticProd.occasions,
        concentration: dbProd.concentration || staticProd.concentration,
        gender: dbProd.gender || staticProd.gender,
        subcategory:
          dbProd.subcategory?.name || staticProd.subcategory || "",
        variants:
          dbProd.variants?.length > 0
            ? dbProd.variants.map((v: any) => {
                const isDecant = String(v.type).toLowerCase() === "decant";
                const isFull = String(v.type).toLowerCase() === "full";
                const remMl = Number(dbProd.remainingMl || 0);
                const prodStock = Number(dbProd.stock || 0);
                const variantMl = Number(v.ml) || (parseInt(v.size) || 100);

                let calculatedStock = 0;
                if (isDecant) {
                  if (variantMl > 0 && remMl > 0) {
                    calculatedStock = Math.floor(remMl / variantMl);
                  } else if (v.stock !== undefined && v.stock !== null && Number(v.stock) > 0) {
                    calculatedStock = Number(v.stock);
                  }
                } else if (isFull) {
                  const liquidFullBottles = variantMl > 0 && remMl > 0 ? Math.floor(remMl / variantMl) : 0;
                  if (v.stock !== undefined && v.stock !== null && Number(v.stock) > 0) {
                    calculatedStock = Number(v.stock);
                  } else if (prodStock > 0) {
                    calculatedStock = prodStock;
                  } else {
                    calculatedStock = liquidFullBottles;
                  }
                } else {
                  calculatedStock = Number(v.stock || 0);
                }

                return {
                  id: v.id,
                  type: String(v.type).toLowerCase(),
                  size: v.ml ? `${v.ml}ml` : v.size,
                  regularPrice: Number(v.regularPrice || v.price || 0),
                  sellingPrice: Number(v.sellingPrice || v.price || 0),
                  stock: calculatedStock,
                };
              })
            : staticProd.variants,
      };
    } else {
      // Fallback if it is a database-only product
      resolvedProduct = {
        id: dbProd.id,
        brand: dbProd.brand?.name || "NEUVANTE",
        name: dbProd.name,
        slug: dbProd.slug,
        description: dbProd.description || "",
        shortDescription: dbProd.shortDescription || "",
        image: dbProd.images?.[0] || "/placeholder.svg",
        images: dbProd.images || ["/placeholder.svg"],
        concentration: dbProd.concentration || "EDP",
        subcategory: dbProd.subcategory?.name || "",
        gender: dbProd.gender || "unisex",
        seasons:
          dbProd.seasons?.length > 0
            ? dbProd.seasons
            : ["spring", "summer", "fall"],
        occasions:
          dbProd.occasions?.length > 0
            ? dbProd.occasions
            : ["day", "night"],
        accords: dbProd.scentProfile?.length > 0 ? dbProd.scentProfile : [],
        topNotes: [],
        middleNotes: [],
        baseNotes: [],
        variants:
          dbProd.variants?.length > 0
            ? dbProd.variants.map((v: any) => {
                const isDecant = String(v.type).toLowerCase() === "decant";
                const isFull = String(v.type).toLowerCase() === "full";
                const remMl = Number(dbProd.remainingMl || 0);
                const prodStock = Number(dbProd.stock || 0);
                const variantMl = Number(v.ml) || (parseInt(v.size) || 100);

                let calculatedStock = 0;
                if (isDecant) {
                  if (variantMl > 0 && remMl > 0) {
                    calculatedStock = Math.floor(remMl / variantMl);
                  } else if (v.stock !== undefined && v.stock !== null && Number(v.stock) > 0) {
                    calculatedStock = Number(v.stock);
                  }
                } else if (isFull) {
                  const liquidFullBottles = variantMl > 0 && remMl > 0 ? Math.floor(remMl / variantMl) : 0;
                  if (v.stock !== undefined && v.stock !== null && Number(v.stock) > 0) {
                    calculatedStock = Number(v.stock);
                  } else if (prodStock > 0) {
                    calculatedStock = prodStock;
                  } else {
                    calculatedStock = liquidFullBottles;
                  }
                } else {
                  calculatedStock = Number(v.stock || 0);
                }

                return {
                  id: v.id,
                  type: String(v.type).toLowerCase(),
                  size: v.ml ? `${v.ml}ml` : v.size,
                  regularPrice: Number(v.regularPrice || v.price || 0),
                  sellingPrice: Number(v.sellingPrice || v.price || 0),
                  stock: calculatedStock,
                };
              })
            : [],
        featured: dbProd.isFeatured || false,
        bestSeller: dbProd.badge === "BEST_SELLING",
        price: Number(dbProd.sellingPrice),
        regularPrice: Number(dbProd.regularPrice || 0),
        sellingPrice: Number(dbProd.sellingPrice || 0),
        category: dbProd.category?.name || "NEUVANTE",
        rating: dbProd.rating || 0,
        reviews: dbProd.reviewCount || 0,
      };
    }
  } else if (staticProd) {
    resolvedProduct = staticProd;
  }

  if (!resolvedProduct) {
    return (
      <div className="mx-auto max-w-2xl py-24 text-center">
        <h1 className="font-serif text-3xl text-primary">Product not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The requested perfume could not be located in our collection.
        </p>
        <Link
          href="/shop"
          className="mt-4 inline-block text-gold underline font-semibold"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const bSlug =
    typeof resolvedProduct.brand === "object"
      ? resolvedProduct.brand?.slug
      : resolvedProduct.brand
        ? String(resolvedProduct.brand).toLowerCase().replace(/\s+/g, "-")
        : undefined;

  const catId = resolvedProduct.category?.id || undefined;

  let similar: StoreProduct[] = [];
  const similarResult = await getStoreProductsAction({
    brandSlug: bSlug,
    categoryId: catId,
    limit: 5,
    revalidate: 30,
  });
  if (similarResult.success && similarResult.data) {
    similar = similarResult.data.products
      .filter((sp) => sp.slug !== slug)
      .slice(0, 4);
  }

  return (
    <ProductDetailInteractive
      product={resolvedProduct}
      dbProductId={dbProductId}
      initialReviews={dbReviews}
      similar={similar}
    />
  );
}
