export interface Review {
  id: number;
  name: string;
  initials: string;
  rating: number;
  text: string;
  product: string;
}

export const reviews: Review[] = [
  {
    id: 1,
    name: "Amelia R.",
    initials: "AR",
    rating: 5,
    text: "I ordered the silk scrunchie set as a birthday gift and my friend was in tears — the packaging alone is worth it. Will absolutely buy again.",
    product: "Silk Scrunchie Set",
  },
  {
    id: 2,
    name: "Clara B.",
    initials: "CB",
    rating: 5,
    text: "The beaded bracelet is even more beautiful in person. You can feel the care that went into every single bead. My new favourite thing I own.",
    product: "Beaded Garden Bracelet",
  },
  {
    id: 3,
    name: "Sophie M.",
    initials: "SM",
    rating: 5,
    text: "Fast shipping, gorgeous wrapping and the product is stunning. neuvante APA has a customer for life. The linen gift box was perfect for my mum.",
    product: "Linen Gift Box — Spring",
  },
];
