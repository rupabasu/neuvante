import type { StoreProduct } from "@/actions/store";

export type Season = "summer" | "winter" | "spring" | "fall";
export type Occasion = "day" | "night";
export type Concentration = "EDT" | "EDP" | "Parfum" | "Cologne";
export type Gender = "men" | "women" | "unisex";
export type Accord = "citrus" | "woody" | "musky" | "sweet" | "fresh" | "spicy" | "aromatic" | "powdery" | "green" | "fruity";

export interface FragranceNote {
  name: string;
  emoji: string;
}

export interface ProductVariant {
  id: string;
  type: "full" | "decant";
  size: string;
  regularPrice: number;
  sellingPrice: number;
  buyingPrice?: number;
  stock: number;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  images: string[];
  concentration: Concentration;
  gender: Gender;
  seasons: Season[];
  occasions: Occasion[];
  accords: Accord[];
  topNotes: FragranceNote[];
  middleNotes: FragranceNote[];
  baseNotes: FragranceNote[];
  variants: ProductVariant[];
  featured: boolean;
  bestSeller: boolean;

  // Compatibility fields for existing client pages
  price: number;
  oldPrice?: number;
  category: string;
  rating: number;
  reviews: number;
  badge?: "new" | "best" | "sale";
  subcategory?: string;
  isNew?: boolean;
  isBestSeller?: boolean;
  scentProfile?: string[];
}

export const products: Product[] = [];

export const formatPrice = (price: number): string => `৳${price.toLocaleString("en-BD")}`;

export const getProductBySlug = (slug: string) => products.find((p) => p.slug === slug);
export const getFeaturedProducts = () => products.filter((p) => p.featured);
export const getBestSellers = () => products.filter((p) => p.bestSeller);
export const getProductsBySeason = (season: string) => products.filter((p) => p.seasons.includes(season as any));
export const getFullPresentations = () => products.filter((p) => p.variants.some((v) => v.type === "full"));
export const getDecantProducts = () => products.filter((p) => p.variants.some((v) => v.type === "decant"));

// Backward-compatible helpers for older code
export function bestSellers(): Product[] {
  return products.filter((p) => p.isBestSeller);
}

export function newArrivals(): Product[] {
  return products.filter((p) => p.isNew);
}

export const findProduct = (slug: string) =>
  products.find((p) => p.slug === slug || String(p.id) === slug);

export function mapProductToStoreProduct(p: Product): StoreProduct {
  const fullVariant = p.variants.find((v) => v.type === "full");
  const lowestPrice = Math.min(...p.variants.map((v) => v.sellingPrice));
  const defaultRegularPrice = fullVariant ? fullVariant.regularPrice : Math.min(...p.variants.map((v) => v.regularPrice));
  const defaultSellingPrice = fullVariant ? fullVariant.sellingPrice : lowestPrice;

  return {
    id: String(p.id),
    name: p.name,
    slug: p.slug,
    discountRate: 0,
    regularPrice: defaultRegularPrice,
    sellingPrice: defaultSellingPrice,
    stock: 10,
    images: p.images && p.images.length > 0 ? p.images : [p.image],
    badge: p.isBestSeller ? "BEST_SELLING" : p.isNew ? "NEW_ARRIVAL" : "NONE",
    category: p.category
      ? {
          id: p.category.toLowerCase().replace(/\s+/g, "-"),
          name: p.category,
          slug: p.category.toLowerCase().replace(/\s+/g, "-"),
        }
      : null,
    subcategory: null,
    rating: p.rating,
    reviewCount: p.reviews,
    brand: p.brand
      ? {
          id: p.brand.toLowerCase().replace(/\s+/g, "-"),
          name: p.brand,
          slug: p.brand.toLowerCase().replace(/\s+/g, "-"),
          logoUrl: null,
        }
      : null,
    variants: p.variants.map((v) => ({
      id: v.id,
      ml: parseInt(v.size) || 100,
      type: v.type.toUpperCase() as "FULL" | "DECANT",
      regularPrice: v.regularPrice,
      sellingPrice: v.sellingPrice,
      stock: v.stock,
    })),
  };
}
