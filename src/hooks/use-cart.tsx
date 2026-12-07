"use client";
import React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth-client";
import type { CartItem, CartState } from "@/types/cart";
import type { Product } from "@/types/product";

/**
 * The cart is saved in this browser's localStorage, one cart per account:
 * - `maya-cart:guest` while signed out
 * - `maya-cart:<userId>` while signed in
 * Refreshing keeps the cart. Signing out switches to the (empty) guest cart, and signing back in
 * restores that account's cart. Items added while signed out move into the account on sign-in.
 * Prices here are only for display: checkout reads the real price from the database.
 */
const STORAGE_PREFIX = "maya-cart:";
const GUEST = "guest";
const MAX_LINES = 50;
const MAX_QUANTITY = 99;

const storageKey = (owner: string): string => `${STORAGE_PREFIX}${owner}`;

// ─── Storage (localStorage is untrusted input, so every item is checked) ────

function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.id === "string" &&
    typeof p.slug === "string" &&
    typeof p.name === "string" &&
    typeof p.price === "number" &&
    Number.isFinite(p.price) &&
    typeof p.type === "string" &&
    typeof p.category === "string" &&
    typeof p.image_url === "string" &&
    (p.model_url === null || typeof p.model_url === "string")
  );
}

function readCart(owner: string): CartItem[] {
  try {
    const raw = window.localStorage.getItem(storageKey(owner));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: CartItem[] = [];
    for (const entry of parsed.slice(0, MAX_LINES)) {
      if (typeof entry !== "object" || entry === null) continue;
      const { product, quantity } = entry as Record<string, unknown>;
      if (!isProduct(product) || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) continue;
      items.push({ product, quantity: Math.min(quantity, MAX_QUANTITY) });
    }
    return items;
  } catch {
    // Corrupt JSON or storage blocked (private mode): start with an empty cart.
    return [];
  }
}

function writeCart(owner: string, items: CartItem[]): void {
  try {
    const key = storageKey(owner);
    if (items.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Storage full or blocked: the cart still works for this page view.
  }
}

/** Adds the guest cart's items into the account cart (quantities are summed). */
function mergeCarts(account: CartItem[], guest: CartItem[]): CartItem[] {
  const merged = account.map((i) => ({ ...i }));
  for (const g of guest) {
    const existing = merged.find((i) => i.product.id === g.product.id);
    if (existing) existing.quantity = Math.min(existing.quantity + g.quantity, MAX_QUANTITY);
    else if (merged.length < MAX_LINES) merged.push(g);
  }
  return merged;
}

// ─── State ──────────────────────────────────────────────────────────────────

interface State {
  /** Whose cart is loaded: a user id, "guest", or null before the session is known. */
  owner: string | null;
  items: CartItem[];
}

type CartAction =
  | { type: "LOAD"; owner: string; items: CartItem[] }
  | { type: "ADD_ITEM"; product: Product }
  | { type: "REMOVE_ITEM"; productId: string }
  | { type: "UPDATE_QUANTITY"; productId: string; quantity: number }
  | { type: "CLEAR_CART" };

function itemsReducer(items: CartItem[], action: Exclude<CartAction, { type: "LOAD" }>): CartItem[] {
  switch (action.type) {
    case "ADD_ITEM": {
      const existing = items.find((i) => i.product.id === action.product.id);
      if (existing) {
        return items.map((i) =>
          i.product.id === action.product.id ? { ...i, quantity: Math.min(i.quantity + 1, MAX_QUANTITY) } : i,
        );
      }
      return items.length >= MAX_LINES ? items : [...items, { product: action.product, quantity: 1 }];
    }
    case "REMOVE_ITEM":
      return items.filter((i) => i.product.id !== action.productId);
    case "UPDATE_QUANTITY":
      if (action.quantity <= 0) return items.filter((i) => i.product.id !== action.productId);
      return items.map((i) =>
        i.product.id === action.productId ? { ...i, quantity: Math.min(action.quantity, MAX_QUANTITY) } : i,
      );
    case "CLEAR_CART":
      return [];
    default:
      return items;
  }
}

function cartReducer(state: State, action: CartAction): State {
  if (action.type === "LOAD") return { owner: action.owner, items: action.items };
  return { ...state, items: itemsReducer(state.items, action) };
}

// ─── Context ────────────────────────────────────────────────────────────────

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const { data: session, isPending } = authClient.useSession();
  const owner = isPending ? null : (session?.user.id ?? GUEST);
  const [state, dispatch] = useReducer(cartReducer, { owner: null, items: [] });
  /** Set when the cart is cleared before it has loaded (for example on the payment success page). */
  const clearBeforeLoad = useRef(false);
  const loadedOwner = useRef<string | null>(null);
  useEffect(() => {
    loadedOwner.current = state.owner;
  }, [state.owner]);

  // Load the right cart whenever the signed-in account changes (page load, sign-in, sign-out).
  useEffect(() => {
    if (owner === null) return;
    let items: CartItem[];
    if (clearBeforeLoad.current) {
      clearBeforeLoad.current = false;
      items = [];
    } else if (owner === GUEST) {
      items = readCart(GUEST);
    } else {
      // Items picked while signed out move into the account, so they aren't left behind for the next visitor.
      items = mergeCarts(readCart(owner), readCart(GUEST));
      writeCart(GUEST, []);
    }
    writeCart(owner, items);
    dispatch({ type: "LOAD", owner, items });
  }, [owner]);

  // Save every change, but only once the current owner's cart is loaded (never overwrite it with an empty cart).
  useEffect(() => {
    if (state.owner !== null && state.owner === owner) writeCart(state.owner, state.items);
  }, [state, owner]);

  // Keep several open tabs in sync.
  useEffect(() => {
    if (owner === null) return;
    const onStorage = (e: StorageEvent): void => {
      if (e.key === storageKey(owner)) dispatch({ type: "LOAD", owner, items: readCart(owner) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [owner]);

  const clearCart = useCallback((): void => {
    // If no cart has loaded yet, remember to empty it once it does.
    if (loadedOwner.current === null) clearBeforeLoad.current = true;
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const ready = state.owner !== null && state.owner === owner;
  // While another account's cart is still showing (just after sign-out), show nothing instead.
  const items = useMemo(() => (ready ? state.items : []), [ready, state.items]);

  const value = useMemo<CartState>(
    () => ({
      items,
      ready,
      addItem: (product) => dispatch({ type: "ADD_ITEM", product }),
      removeItem: (productId) => dispatch({ type: "REMOVE_ITEM", productId }),
      updateQuantity: (productId, quantity) => dispatch({ type: "UPDATE_QUANTITY", productId, quantity }),
      clearCart,
      totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
    }),
    [items, ready, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
