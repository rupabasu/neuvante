export type OrderStatus = "ordered" | "packed" | "shipped" | "out_for_delivery" | "delivered";

export type Order = {
  id: string;
  date: string;
  total: number;
  status: OrderStatus;
  items: { name: string; qty: number; price: number; image: string }[];
};

export const orders: Order[] = [
  {
    id: "MIA-2041",
    date: "May 14, 2026",
    total: 86,
    status: "shipped",
    items: [
      { name: "Pearl & Gold Bracelet", qty: 1, price: 34, image: "/products/bracelet-1.jpg" },
      { name: "Signature Gift Box", qty: 1, price: 52, image: "/products/giftbox-1.jpg" },
    ],
  },
  {
    id: "MIA-1987",
    date: "Apr 28, 2026",
    total: 36,
    status: "delivered",
    items: [
      { name: "Blush Knot Hair Band", qty: 2, price: 18, image: "/products/hairband-1.jpg" },
    ],
  },
  {
    id: "MIA-1840",
    date: "Mar 02, 2026",
    total: 52,
    status: "delivered",
    items: [
      { name: "Signature Gift Box", qty: 1, price: 52, image: "/products/giftbox-1.jpg" },
    ],
  },
];

export const findOrder = (id: string) => orders.find((o) => o.id === id);

export const statusSteps: { key: OrderStatus; label: string }[] = [
  { key: "ordered", label: "Ordered" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];
