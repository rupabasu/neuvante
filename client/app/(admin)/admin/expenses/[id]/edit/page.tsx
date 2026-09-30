import { redirect, notFound } from "next/navigation";
import { getExpenseByIdAction } from "@/actions/expenses";
import { EditExpenseClient } from "@/components/admin/expenses/EditExpenseClient";

export const metadata = {
  title: "Edit Expense | Admin Dashboard",
  description: "Update an expense record's category, amount, and notes",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditExpensePage({ params }: PageProps) {
  const { id } = await params;
  const res = await getExpenseByIdAction(id);

  if (!res.success || !res.data) {
    notFound();
  }

  const expense = res.data;

  // Perfume consignment expenses have their own dedicated editor (lots, batches, etc.)
  if (expense.type === "PRODUCT") {
    redirect(`/admin/expenses/inventory/new?editId=${id}`);
  }

  return <EditExpenseClient expense={expense} />;
}
