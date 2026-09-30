import { ExpensesClient } from "@/components/admin/expenses/ExpensesClient";
import { getExpensesAction } from "@/actions/expenses";

export const metadata = {
  title: "Expenses | Admin Dashboard",
  description: "Track purchase expenses of inventory and packaging supplies",
};

export default async function ExpensesPage() {
  const result = await getExpensesAction();
  const initialExpenses = result.success && result.data ? result.data : [];

  return <ExpensesClient initialExpenses={initialExpenses} />;
}
