import Navbar from "@/components/common/navbar/Navbar";
import Footer from "@/components/common/footer/Footer";
import { Toaster } from "sonner";

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col pt-20 store-theme font-sans">
      <Navbar />
      <main className="grow">{children}</main>
      <Footer />
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
