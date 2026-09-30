import { SettingsLayoutClient } from "@/components/admin/settings/SettingsLayoutClient";
import { getDecantConfigsAction } from "@/actions/decant-configs";

export const metadata = {
  title: "Settings | Admin Dashboard",
  description: "Configure store settings, perfume decant rules, and preferences.",
};

export default async function SettingsPage() {
  const res = await getDecantConfigsAction();
  const initialDecantConfigs = res.success && res.data ? res.data : [];

  return <SettingsLayoutClient initialDecantConfigs={initialDecantConfigs} />;
}
