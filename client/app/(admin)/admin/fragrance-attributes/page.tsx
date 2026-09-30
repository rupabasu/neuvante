import { FragranceAttributesClient } from "@/components/admin/fragrance-attributes/FragranceAttributesClient";
import { getFragranceAttributesAction } from "@/actions/fragrance-attributes";

export const metadata = {
  title: "Fragrance Attributes | Admin Dashboard",
};

export default async function FragranceAttributesPage() {
  const result = await getFragranceAttributesAction();
  
  const initialData = result.success && result.data 
    ? result.data 
    : { seasons: [], occasions: [], scentProfiles: [] };

  return <FragranceAttributesClient initialData={initialData} />;
}
