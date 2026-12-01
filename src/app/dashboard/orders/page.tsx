import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";
import type { OrderStatus } from "@/generated/prisma/client";
import { requireSeller } from "@/lib/session";
import { parseRange } from "@/lib/dashboard/range";
import { getKpis, getOrders, getStatusCounts } from "@/lib/dashboard/queries";
import { formatCurrency, formatDate, formatInteger, orderNumber, percentChange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeSelector } from "@/components/dashboard/RangeSelector";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashCard } from "@/components/dashboard/DashCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DataTable, Td, Th } from "@/components/dashboard/DataTable";
import { DollarSign, ReceiptText, ShoppingBag, Truck } from "lucide-react";

export const metadata: Metadata = { title: "Orders" };

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled", "refunded"];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; status?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const params = await searchParams;
  const range = parseRange(params.range);
  const status = STATUSES.find((s) => s === params.status);

  const [kpis, prev, counts, orders] = await Promise.all([
    getKpis(user.id, range.from, range.to),
    getKpis(user.id, range.prevFrom, range.from),
    getStatusCounts(user.id, range.from, range.to),
    getOrders(user.id, { limit: 100, status, from: range.from, to: range.to }),
  ]);
  const aov = kpis.orders ? kpis.revenue / kpis.orders : 0;
  const prevAov = prev.orders ? prev.revenue / prev.orders : 0;
  const toFulfil = counts.pending + counts.paid;
  const total = STATUSES.reduce((a, s) => a + counts[s], 0);

  const href = (s?: OrderStatus): string => {
    const q = new URLSearchParams({ range: String(range.days) });
    if (s) q.set("status", s);
    return `?${q.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description={`Every order that includes your products, last ${range.days} days.`}
        action={<RangeSelector active={range.days} params={status ? { status } : {}} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders" value={formatInteger(kpis.orders)} icon={<ShoppingBag />} change={percentChange(kpis.orders, prev.orders)} note="excl. cancelled" />
        <StatCard label="Revenue" value={formatCurrency(kpis.revenue)} icon={<DollarSign />} change={percentChange(kpis.revenue, prev.revenue)} />
        <StatCard label="Average order" value={formatCurrency(aov)} icon={<ReceiptText />} change={percentChange(aov, prevAov)} />
        <StatCard label="To fulfil" value={formatInteger(toFulfil)} icon={<Truck />} note="pending + paid" />
      </div>

      <DashCard className="mt-6">
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {[{ label: "All", value: undefined, n: total }, ...STATUSES.map((s) => ({ label: s, value: s, n: counts[s] }))].map((f) => (
            <Link
              key={f.label}
              href={href(f.value)}
              aria-current={f.value === status ? "true" : undefined}
              className={cn(
                "rounded-full border-2 px-3.5 py-1 text-xs font-semibold capitalize transition-colors",
                f.value === status
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-brand-200 text-brand-500 hover:bg-brand-50 dark:border-border dark:text-brand-300 dark:hover:bg-brand-500/15",
              )}
            >
              {f.label} <span className="opacity-70">{f.n}</span>
            </Link>
          ))}
        </div>

        {orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-500">No orders match this filter.</p>
        ) : (
          <DataTable caption="Orders">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Date</Th>
                <Th>Customer</Th>
                <Th>Items</Th>
                <Th>Source</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <Td className="font-semibold">{orderNumber(o.number)}</Td>
                  <Td className="whitespace-nowrap text-neutral-500">{formatDate(o.createdAt)}</Td>
                  <Td>{o.buyerName}</Td>
                  <Td className="max-w-[16rem]">
                    <p className="truncate">
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    {o.triedOn && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-brand-500">
                        <Camera className="size-3" aria-hidden="true" /> Tried on first
                      </span>
                    )}
                  </Td>
                  <Td className="text-neutral-500">
                    {o.campaign ? `${o.campaign.name} (${o.campaign.kind})` : "Direct"}
                  </Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td align="right" className="font-semibold">{formatCurrency(o.sellerTotal)}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
        {orders.length === 100 && (
          <p className="mt-3 text-center text-xs text-neutral-400">Showing the latest 100 orders.</p>
        )}
      </DashCard>
    </>
  );
}
