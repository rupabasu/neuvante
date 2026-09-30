"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import ProductCard from "@/components/shop/ProductCard";
import { findProduct } from "@/data/products";
import {
  SlidersHorizontal,
  X,
  Search,
  Check,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Robust season matching across variations (case, whitespace, hyphens, array vs string)
export const isSeasonMatch = (productSeasons: any, targetSeason: string) => {
  if (!productSeasons || !targetSeason) return false;
  const clean = (str: string) => String(str).toLowerCase().replace(/[\s\-_]+/g, "");
  const target = clean(targetSeason);
  const seasonList: string[] = Array.isArray(productSeasons)
    ? productSeasons
    : typeof productSeasons === "string"
    ? productSeasons.split(",")
    : [];

  return seasonList.some((s) => {
    if (!s) return false;
    const sClean = clean(s);
    if (!sClean) return false;
    if (sClean === target) return true;
    if (sClean === "allseasons" || sClean === "allseason" || sClean === "all") return true;
    return false;
  });
};

// Mapped backend categories to titles for display compatibility
const categoryTitles: Record<string, { title: string; description: string }> = {
  "full-presentations": {
    title: "Full Presentations",
    description: "Complete bottles from the world's finest perfume houses",
  },
  "decants": {
    title: "Decants",
    description: "Try luxury fragrances in travel-friendly sizes",
  },
  "summer": {
    title: "Summer Fragrances",
    description: "Light, fresh, and invigorating aquatic-citrus scents crafted for warmth",
  },
  "spring": {
    title: "Spring Fragrances",
    description: "Floral, verdant, and vibrant scents celebrating renewal",
  },
  "autumn": {
    title: "Autumn Fragrances",
    description: "Earthy, amber, and spiced profiles for crisp golden foliage days",
  },
  "fall": {
    title: "Fall Fragrances",
    description: "Cinnamon bark, toasted cedar, and rich golden warmth for crisp days",
  },
  "winter": {
    title: "Winter Fragrances",
    description: "Rich, warm woods, amber, and smoky oud for cold evenings",
  },
  "late-autumn": {
    title: "Late Autumn Fragrances",
    description: "Deep frosted pine, smoky incense, and mystical balsam accords",
  },
  "late autumn": {
    title: "Late Autumn Fragrances",
    description: "Deep frosted pine, smoky incense, and mystical balsam accords",
  },
};

interface ShopContentProps {
  initialProducts: any[];
  initialBrands: any[];
  initialScentProfiles: any[];
  initialOccasions: any[];
  initialSeasons?: any[];
}

export default function ShopContent({
  initialProducts,
  initialBrands,
  initialScentProfiles,
  initialOccasions,
  initialSeasons = [],
}: ShopContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Route parameters for filters
  const typeParam = searchParams.get("type");
  const seasonParam = searchParams.get("season");
  const subcategorySlug = searchParams.get("subcategorySlug");
  const categorySlug = searchParams.get("categorySlug");

  // Local filter states
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("default");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [selectedScentProfiles, setSelectedScentProfiles] = useState<string[]>([]);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([]);
  const [brandSearchQuery, setBrandSearchQuery] = useState<string>("");
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);

  // Accordion toggle states
  const [openSections, setOpenSections] = useState<{
    gender: boolean;
    brands: boolean;
    seasons: boolean;
    accords: boolean;
    occasions: boolean;
  }>({
    gender: true,
    brands: true,
    seasons: true,
    accords: true,
    occasions: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Server-fetched data, seeded from props (no client-side fetch-on-mount)
  const [dbProducts] = useState<any[]>(initialProducts);
  const [brands] = useState<any[]>(initialBrands);
  const [dbScentProfiles] = useState<any[]>(initialScentProfiles);
  const [dbOccasions] = useState<any[]>(initialOccasions);
  const [dbSeasons] = useState<any[]>(
    initialSeasons.length > 0
      ? initialSeasons
      : [
          { id: "summer", name: "Summer" },
          { id: "spring", name: "Spring" },
          { id: "autumn", name: "Autumn" },
          { id: "fall", name: "Fall" },
          { id: "winter", name: "Winter" },
          { id: "late-autumn", name: "Late Autumn" },
        ]
  );

  // Determine current active collection category
  const activeCategoryKey = useMemo(() => {
    if (typeParam === "full") return "full-presentations";
    if (typeParam === "decant") return "decants";
    if (seasonParam) return seasonParam.toLowerCase();
    if (subcategorySlug) return subcategorySlug;
    if (categorySlug) return categorySlug;
    return "";
  }, [typeParam, seasonParam, subcategorySlug, categorySlug]);

  const info = useMemo(() => {
    if (!activeCategoryKey) {
      return {
        title: "All Fragrances",
        description: "Browse our complete collection of authentic perfumes",
      };
    }
    const key = activeCategoryKey.toLowerCase();
    if (categoryTitles[key]) return categoryTitles[key];

    const readable = key
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      title: `${readable} Fragrances`,
      description: `Explore our collection of authentic ${readable.toLowerCase()} perfumes`,
    };
  }, [activeCategoryKey]);

  // Reset local filters when main category parameters change
  useEffect(() => {
    setGenderFilter("all");
    setSelectedBrands([]);
    setSelectedSeasons([]);
    setSelectedScentProfiles([]);
    setSelectedOccasions([]);
    setBrandSearchQuery("");
  }, [activeCategoryKey]);

  // Enrich database products with static metadata details (notes, accords, seasons, variants)
  const enrichedProducts = useMemo(() => {
    return dbProducts.map((dbProd) => {
      const staticProd = findProduct(dbProd.slug) || findProduct(dbProd.id);
      if (staticProd) {
        return {
          ...staticProd,
          id: dbProd.id,
          name: dbProd.name,
          slug: dbProd.slug,
          description: dbProd.description || staticProd.description,
          price: Number(dbProd.sellingPrice),
          rating: dbProd.rating ?? staticProd.rating,
          reviews: dbProd.reviewCount ?? staticProd.reviews,
          isBestSeller: dbProd.badge === "BEST_SELLING",
          isNew: dbProd.badge === "NEW_ARRIVAL",
          brand: dbProd.brand?.name || dbProd.category?.name || staticProd.brand || "",
          brandId: dbProd.brand?.id || null,
          gender: dbProd.gender || staticProd.gender || "unisex",
          seasons: dbProd.seasons?.length > 0 ? dbProd.seasons : (staticProd.seasons || []),
          occasions: dbProd.occasions?.length > 0 ? dbProd.occasions : (staticProd.occasions || []),
          scentProfile: dbProd.scentProfile?.length > 0 ? dbProd.scentProfile : (staticProd.scentProfile || []),
          variants: dbProd.variants?.length > 0 ? dbProd.variants.map((v: any) => ({
            id: v.id,
            type: String(v.type).toLowerCase(),
            size: `${v.ml}ml`,
            price: Number(v.price),
            stock: v.stock
          })) : (staticProd.variants || []),
          stock: dbProd.stock,
        };
      }
      // Fallback
      return {
        id: dbProd.id,
        brand: dbProd.brand?.name || dbProd.category?.name || "",
        brandId: dbProd.brand?.id || null,
        name: dbProd.name,
        slug: dbProd.slug,
        description: dbProd.description || "",
        image: dbProd.images?.[0] || "/placeholder.svg",
        images: dbProd.images || ["/placeholder.svg"],
        concentration: dbProd.concentration || "EDP",
        gender: dbProd.gender || "unisex",
        seasons: dbProd.seasons || [],
        occasions: dbProd.occasions || [],
        scentProfile: dbProd.scentProfile || [],
        accords: [] as any[],
        topNotes: [],
        middleNotes: [],
        baseNotes: [],
        variants: dbProd.variants?.length > 0 ? dbProd.variants.map((v: any) => ({
          id: v.id,
          type: String(v.type).toLowerCase(),
          size: `${v.ml}ml`,
          price: Number(v.price),
          stock: v.stock
        })) : [
          { id: dbProd.id + "-full", type: "full", size: "100ml", price: Number(dbProd.sellingPrice), stock: dbProd.stock }
        ],
        featured: dbProd.isFeatured || false,
        bestSeller: dbProd.badge === "BEST_SELLING",
        price: Number(dbProd.sellingPrice),
        category: dbProd.category?.name || "NEUVANTE",
        rating: dbProd.rating || 0,
        reviews: dbProd.reviewCount || 0,
        stock: dbProd.stock,
      };
    });
  }, [dbProducts]);

  // Base products list according to URL category query parameters
  const baseProducts = useMemo(() => {
    if (typeParam === "full") return enrichedProducts.filter((p) => p.variants.some((v: any) => v.type === "full"));
    if (typeParam === "decant") return enrichedProducts.filter((p) => p.variants.some((v: any) => v.type === "decant"));
    if (seasonParam) return enrichedProducts.filter((p) => isSeasonMatch(p.seasons, seasonParam));
    if (subcategorySlug) return enrichedProducts.filter(p => p.brand.toLowerCase() === subcategorySlug.toLowerCase() || p.slug === subcategorySlug);
    if (categorySlug) return enrichedProducts.filter(p => p.brand.toLowerCase() === categorySlug.toLowerCase() || p.slug === categorySlug);
    return enrichedProducts;
  }, [enrichedProducts, typeParam, seasonParam, subcategorySlug, categorySlug]);

  // Filtered and Sorted products
  const filteredProducts = useMemo(() => {
    let result = baseProducts;

    // Brand filter
    if (selectedBrands.length > 0) {
      result = result.filter((p) =>
        p.brandId && selectedBrands.includes(p.brandId)
      );
    }

    // Gender filter (supporting case-insensitive comma-separated options & unisex matching)
    if (genderFilter !== "all") {
      result = result.filter((p) => {
        const productGenders = p.gender
          ? String(p.gender).split(",").map((g) => g.trim().toLowerCase())
          : [];
        if (genderFilter === "men") {
          return productGenders.includes("men") || productGenders.includes("unisex");
        }
        if (genderFilter === "women") {
          return productGenders.includes("women") || productGenders.includes("unisex");
        }
        return productGenders.includes(genderFilter);
      });
    }

    // Season filter (selected from sidebar)
    if (selectedSeasons.length > 0) {
      result = result.filter((p) =>
        selectedSeasons.some((sn) => isSeasonMatch(p.seasons, sn))
      );
    }

    // Scent Profile / Accords filter
    if (selectedScentProfiles.length > 0) {
      result = result.filter((p) =>
        p.scentProfile && p.scentProfile.some((sp: string) => selectedScentProfiles.includes(sp))
      );
    }

    // Occasion filter (AND condition - product must match all selected occasions)
    if (selectedOccasions.length > 0) {
      result = result.filter((p) =>
        p.occasions && selectedOccasions.every((o: string) => p.occasions.includes(o))
      );
    }

    // Sorting
    if (sortBy === "price-low") {
      result = [...result].sort(
        (a, b) =>
          Math.min(...a.variants.map((v: any) => v.price)) -
          Math.min(...b.variants.map((v: any) => v.price))
      );
    } else if (sortBy === "price-high") {
      result = [...result].sort(
        (a, b) =>
          Math.min(...b.variants.map((v: any) => v.price)) -
          Math.min(...a.variants.map((v: any) => v.price))
      );
    } else if (sortBy === "name") {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [baseProducts, selectedBrands, genderFilter, selectedSeasons, selectedScentProfiles, selectedOccasions, sortBy]);

  const toggleBrand = (brandId: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brandId)
        ? prev.filter((id) => id !== brandId)
        : [...prev, brandId]
    );
  };

  const toggleSeason = (seasonName: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(seasonName)
        ? prev.filter((s) => s !== seasonName)
        : [...prev, seasonName]
    );
  };

  const toggleScentProfile = (profile: string) => {
    setSelectedScentProfiles((prev) =>
      prev.includes(profile)
        ? prev.filter((p) => p !== profile)
        : [...prev, profile]
    );
  };

  const toggleOccasion = (occasion: string) => {
    setSelectedOccasions((prev) =>
      prev.includes(occasion)
        ? prev.filter((o) => o !== occasion)
        : [...prev, occasion]
    );
  };

  const clearAllFilters = () => {
    setGenderFilter("all");
    setSelectedBrands([]);
    setSelectedSeasons([]);
    setSelectedScentProfiles([]);
    setSelectedOccasions([]);
    setBrandSearchQuery("");
    if (seasonParam || typeParam || subcategorySlug || categorySlug) {
      router.push("/shop");
    }
  };

  const activeFilterCount =
    (genderFilter !== "all" ? 1 : 0) +
    selectedBrands.length +
    selectedSeasons.length +
    selectedScentProfiles.length +
    selectedOccasions.length +
    (seasonParam ? 1 : 0);

  const hasFilters = activeFilterCount > 0;

  // Filtered brands by brand search query
  const visibleBrands = useMemo(() => {
    if (!brandSearchQuery.trim()) return brands;
    const q = brandSearchQuery.toLowerCase();
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, brandSearchQuery]);

  // Reusable Filter Sections Content (for both Desktop Sticky Sidebar and Mobile Drawer)
  const renderFilterContent = () => (
    <div className="space-y-5">
      {/* 1. Gender */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("gender")}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F0A38] pb-2.5 cursor-pointer group"
        >
          <span className="flex items-center gap-1.5">
            Gender
            {genderFilter !== "all" && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#1F0A38]" />
            )}
          </span>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-stone-400 group-hover:text-[#1F0A38] transition-transform duration-200",
              openSections.gender && "rotate-180"
            )}
          />
        </button>
        {openSections.gender && (
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            {[
              { id: "all", label: "All Genders" },
              { id: "men", label: "Men" },
              { id: "women", label: "Women" },
              { id: "unisex", label: "Unisex" },
            ].map((g) => {
              const active = genderFilter === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenderFilter(g.id)}
                  className={cn(
                    "px-2.5 py-1.5 text-xs font-medium rounded-[4px] border transition-all text-center cursor-pointer",
                    active
                      ? "bg-[#1F0A38] text-white border-[#1F0A38] shadow-2xs font-semibold"
                      : "bg-[#F5F0FB]/60 text-stone-700 border-stone-200/80 hover:bg-[#F5F0FB] hover:text-[#1F0A38]"
                  )}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Brands */}
      {brands.length > 0 && (
        <div className="pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={() => toggleSection("brands")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F0A38] pb-2.5 cursor-pointer group"
          >
            <span className="flex items-center gap-1.5">
              Brands
              {selectedBrands.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-[3px]">
                  {selectedBrands.length}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-stone-400 group-hover:text-[#1F0A38] transition-transform duration-200",
                openSections.brands && "rotate-180"
              )}
            />
          </button>
          {openSections.brands && (
            <div className="space-y-2 pt-0.5">
              {brands.length > 6 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search brand..."
                    value={brandSearchQuery}
                    onChange={(e) => setBrandSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-stone-50 border border-stone-200/80 rounded-[4px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#1F0A38] focus:bg-white transition-colors"
                  />
                  {brandSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setBrandSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
              <div className="max-h-52 overflow-y-auto space-y-0.5 pr-1 luxury-scrollbar">
                {visibleBrands.length === 0 ? (
                  <p className="text-[11px] text-stone-400 py-2 italic text-center">
                    No brands match &ldquo;{brandSearchQuery}&rdquo;
                  </p>
                ) : (
                  visibleBrands.map((b) => {
                    const active = selectedBrands.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleBrand(b.id)}
                        className={cn(
                          "w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] text-xs transition-colors text-left group cursor-pointer",
                          active
                            ? "bg-[#F5F0FB] text-[#1F0A38] font-semibold"
                            : "hover:bg-stone-50 text-stone-600"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={cn(
                              "w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center transition-colors shrink-0",
                              active
                                ? "bg-[#1F0A38] border-[#1F0A38] text-white"
                                : "border-stone-300 bg-white group-hover:border-stone-400"
                            )}
                          >
                            {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                          {b.logoUrl && (
                            <img
                              src={b.logoUrl}
                              alt={b.name}
                              className="w-3.5 h-3.5 object-contain rounded-full bg-white border border-stone-200 shrink-0"
                            />
                          )}
                          <span className="truncate">{b.name}</span>
                        </div>
                        <span className="text-[10px] text-stone-400 shrink-0 pl-1">
                          {b._count?.products ?? 0}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Accords (Scent Profiles) */}
      {dbScentProfiles.length > 0 && (
        <div className="pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={() => toggleSection("accords")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F0A38] pb-2.5 cursor-pointer group"
          >
            <span className="flex items-center gap-1.5">
              Accords
              {selectedScentProfiles.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-[3px]">
                  {selectedScentProfiles.length}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-stone-400 group-hover:text-[#1F0A38] transition-transform duration-200",
                openSections.accords && "rotate-180"
              )}
            />
          </button>
          {openSections.accords && (
            <div className="flex flex-wrap gap-1.5 pt-0.5 max-h-48 overflow-y-auto pr-1 luxury-scrollbar">
              {dbScentProfiles.map((sp) => {
                const active = selectedScentProfiles.includes(sp.name);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => toggleScentProfile(sp.name)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-medium tracking-wide rounded-[4px] transition-all border cursor-pointer",
                      active
                        ? "bg-[#1F0A38] text-white border-[#1F0A38] shadow-2xs font-semibold"
                        : "bg-[#F5F0FB]/60 text-stone-700 border-stone-200/80 hover:bg-[#F5F0FB] hover:text-[#1F0A38] hover:border-[#6D28D9]/40"
                    )}
                  >
                    {sp.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Occasions */}
      {dbOccasions.length > 0 && (
        <div className="pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={() => toggleSection("occasions")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F0A38] pb-2.5 cursor-pointer group"
          >
            <span className="flex items-center gap-1.5">
              Occasions
              {selectedOccasions.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-[3px]">
                  {selectedOccasions.length}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-stone-400 group-hover:text-[#1F0A38] transition-transform duration-200",
                openSections.occasions && "rotate-180"
              )}
            />
          </button>
          {openSections.occasions && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {dbOccasions.map((oc) => {
                const active = selectedOccasions.includes(oc.name);
                return (
                  <button
                    key={oc.id}
                    type="button"
                    onClick={() => toggleOccasion(oc.name)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-medium tracking-wide rounded-[4px] transition-all border cursor-pointer",
                      active
                        ? "bg-[#1F0A38] text-white border-[#1F0A38] shadow-2xs font-semibold"
                        : "bg-[#F5F0FB]/60 text-stone-700 border-stone-200/80 hover:bg-[#F5F0FB] hover:text-[#1F0A38] hover:border-[#6D28D9]/40"
                    )}
                  >
                    {oc.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. Seasons */}
      {dbSeasons.length > 0 && (
        <div className="pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={() => toggleSection("seasons")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F0A38] pb-2.5 cursor-pointer group"
          >
            <span className="flex items-center gap-1.5">
              Seasons
              {selectedSeasons.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-[3px]">
                  {selectedSeasons.length}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-stone-400 group-hover:text-[#1F0A38] transition-transform duration-200",
                openSections.seasons && "rotate-180"
              )}
            />
          </button>
          {openSections.seasons && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {dbSeasons.map((sn: any) => {
                const name = typeof sn === "string" ? sn : sn.name;
                const id = typeof sn === "string" ? sn : sn.id || sn.name;
                const active = selectedSeasons.includes(name) || (seasonParam && isSeasonMatch([name], seasonParam));
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleSeason(name)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-medium tracking-wide rounded-[4px] transition-all border cursor-pointer",
                      active
                        ? "bg-[#1F0A38] text-white border-[#1F0A38] shadow-2xs font-semibold"
                        : "bg-[#F5F0FB]/60 text-stone-700 border-stone-200/80 hover:bg-[#F5F0FB] hover:text-[#1F0A38] hover:border-[#6D28D9]/40"
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7FD]/50">
      {/* Header Banner */}
      <div className="bg-[#FAF7FD] py-14 md:py-18 border-b border-[#E6DFEF]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 text-center">
          <p className="font-body text-[11px] tracking-[0.3em] uppercase text-[#6D28D9] mb-3 font-bold select-none">
            Collection
          </p>
          <h1 className="font-serif text-3xl md:text-5xl font-semibold text-[#1F0A38] mb-3">
            {info?.title}
          </h1>
          <p className="font-body text-sm text-[#70677C] max-w-md mx-auto">
            {info?.description}
          </p>
        </div>
      </div>

      {/* Main Layout: Sticky Left Sidebar + Product Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Sticky Sidebar (Desktop) */}
          <aside className="hidden lg:block w-72 xl:w-80 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 luxury-scrollbar">
            <div className="bg-white border border-stone-200/80 rounded-[4px] p-5 shadow-2xs space-y-5">
              {/* Sidebar Header */}
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#1F0A38]" />
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#1F0A38]">
                    Filters
                  </span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-full">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="flex items-center gap-1 text-[11px] font-bold text-[#6D28D9] hover:text-[#1F0A38] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Filter Sections */}
              {renderFilterContent()}
            </div>
          </aside>

          {/* Right Product Grid Area */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            {/* Top Toolbar: Mobile Filter Trigger, Count & Sort */}
            <div className="bg-white border border-stone-200/80 rounded-[4px] px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {/* Mobile Filter Trigger Button */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#1F0A38] text-white text-xs font-semibold shadow-2xs hover:bg-[#2F1054] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="bg-white text-[#1F0A38] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <p className="text-xs sm:text-sm font-medium text-stone-600 font-sans">
                  Showing{" "}
                  <span className="font-bold text-[#1F0A38]">
                    {filteredProducts.length}
                  </span>{" "}
                  {filteredProducts.length === 1 ? "fragrance" : "fragrances"}
                </p>
              </div>

              {/* Custom Sort Select */}
              <div className="flex items-center gap-2 ml-auto">
                <span className="hidden sm:inline text-xs text-stone-400 font-medium">
                  Sort:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="font-sans text-xs border border-stone-200/90 px-3 py-1.5 bg-white text-[#1F0A38] focus:outline-none focus:border-[#1F0A38] cursor-pointer rounded-[4px] shadow-2xs font-medium transition-colors"
                >
                  <option value="default">Default / Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </div>
            </div>

            {/* Active Filters Removable Chips */}
            {hasFilters && (
              <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#E6DFEF] rounded-[4px] p-2.5 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D28D9] mr-1 select-none">
                  Active:
                </span>

                {genderFilter !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs capitalize">
                    Gender: {genderFilter}
                    <button
                      type="button"
                      onClick={() => setGenderFilter("all")}
                      className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {selectedBrands.map((bId) => {
                  const b = brands.find((x) => x.id === bId);
                  return (
                    <span
                      key={bId}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs"
                    >
                      {b?.name || bId}
                      <button
                        type="button"
                        onClick={() => toggleBrand(bId)}
                        className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}

                {selectedScentProfiles.map((sp) => (
                  <span
                    key={sp}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs"
                  >
                    {sp}
                    <button
                      type="button"
                      onClick={() => toggleScentProfile(sp)}
                      className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                {selectedOccasions.map((oc) => (
                  <span
                    key={oc}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs"
                  >
                    {oc}
                    <button
                      type="button"
                      onClick={() => toggleOccasion(oc)}
                      className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                {seasonParam && !selectedSeasons.some((sn) => isSeasonMatch([sn], seasonParam)) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs capitalize">
                    Season: {seasonParam.replace(/[-_]/g, " ")}
                    <button
                      type="button"
                      onClick={() => router.push("/shop")}
                      className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                      title="Clear season filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {selectedSeasons.map((sn) => (
                  <span
                    key={sn}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F0FB] border border-[#E4D4F7] text-[#1F0A38] text-[11px] font-medium shadow-2xs"
                  >
                    Season: {sn}
                    <button
                      type="button"
                      onClick={() => toggleSeason(sn)}
                      className="text-stone-400 hover:text-[#1F0A38] p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[11px] font-bold text-[#6D28D9] hover:text-[#1F0A38] transition-colors ml-1.5 cursor-pointer underline underline-offset-2"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Fragrances Product Grid */}
            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* No Results Fallback */}
            {filteredProducts.length === 0 && (
              <div className="bg-white border border-stone-200/80 rounded-[4px] p-12 text-center space-y-3">
                <p className="font-serif text-2xl text-[#1F0A38]">
                  No fragrances match your criteria
                </p>
                <p className="font-sans text-sm text-stone-500 max-w-sm mx-auto">
                  Try adjusting or clearing your active filters to discover our wide selection of luxury perfumes.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#1F0A38] text-white rounded-[4px] hover:bg-[#2F1054] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Slide-Over Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#120522]/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-full max-w-xs sm:max-w-sm bg-white shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#1F0A38]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#1F0A38]">
                  Filters
                </h2>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#1F0A38] text-white rounded-full">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 rounded-[4px] text-stone-400 hover:text-[#1F0A38] hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Filters */}
            <div className="flex-1 overflow-y-auto p-4">
              {renderFilterContent()}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-stone-200 bg-[#F5F0FB]/40 flex items-center gap-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold text-stone-700 bg-white border border-stone-200 rounded-[4px] hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-[#1F0A38] rounded-[4px] hover:bg-[#2F1054] transition-colors shadow-xs cursor-pointer"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
