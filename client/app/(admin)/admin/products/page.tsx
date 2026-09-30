import { ProductsTable } from "@/components/admin/products/ProductsTable";
import { getProductsAction } from "@/actions/products";

const ProductsPage = async () => {
  const res = await getProductsAction({ page: 1, limit: 15 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold font-sans tracking-tight text-neutral-900">
          Products
        </h1>
        <p className="text-sm font-sans text-neutral-500 mt-0.5">
          Manage your product inventory and pricing.
        </p>
      </div>
      <ProductsTable initialData={res.success ? res.data : null} />
    </div>
  );
};

export default ProductsPage;
