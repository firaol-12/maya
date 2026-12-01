import React from "react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/generated/prisma/client";

const STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  paid: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  shipped: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  delivered: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  cancelled: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
  refunded: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

export function StatusBadge({ status }: { status: OrderStatus }): React.JSX.Element {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", STYLES[status])}>
      {status}
    </span>
  );
}
