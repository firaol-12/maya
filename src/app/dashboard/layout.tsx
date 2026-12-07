import React, { Suspense } from "react";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";

/** Same size as the sidebar, shown only on dynamic routes (like /dashboard/products/[id]/edit) until the URL is known. */
function SidebarPlaceholder(): React.JSX.Element {
  return (
    <aside
      aria-hidden="true"
      className="hidden lg:block lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-border lg:bg-card"
    />
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="lg:flex">
      {/* The sidebar reads the current path; Suspense lets dynamic routes render it at request time. */}
      <Suspense fallback={<SidebarPlaceholder />}>
        <DashboardSidebar />
      </Suspense>
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
    </div>
  );
}
