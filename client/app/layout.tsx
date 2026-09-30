import type { Metadata } from "next";
import { Roboto, Roboto_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-roboto",
});

const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "Neuvante — Premium Fragrances",
  description:
    "Experience the ultimate collection of authentic luxury perfumes, decants, and full presentations.",
  other: {
    "facebook-domain-verification": "vkiuq8z9olnsjqzxj8yqwgobsiieoa",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(roboto.variable, robotoMono.variable, playfair.variable, "antialiased h-full")}
      style={{ colorScheme: "light" }}
    >
      <body className="h-full font-sans">{children}</body>
    </html>
  );
}
