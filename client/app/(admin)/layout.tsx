import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "NEUVANTE — Admin",
  description: "Admin dashboard",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          * {
            font-family: var(--font-roboto), sans-serif !important;
          }
        `,
        }}
      />
      <AdminShell>{children}</AdminShell>
      <Toaster position="top-right" richColors />
    </>
  );
}
