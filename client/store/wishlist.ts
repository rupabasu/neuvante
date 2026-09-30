import { useState, useEffect } from "react";
import {
  getWishlistAction,
  addToWishlistAction,
  removeFromWishlistAction,
} from "@/actions/wishlist";
import { getCurrentUser } from "@/actions/auth";

export type WishlistState = {
  ids: (string | number)[];
};

type Listener = (state: WishlistState) => void;

let state: WishlistState = { ids: [] };
const listeners = new Set<Listener>();

const notify = () => {
  listeners.forEach((l) => l(state));
};

// Initialize the store from the database if the user is logged in
export async function initializeWishlist() {
  const userResponse = await getCurrentUser();
  if (userResponse.success && userResponse.user) {
    const response = await getWishlistAction();
    if (response.success && response.data) {
      state.ids = response.data.map((item) => item.product.id);
      notify();
    }
  } else {
    // Fallback to local storage if logged out
    const saved = localStorage.getItem("neuvante-apa");
    if (saved) {
      try {
        state.ids = JSON.parse(saved);
        notify();
      } catch (e) {
        console.error(e);
      }
    }
  }
}

// Perform initial load
if (typeof window !== "undefined") {
  initializeWishlist();
}

export const wishlistStore = {
  getState: () => state,
  setIds: (ids: (string | number)[]) => {
    state = { ...state, ids };
    notify();
  },
  toggleItem: async (id: string | number) => {
    const exists = state.ids.includes(id);
    const newIds = exists
      ? state.ids.filter((item) => item !== id)
      : [...state.ids, id];

    // Optimistically update the UI state
    state = { ...state, ids: newIds };
    notify();

    // Persist to local storage
    localStorage.setItem("neuvante-apa", JSON.stringify(newIds));

    // Try to sync to the backend database if logged in
    const userResponse = await getCurrentUser();
    if (userResponse.success && userResponse.user) {
      try {
        if (exists) {
          await removeFromWishlistAction(String(id));
        } else {
          await addToWishlistAction(String(id));
        }
      } catch (error) {
        console.error("Failed to sync wishlist change with backend:", error);
      }
    }
  },
};

export const useWishlist = <T>(selector: (state: WishlistState) => T): T => {
  const [selected, setSelected] = useState(() => selector(state));

  useEffect(() => {
    const handleUpdate = (newState: WishlistState) => {
      setSelected(selector(newState));
    };
    listeners.add(handleUpdate);
    return () => {
      listeners.delete(handleUpdate);
    };
  }, [selector]);

  return selected;
};
