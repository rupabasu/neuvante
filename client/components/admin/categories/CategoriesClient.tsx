"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { type CategoryRow } from "./CategoryTable";
import { CategoryTab } from "./CategoryTab";
import { getCategoriesAction, type Category } from "@/actions/categories";
import { Button } from "@/components/ui/button";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { TableSkeleton, type SkeletonColumn } from "@/components/loading/TableSkeleton";

const CATEGORY_COLUMNS: SkeletonColumn[] = [
  { type: "avatar-text" },
  { type: "badge" },
  { type: "badge", align: "right" },
  { type: "actions", align: "right" },
];

const SUBCATEGORY_COLUMNS: SkeletonColumn[] = [
  { type: "avatar-text" },
  { type: "text" },
  { type: "badge" },
  { type: "badge", align: "right" },
  { type: "actions", align: "right" },
];

interface CategoriesClientProps {
  initialCategories?: Category[] | null;
}

export function CategoriesClient({ initialCategories = null }: CategoriesClientProps) {
  const [allCategories, setAllCategories] = useState<Category[]>(initialCategories ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialCategories ? null : "Failed to load categories",
  );

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await getCategoriesAction();
      if (res.success) {
        setAllCategories(res.data);
      } else {
        setError(res.error || "Failed to load categories");
      }
    } catch (err) {
      console.error("loadData error:", err);
      setError("An unexpected error occurred while loading categories");
    } finally {
      setLoading(false);
    }
  }

  const [isRefreshing, setIsRefreshing] = useState(false);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
    toast.success("Categories refreshed");
  }

  // Split flat categories into list for Categories tab (parentId is null)
  const categoriesList: CategoryRow[] = allCategories
    .filter((c) => !c.parentId)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      imageUrl: c.imageUrl,
      status: c.status,
      parentId: c.parentId,
      productCount: c._count?.products ?? 0,
    }));

  // Split flat categories into list for Subcategories tab (parentId is not null)
  const subCategoriesList: CategoryRow[] = allCategories
    .filter((c) => !!c.parentId)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      imageUrl: c.imageUrl,
      status: c.status,
      parent: c.parent?.name ?? undefined,
      parentId: c.parentId,
      productCount: c._count?.subClassProducts ?? 0,
    }));

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50/50 p-6 text-center max-w-md mx-auto mt-16 font-sans">
        <h3 className="font-semibold text-red-800 text-base">Failed to load categories</h3>
        <p className="text-sm text-red-600 mt-1.5">{error}</p>
        <Button
          onClick={loadData}
          className="mt-5 bg-neutral-900 hover:bg-neutral-800 text-white font-sans text-xs px-4 py-2 rounded-md font-semibold cursor-pointer shadow-xs"
          size="sm"
        >
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
            Categories
          </h1>
          <p className="text-sm font-sans text-neutral-500 mt-0.5">
            Manage product categories and sub-categories.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
          className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
          title="Refresh categories"
        >
          <RotateCw
            className={cn(
              "w-3.5 h-3.5 text-neutral-600 transition-transform",
              isRefreshing && "animate-spin text-neutral-900"
            )}
          />
          <span>Refresh</span>
        </Button>
      </div>

      <Tabs defaultValue="categories">
        <TabsList className="border border-neutral-200 bg-white w-[400px]">
          <TabsTrigger
            value="categories"
            className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white font-sans text-neutral-700 cursor-pointer"
          >
            Categories
          </TabsTrigger>
          <TabsTrigger
            value="subcategories"
            className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white font-sans text-neutral-700 cursor-pointer"
          >
            Sub-categories
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="mt-4">
          {loading ? (
            <TableSkeleton
              columns={CATEGORY_COLUMNS}
              rowCount={4}
              headers={["Category", "Status", "Products", ""]}
            />
          ) : (
            <CategoryTab
              rows={categoriesList}
              subCategories={subCategoriesList}
              parentOptions={categoriesList.map((c) => ({ id: c.id, name: c.name }))}
              searchPlaceholder="Search categories..."
              addLabel="Add Category"
              onRefresh={loadData}
            />
          )}
        </TabsContent>

        <TabsContent value="subcategories" className="mt-4">
          {loading ? (
            <TableSkeleton
              columns={SUBCATEGORY_COLUMNS}
              rowCount={4}
              headers={["Category", "Parent", "Status", "Products", ""]}
            />
          ) : (
            <CategoryTab
              rows={subCategoriesList}
              showParent
              parentOptions={categoriesList.map((c) => ({ id: c.id, name: c.name }))}
              searchPlaceholder="Search sub-categories..."
              addLabel="Add Sub-category"
              onRefresh={loadData}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
