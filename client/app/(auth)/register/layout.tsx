import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NEUVANTE -register",
  description: "Create your Neuvante account.",
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
