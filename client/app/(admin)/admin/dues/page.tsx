import { DuesClient } from "@/components/admin/dues/DuesClient";
import { getDuesDataAction } from "@/actions/dues";

export const metadata = {
  title: "Dues Management | Admin Dashboard",
  description: "Who still owes you money - track and collect customer sales dues",
};

export default async function DuesPage() {
  const res = await getDuesDataAction();
  return <DuesClient initialData={res.success ? res.data : null} />;
}
