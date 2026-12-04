"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Megaphone, Package, PackagePlus, ScanFace, ShoppingBag, Store } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Overview", icon: BarChart3 },
  { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag },
  { href: "/dashboard/products", label: "Products", icon: Package },
  { href: "/dashboard/products/new", label: "Add product", icon: PackagePlus },
  { href: "/dashboard/try-ons", label: "Try-on insights", icon: ScanFace },
  { href: "/dashboard/ads", label: "Ads & attribution", icon: Megaphone },
] as const;

export function DashboardSidebar(): React.JSX.Element {
  const pathname = usePathname();
  // Highlight only the most specific match, so "Add product" doesn't also light up "Products".
  const activeHref = ITEMS.map((i) => i.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string): boolean => href === activeHref;

  return (
    <>
      {/* Laptop and up: fixed sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-card lg:px-4 lg:py-6">
        <p className="px-3 text-xs font-semibold uppercase tracking-widest text-neutral-400">Seller dashboard</p>
        <nav aria-label="Dashboard" className="mt-3 flex flex-col gap-1">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
                isActive(href)
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-brand-50 hover:text-brand-600 dark:text-neutral-300 dark:hover:bg-brand-500/15",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <Link
          href="/"
          className="mt-auto flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-neutral-500 transition-colors hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/15"
        >
          <Store className="size-4" aria-hidden="true" />
          Back to store
        </Link>
      </aside>

      {/* Below laptop: scrollable tab bar */}
      <nav
        aria-label="Dashboard"
        className="flex gap-2 overflow-x-auto border-b border-border bg-card px-4 py-3 lg:hidden [scrollbar-width:none]"
      >
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
              isActive(href) ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-200",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
