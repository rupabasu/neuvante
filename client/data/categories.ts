export interface Category {
  slug: string;
  name: string;
  count: number;
  image: string;
}

export const categories: Category[] = [
  {
    slug: "hair-bands",
    name: "Hair Bands",
    count: 42,
    image: "/products/hairband-1.jpg",
  },
  {
    slug: "bracelets",
    name: "Bracelets",
    count: 38,
    image: "/products/bracelet-1.jpg",
  },
  {
    slug: "keepsakes",
    name: "Keepsakes",
    count: 27,
    image: "/products/keychain-1.jpg",
  },
  {
    slug: "gift-sets",
    name: "Gift Sets",
    count: 19,
    image: "/products/giftbox-1.jpg",
  },
];
