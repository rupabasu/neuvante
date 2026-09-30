export interface NavLink {
  name: string;
  href: string;
  dropdown?: { name: string; href: string }[];
}

export const navLinks: NavLink[] = [
  { name: "Shop", href: "/shop" },
  { name: "Full Presentations", href: "/shop?type=full" },
  { name: "Decants", href: "/shop?type=decant" },
  { name: "About", href: "/about" },
  { name: "FAQ", href: "/faq" },
  { name: "Contact", href: "/contact" },
];
