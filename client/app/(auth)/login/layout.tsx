import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NEUVANTE -login",
  description: "Sign in to your Neuvante account.",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
