import type { Metadata } from "next";
import Navbar from "@/components/common/navbar/Navbar";
import Footer from "@/components/common/footer/Footer";
import { AccountSidebar } from "@/components/profile/AccountSidebar";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "My Account — Neuvante",
  description: "Manage your profile information, order history, and preferences.",
};

export default function ProfileLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-full flex flex-col pt-16 md:pt-20 store-theme font-sans bg-neutral-50/50">
      <Navbar />

      <main className="grow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="border-b border-neutral-200 pb-5 mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 font-sans">
              My Account
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1 font-sans">
              Manage your profile details, order status, and wishlist items
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-6 lg:gap-8 items-start">
            <AccountSidebar />
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </main>

      <Footer />
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
