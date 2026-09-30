import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  ShoppingCart,
  Tag,
  ImageIcon,
  Star,
  HelpCircle,
  Newspaper,
  CreditCard,
  Trophy,
  BarChart,
  type LucideIcon,
  CirclePercent,
  Image,
  Phone,
  Droplet,
  Building2,
  Receipt,
  Settings,
  Package,
  Wallet,
  HandCoins,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const adminNavGroups: NavGroup[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Store Management",
    items: [
      {
        label: "Orders",
        href: "/admin/orders",
        icon: ShoppingCart,
      },
      {
        label: "Products",
        href: "/admin/products",
        icon: ShoppingBag,
      },
      {
        label: "Inventory",
        href: "/admin/lots",
        icon: Package,
      },
      {
        label: "Brands",
        href: "/admin/brands",
        icon: Building2,
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: Tag,
      },
      {
        label: "Attributes",
        href: "/admin/fragrance-attributes",
        icon: Droplet,
      },
      {
        label: "Coupons",
        href: "/admin/coupons",
        icon: CirclePercent,
      },
      {
        label: "Customers",
        href: "/admin/customers",
        icon: Users,
      },
    ],
  },

  {
    title: "Content Management",
    items: [
      {
        label: "Reviews",
        href: "/admin/reviews",
        icon: Star,
      },
      {
        label: "FAQs",
        href: "/admin/faqs",
        icon: HelpCircle,
      },
    ],
  },

  {
    title: "Business Management",
    items: [
      {
        label: "Analysis",
        href: "/admin/analysis",
        icon: BarChart,
      },
      {
        label: "Finance",
        href: "/admin/finance",
        icon: Wallet,
      },
      {
        label: "Dues",
        href: "/admin/dues",
        icon: HandCoins,
      },
      {
        label: "Expenses",
        href: "/admin/expenses",
        icon: Receipt,
      },
      {
        label: "Contact",
        href: "/admin/contact",
        icon: Phone,
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];
