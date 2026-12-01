import React from "react";
import { cn } from "@/lib/utils";

export function DataTable({ children, caption }: { children: React.ReactNode; caption: string }): React.JSX.Element {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, align = "left", className }: { children?: React.ReactNode; align?: "left" | "right"; className?: string }): React.JSX.Element {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-border px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-neutral-500",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, align = "left", className }: { children?: React.ReactNode; align?: "left" | "right"; className?: string }): React.JSX.Element {
  return (
    <td className={cn("border-b border-border/60 px-3 py-3 align-middle tabular-nums", align === "right" && "text-right", className)}>
      {children}
    </td>
  );
}
