import { AdminDashboard } from "@/components/admin/dashboard/AdminDashboard";
import { getDashboardStatsAction } from "@/actions/dashboard";

const AdminPage = async () => {
  const res = await getDashboardStatsAction();
  return <AdminDashboard initialData={res.success ? res.data : null} />;
};

export default AdminPage;
