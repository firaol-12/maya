import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Camera, DollarSign, MousePointerClick, ShoppingBag } from "lucide-react";
import { requireSeller } from "@/lib/session";
import { parseRange } from "@/lib/dashboard/range";
import { getDailySeries, getKpis, getProductStats } from "@/lib/dashboard/queries";
import { formatCurrency, formatInteger, formatPercent, formatShortDay, percentChange } from "@/lib/format";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeSelector } from "@/components/dashboard/RangeSelector";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashCard } from "@/components/dashboard/DashCard";
import { DataTable, Td, Th } from "@/components/dashboard/DataTable";
import { AreaChart } from "@/components/dashboard/charts/AreaChart";
import { BarList } from "@/components/dashboard/charts/BarList";
import { FunnelChart } from "@/components/dashboard/charts/FunnelChart";

export const metadata: Metadata = { title: "Try-on insights" };

export default async function TryOnsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const range = parseRange((await searchParams).range);
  const [kpis, prev, series, products] = await Promise.all([
    getKpis(user.id, range.from, range.to),
    getKpis(user.id, range.prevFrom, range.from),
    getDailySeries(user.id, range.from, range.to),
    getProductStats(user.id, range.from, range.to),
  ]);

  const tryOnRate = kpis.views ? kpis.tryOns / kpis.views : 0;
  const prevTryOnRate = prev.views ? prev.tryOns / prev.views : 0;
  const afterTryOn = kpis.tryOns ? kpis.triedOrders / kpis.tryOns : 0;
  const plainOrders = kpis.orders - kpis.triedOrders;
  const plainViews = Math.max(kpis.views - kpis.tryOns, 0);
  const withoutTryOn = plainViews ? plainOrders / plainViews : 0;
  const triedAov = kpis.triedOrders ? kpis.triedRevenue / kpis.triedOrders : 0;
  const plainRevenue = kpis.revenue - kpis.triedRevenue;
  const plainAov = plainOrders ? plainRevenue / plainOrders : 0;
  const triedShare = kpis.revenue ? kpis.triedRevenue / kpis.revenue : 0;

  const ranked = [...products].sort((a, b) => b.tryOns - a.tryOns);

  return (
    <>
      <PageHeader
        title="Try-on insights"
        description="How virtual try-on turns browsing into purchases. Camera frames never leave the shopper's browser; only anonymous counts are stored."
        action={<RangeSelector active={range.days} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Try-on sessions" value={formatInteger(kpis.tryOns)} icon={<Camera />} change={percentChange(kpis.tryOns, prev.tryOns)} trend={series.map((d) => d.tryOns)} />
        <StatCard label="Try-on rate" value={formatPercent(tryOnRate)} icon={<MousePointerClick />} change={percentChange(tryOnRate, prevTryOnRate)} note="views that tried on" />
        <StatCard label="Orders after try-on" value={formatInteger(kpis.triedOrders)} icon={<ShoppingBag />} note={`${formatPercent(afterTryOn)} of try-ons`} />
        <StatCard label="Try-on revenue" value={formatCurrency(kpis.triedRevenue)} icon={<DollarSign />} note={`${formatPercent(triedShare, 0)} of total`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashCard title="Try-on sessions per day" className="xl:col-span-2">
          <AreaChart
            data={series.map((d) => ({ label: formatShortDay(d.day), value: d.tryOns }))}
            valueFormat="integer"
            ariaLabel="Try-on sessions per day"
          />
        </DashCard>
        <DashCard title="Does try-on help?" description="Purchase rate and basket size">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Purchase rate</p>
          <BarList
            items={[
              { label: "After a try-on", value: afterTryOn * 100 },
              { label: "Without a try-on", value: withoutTryOn * 100 },
            ]}
            formatValue={(n) => `${n.toFixed(1)}%`}
          />
          <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-neutral-500">Average order value</p>
          <BarList
            barClass="fill-emerald-500"
            items={[
              { label: "Tried on first", value: triedAov },
              { label: "Not tried on", value: plainAov },
            ]}
            formatValue={formatCurrency}
          />
        </DashCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashCard title="Funnel" description="Product views to orders">
          <FunnelChart
            steps={[
              { label: "Product views", value: kpis.views },
              { label: "Virtual try-ons", value: kpis.tryOns },
              { label: "Added to cart", value: kpis.addToCart },
              { label: "Orders", value: kpis.orders },
            ]}
          />
        </DashCard>
        <DashCard title="Most tried-on products" className="xl:col-span-2">
          <DataTable caption="Try-on performance by product">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th align="right">Try-ons</Th>
                <Th align="right">Try-on rate</Th>
                <Th align="right">Orders after try-on</Th>
                <Th align="right">Try-on → order</Th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Image src={p.imageUrl} alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg bg-brand-50 object-contain dark:bg-neutral-800" />
                      <span className="font-semibold">{p.name}</span>
                    </span>
                  </Td>
                  <Td align="right">{formatInteger(p.tryOns)}</Td>
                  <Td align="right">{p.views ? formatPercent(p.tryOns / p.views) : "–"}</Td>
                  <Td align="right">{formatInteger(p.triedOrders)}</Td>
                  <Td align="right" className="font-semibold">{p.tryOns ? formatPercent(p.triedOrders / p.tryOns) : "–"}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </DashCard>
      </div>
    </>
  );
}
