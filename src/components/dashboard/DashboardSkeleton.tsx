import React from "react";

export function DashboardSkeleton(): React.JSX.Element {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading dashboard">
      <div className="mb-6 h-8 w-56 rounded-full bg-brand-50 dark:bg-neutral-800" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-36 rounded-2xl bg-brand-50 dark:bg-neutral-800" />
        ))}
      </div>
      <div className="mt-6 h-72 rounded-2xl bg-brand-50 dark:bg-neutral-800" />
    </div>
  );
}
