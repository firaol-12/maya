"use client";
import { useEffect } from "react";
import { useCart } from "@/hooks/use-cart";

/** Empties the cart once, after a confirmed payment. Renders nothing. */
export function ClearCartOnMount(): null {
  const { clearCart } = useCart();
  useEffect(() => {
    clearCart();
    // Run once on mount; clearCart changes identity whenever the cart changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
