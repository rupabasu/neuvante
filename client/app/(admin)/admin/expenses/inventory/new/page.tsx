import { Suspense } from "react";
import { AddInventoryExpenseClient } from "@/components/admin/expenses/AddInventoryExpenseClient";
import { getProductsAction } from "@/actions/products";

export const metadata = {
  title: "Perfume Consignment Expense | Admin Dashboard",
  description: "Record perfume batch shipments, distributor invoices, and bottle lots",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  searchParams?: Promise<{ editId?: string }>;
}

export default async function NewInventoryExpensePage(props: PageProps) {
  const searchParams = props.searchParams ? await props.searchParams : undefined;
  const editId = searchParams?.editId;

  let products: any[] = [];
  try {
    const res = await getProductsAction({ limit: 500 });
    if (res.success && res.data?.products) {
      products = res.data.products;
    }
  } catch {
    products = [];
  }

  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-neutral-400">
          Loading perfume consignment...
        </div>
      }
    >
      <AddInventoryExpenseClient
        initialProducts={products}
        initialEditId={editId}
      />
    </Suspense>
  );
}
