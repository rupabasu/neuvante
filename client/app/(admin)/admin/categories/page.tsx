import { CategoriesClient } from "@/components/admin/categories/CategoriesClient";
import { getCategoriesAction } from "@/actions/categories";

const CategoriesPage = async () => {
  const res = await getCategoriesAction();

  return <CategoriesClient initialCategories={res.success ? res.data : null} />;
};

export default CategoriesPage;
