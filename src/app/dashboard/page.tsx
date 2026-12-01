import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Camera, DollarSign, Package, Percent, ReceiptText, ShoppingBag, TriangleAlert } from "lucide-react";
import { requireSeller } from "@/lib/session";
import { parseRange } from "@/lib/dashboard/range";
import {
  getDailySeries,
  getKpis,
  getOrders,
  getProductStats,
  getStatusCounts,
} from "@/lib/dashboard/queries";
import { PRODUCT_TYPES } from "@/constants";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  formatInteger,
  formatPercent,
  formatShortDay,
  orderNumber,
  percentChange,
} from "@/lib/format";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeSelector } from "@/components/dashboard/RangeSelector";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashCard } from "@/components/dashboard/DashCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DataTable, Td, Th } from "@/components/dashboard/DataTable";
import { AreaChart } from "@/components/dashboard/charts/AreaChart";
import { BarList } from "@/components/dashboard/charts/BarList";
import { DonutChart, type DonutSlice } from "@/components/dashboard/charts/DonutChart";
import { FunnelChart } from "@/components/dashboard/charts/FunnelChart";

export const metadata: Metadata = { title: "Dashboard overview" };

const STATUS_STYLE: Record<string, { stroke: string; dot: string }> = {
  pending: { stroke: "stroke-amber-400", dot: "bg-amber-400" },
  paid: { stroke: "stroke-sky-400", dot: "bg-sky-400" },
  shipped: { stroke: "stroke-violet-500", dot: "bg-violet-500" },
  delivered: { stroke: "stroke-emerald-500", dot: "bg-emerald-500" },
  cancelled: { stroke: "stroke-neutral-400", dot: "bg-neutral-400" },
  refunded: { stroke: "stroke-rose-400", dot: "bg-rose-400" },
};

const TYPE_STYLE = [
  { stroke: "stroke-brand-500", dot: "bg-brand-500" },
  { stroke: "stroke-amber-400", dot: "bg-amber-400" },
  { stroke: "stroke-emerald-500", dot: "bg-emerald-500" },
  { stroke: "stroke-violet-500", dot: "bg-violet-500" },
];

export default async function DashboardOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const range = parseRange((await searchParams).range);

  const [kpis, prev, series, products, statuses, recent] = await Promise.all([
    getKpis(user.id, range.from, range.to),
    getKpis(user.id, range.prevFrom, range.from),
    getDailySeries(user.id, range.from, range.to),
    getProductStats(user.id, range.from, range.to),
    getStatusCounts(user.id, range.from, range.to),
    getOrders(user.id, { limit: 6 }),
  ]);

  const aov = kpis.orders ? kpis.revenue / kpis.orders : 0;
  const prevAov = prev.orders ? prev.revenue / prev.orders : 0;
  const conversion = kpis.views ? kpis.orders / kpis.views : 0;
  const prevConversion = prev.views ? prev.orders / prev.views : 0;
  const tail = (pick: (d: (typeof series)[number]) => number): number[] => series.map(pick);

  const typeSlices: DonutSlice[] = PRODUCT_TYPES.map((t, i) => ({
    label: t.label,
    value: products.filter((p) => p.type === t.value).reduce((a, p) => a + p.revenue, 0),
    ...TYPE_STYLE[i % TYPE_STYLE.length],
  })).filter((s) => s.value > 0);

  const statusSlices: DonutSlice[] = (Object.keys(statuses) as (keyof typeof statuses)[]).map((k) => ({
    label: k,
    value: statuses[k],
    ...STATUS_STYLE[k],
  }));
  const totalOrders = statusSlices.reduce((a, s) => a + s.value, 0);

  const lowStock = products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description={`Here is how your shop performed over the last ${range.days} days.`}
        action={<RangeSelector active={range.days} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Revenue"
          value={formatCurrency(kpis.revenue)}
          icon={<DollarSign />}
          change={percentChange(kpis.revenue, prev.revenue)}
          trend={tail((d) => d.revenue)}
        />
        <StatCard
          label="Orders"
          value={formatInteger(kpis.orders)}
          icon={<ShoppingBag />}
          change={percentChange(kpis.orders, prev.orders)}
          trend={tail((d) => d.orders)}
        />
        <StatCard
          label="Average order value"
          value={formatCurrency(aov)}
          icon={<ReceiptText />}
          change={percentChange(aov, prevAov)}
        />
        <StatCard
          label="Units sold"
          value={formatInteger(kpis.units)}
          icon={<Package />}
          change={percentChange(kpis.units, prev.units)}
        />
        <StatCard
          label="Virtual try-ons"
          value={formatInteger(kpis.tryOns)}
          icon={<Camera />}
          change={percentChange(kpis.tryOns, prev.tryOns)}
          trend={tail((d) => d.tryOns)}
        />
        <StatCard
          label="Conversion rate"
          value={formatPercent(conversion)}
          icon={<Percent />}
          change={percentChange(conversion, prevConversion)}
          note="orders ÷ product views"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashCard title="Revenue" description="Daily revenue from your products" className="xl:col-span-2">
          <AreaChart
            data={series.map((d) => ({ label: formatShortDay(d.day), value: d.revenue }))}
            valueFormat="currency"
            ariaLabel={`Daily revenue over the last ${range.days} days`}
          />
        </DashCard>
        <DashCard title="Orders by status" description="How orders are moving">
          <DonutChart slices={statusSlices} centerValue={formatInteger(totalOrders)} centerLabel="orders" />
        </DashCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <DashCard title="Top products" description="By revenue">
          <BarList
            items={products
              .filter((p) => p.revenue > 0)
              .slice(0, 5)
              .map((p) => ({ label: p.name, value: p.revenue, hint: `${p.units} sold` }))}
            formatValue={formatCurrency}
          />
        </DashCard>
        <DashCard title="Sales by product type" description="Share of revenue">
          {typeSlices.length > 0 ? (
            <DonutChart
              slices={typeSlices}
              centerValue={formatCurrencyCompact(typeSlices.reduce((a, s) => a + s.value, 0))}
              centerLabel="revenue"
              formatValue={formatCurrencyCompact}
            />
          ) : (
            <p className="text-sm text-neutral-500">No sales in this period.</p>
          )}
        </DashCard>
        <DashCard title="Shopper funnel" description="From first look to purchase" className="lg:col-span-2 xl:col-span-1">
          <FunnelChart
            steps={[
              { label: "Product views", value: kpis.views },
              { label: "Virtual try-ons", value: kpis.tryOns },
              { label: "Added to cart", value: kpis.addToCart },
              { label: "Orders", value: kpis.orders },
            ]}
          />
        </DashCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashCard
          title="Recent orders"
          className="xl:col-span-2"
          action={
            <Link href="/dashboard/orders" className="text-xs font-semibold text-brand-500 hover:underline">
              View all
            </Link>
          }
        >
          <DataTable caption="Most recent orders">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <Td className="font-semibold">{orderNumber(o.number)}</Td>
                  <Td>{o.buyerName}</Td>
                  <Td className="text-neutral-500">{formatDate(o.createdAt)}</Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td align="right" className="font-semibold">{formatCurrency(o.sellerTotal)}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </DashCard>

        <DashCard
          title="Low stock"
          description="Five units or fewer"
          action={lowStock.length > 0 ? <TriangleAlert className="size-4 text-amber-500" aria-hidden="true" /> : undefined}
        >
          {lowStock.length === 0 ? (
            <p className="text-sm text-neutral-500">Every product is well stocked.</p>
          ) : (
            <ul className="grid gap-3">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Image src={p.imageUrl} alt="" width={40} height={40} className="size-10 rounded-lg bg-brand-50 object-contain dark:bg-neutral-800" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-neutral-500">{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</p>
                  </div>
                  <Link href="/dashboard/products" className="text-xs font-semibold text-brand-500 hover:underline">
                    Manage
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashCard>
      </div>
    </>
  );
}
