import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false },
};

/**
 * Shown by the service worker when a page can't load without a connection.
 * Fully static, so it can be saved when the app is installed.
 */
export default function OfflinePage(): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center gap-5 px-4 py-24 text-center">
      <Image src="/icons/icon-192.png" alt="Maya" width={88} height={88} className="rounded-[1.25rem] shadow-sm" priority />
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <WifiOff className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold">You&apos;re offline</h1>
      <p className="max-w-sm text-sm text-neutral-500">
        Maya needs a connection to load this page. Products you viewed recently and your cart are still
        available. Reconnect and try again.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600">
          Go to the shop
        </Link>
        <Link
          href="/cart"
          className="rounded-full border-2 border-brand-500 px-6 py-3 text-sm font-semibold text-brand-500 hover:bg-brand-50"
        >
          Open cart
        </Link>
      </div>
    </div>
  );
}
