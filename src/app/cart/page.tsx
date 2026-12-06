import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Cart",
};

export default function CartPage(): React.JSX.Element {
  // CartView reads ?checkout=canceled, which needs a Suspense boundary.
  return (
    <Suspense>
      <CartView />
    </Suspense>
  );
}
