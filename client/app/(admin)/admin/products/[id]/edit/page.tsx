import { AddProductForm } from "@/components/admin/products/AddProductForm";
import { getCategoriesAction } from "@/actions/categories";
import { getBrandsAction } from "@/actions/brands";
import { getFragranceAttributesAction } from "@/actions/fragrance-attributes";
import { getDecantConfigsAction } from "@/actions/decant-configs";
import { getProductAction } from "@/actions/products";
import { getProductLotsAction } from "@/actions/lots";

interface EditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;

  const [catRes, brandRes, attrRes, decantRes, productRes, lotsRes] =
    await Promise.all([
      getCategoriesAction(),
      getBrandsAction(),
      getFragranceAttributesAction(),
      getDecantConfigsAction(),
      getProductAction(id),
      getProductLotsAction(id),
    ]);

  return (
    <AddProductForm
      productId={id}
      initialCategories={catRes.success ? catRes.data : []}
      initialBrands={
        brandRes.success && brandRes.data?.data ? brandRes.data.data : []
      }
      initialAttributesData={
        attrRes.success && attrRes.data ? attrRes.data : undefined
      }
      initialDecantConfigs={
        decantRes.success && Array.isArray(decantRes.data) ? decantRes.data : []
      }
      initialProduct={productRes.success ? productRes.data : null}
      initialLots={lotsRes.data}
    />
  );
}
