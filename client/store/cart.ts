import { useState, useEffect } from "react";

export interface CartItem {
  id: string | number;
  qty: number;
  name?: string;
  price?: number;
  regularPrice?: number;
  image?: string;
  slug?: string;
  categoryName?: string;
}

export type CartState = {
  items: CartItem[];
};

type Listener = (state: CartState) => void;

let state: CartState = { items: [] };
const listeners = new Set<Listener>();

const notify = () => {
  listeners.forEach((l) => l(state));
};

// Check for client-side to load localStorage
if (typeof window !== "undefined") {
  const saved = localStorage.getItem("neuvante-apa-cart");
  if (saved) {
    try {
      state.items = JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
  }
}

export const cartStore = {
  getState: () => state,
  addItem: (idOrProduct: any, qty = 1) => {
    const isObject = idOrProduct && typeof idOrProduct === "object";
    const id = isObject ? idOrProduct.id : idOrProduct;

    const existing = state.items.find((item) => item.id === id);
    
    // Extract metadata if available
    const metadata = isObject ? {
      name: idOrProduct.name,
      price: Number(idOrProduct.sellingPrice ?? idOrProduct.price ?? 0),
      regularPrice: idOrProduct.regularPrice ? Number(idOrProduct.regularPrice) : undefined,
      image: idOrProduct.images?.[0] || idOrProduct.image || "/products/placeholder.jpg",
      slug: idOrProduct.slug,
      categoryName: idOrProduct.category?.name || idOrProduct.category || "Uncategorized"
    } : {};

    let newItems;
    if (existing) {
      newItems = state.items.map((item) =>
        item.id === id ? { ...item, ...metadata, qty: item.qty + qty } : item
      );
    } else {
      newItems = [...state.items, { id, qty, ...metadata }];
    }
    state = { ...state, items: newItems };
    localStorage.setItem("neuvante-apa-cart", JSON.stringify(newItems));
    notify();
  },
  removeItem: (id: string | number) => {
    const newItems = state.items.filter((item) => item.id !== id);
    state = { ...state, items: newItems };
    localStorage.setItem("neuvante-apa-cart", JSON.stringify(newItems));
    notify();
  },
  setQty: (id: string | number, qty: number) => {
    if (qty <= 0) {
      cartStore.removeItem(id);
      return;
    }
    const newItems = state.items.map((item) =>
      item.id === id ? { ...item, qty } : item,
    );
    state = { ...state, items: newItems };
    localStorage.setItem("neuvante-apa-cart", JSON.stringify(newItems));
    notify();
  },
  clearCart: () => {
    state = { ...state, items: [] };
    localStorage.removeItem("neuvante-apa-cart");
    notify();
  },
};

export const useCart = <T>(selector: (state: CartState) => T): T => {
  const [selected, setSelected] = useState(() => selector(state));

  useEffect(() => {
    const handleUpdate = (newState: CartState) => {
      setSelected(selector(newState));
    };
    listeners.add(handleUpdate);
    return () => {
      listeners.delete(handleUpdate);
    };
  }, [selector]);

  return selected;
};
