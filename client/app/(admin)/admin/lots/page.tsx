import { LotsClient } from "@/components/admin/lots/LotsClient";
import { getInventorySummaryAction } from "@/actions/lots";

export const metadata = {
  title: "Inventory Batches | Admin Dashboard",
  description: "Track perfume liquid inventory batches, stock volume, bottle availability, and batch actions",
};

export default async function LotsPage() {
  const result = await getInventorySummaryAction();
  const initialItems =
    result.success && result.data && Array.isArray(result.data.items)
      ? result.data.items
      : [];
  const initialSummary =
    result.success && result.data?.summary
      ? result.data.summary
      : {
          totalPerfumes: 0,
          totalBottlesAvailable: 0,
          totalLiquidMl: 0,
          totalValuation: 0,
        };
  const initialMeta =
    result.success && result.data?.meta
      ? result.data.meta
      : { total: 0, page: 1, limit: 20, totalPages: 1 };

  return (
    <LotsClient
      initialItems={initialItems}
      initialSummary={initialSummary}
      initialMeta={initialMeta}
    />
  );
}
