import { BrandsClient } from "@/components/admin/brands/BrandsClient";
import { getBrandsAction } from "@/actions/brands";

export const metadata = {
  title: "Brands | Admin Dashboard",
  description: "Manage perfume brands",
};

export default async function BrandsPage() {
  const result = await getBrandsAction();
  const initialBrands = result.success && result.data?.data ? result.data.data : [];

  return <BrandsClient initialBrands={initialBrands} />;
}
