import { AddProductForm } from "@/components/admin/products/AddProductForm";
import { getCategoriesAction } from "@/actions/categories";
import { getBrandsAction } from "@/actions/brands";
import { getFragranceAttributesAction } from "@/actions/fragrance-attributes";
import { getDecantConfigsAction } from "@/actions/decant-configs";

const AddProductPage = async () => {
  const [catRes, brandRes, attrRes, decantRes] = await Promise.all([
    getCategoriesAction(),
    getBrandsAction(),
    getFragranceAttributesAction(),
    getDecantConfigsAction(),
  ]);

  return (
    <AddProductForm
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
    />
  );
};

export default AddProductPage;
