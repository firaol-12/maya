import React from "react";
import type { Metadata } from "next";
import { DollarSign, Eye, Megaphone, TrendingUp } from "lucide-react";
import { requireSeller } from "@/lib/session";
import { parseRange } from "@/lib/dashboard/range";
import { getAdClicksSeries, getCampaignStats } from "@/lib/dashboard/queries";
import { formatCompact, formatCurrency, formatCurrencyCompact, formatInteger, formatPercent, formatShortDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeSelector } from "@/components/dashboard/RangeSelector";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashCard } from "@/components/dashboard/DashCard";
import { DataTable, Td, Th } from "@/components/dashboard/DataTable";
import { AreaChart } from "@/components/dashboard/charts/AreaChart";
import { DonutChart } from "@/components/dashboard/charts/DonutChart";
import { BarList } from "@/components/dashboard/charts/BarList";

export const metadata: Metadata = { title: "Ads & attribution" };

export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const range = parseRange((await searchParams).range);
  const [campaigns, clicks] = await Promise.all([
    getCampaignStats(user.id, range.from, range.to),
    getAdClicksSeries(user.id, range.from, range.to),
  ]);

  const sum = (pick: (c: (typeof campaigns)[number]) => number): number => campaigns.reduce((a, c) => a + pick(c), 0);
  const spend = sum((c) => c.spend);
  const revenue = sum((c) => c.revenue);
  const orders = sum((c) => c.orders);
  const triedOrders = sum((c) => c.triedOrders);
  const impressions = sum((c) => c.impressions);
  const clickTotal = sum((c) => c.clicks);
  const roas = spend ? revenue / spend : 0;

  const kindRevenue = (k: "inner" | "outer"): number =>
    campaigns.filter((c) => c.kind === k).reduce((a, c) => a + c.revenue, 0);
  const kindOrders = (k: "inner" | "outer"): number =>
    campaigns.filter((c) => c.kind === k).reduce((a, c) => a + c.orders, 0);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <>
      <PageHeader
        title="Ads & attribution"
        description="Inner ads run inside Maya. Outer ads run on other platforms. Orders are attributed through each campaign's tracked link."
        action={<RangeSelector active={range.days} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ad spend" value={formatCurrency(spend)} icon={<DollarSign />} note={`last ${range.days} days`} />
        <StatCard label="Attributed revenue" value={formatCurrency(revenue)} icon={<TrendingUp />} note={`${formatInteger(orders)} orders`} />
        <StatCard label="Return on ad spend" value={`${roas.toFixed(2)}×`} icon={<Megaphone />} note="revenue ÷ spend" />
        <StatCard label="Impressions" value={formatCompact(impressions)} icon={<Eye />} note={`${formatPercent(impressions ? clickTotal / impressions : 0, 2)} click-through`} />
      </div>

      <div className="mt-6 grid gap-6">
        <DashCard title="Ad clicks per day" description="Inner and outer campaigns combined">
          <AreaChart
            data={clicks.map((d) => ({ label: formatShortDay(d.day), value: d.inner + d.outer }))}
            valueFormat="integer"
            ariaLabel="Ad clicks per day"
          />
        </DashCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <DashCard title="Inner vs outer ads" description="Attributed revenue">
          <DonutChart
            slices={[
              { label: "Inner (in Maya)", value: kindRevenue("inner"), stroke: "stroke-brand-500", dot: "bg-brand-500" },
              { label: "Outer (external)", value: kindRevenue("outer"), stroke: "stroke-amber-400", dot: "bg-amber-400" },
            ]}
            centerValue={formatCurrencyCompact(revenue)}
            centerLabel="attributed"
            formatValue={formatCurrencyCompact}
          />
          <p className="mt-4 text-xs text-neutral-500">
            {formatInteger(triedOrders)} of {formatInteger(orders)} attributed orders ({formatPercent(orders ? triedOrders / orders : 0, 0)}) came from shoppers who tried the product on first.
          </p>
        </DashCard>
        <DashCard title="Return on spend by campaign" description="Revenue per $1 spent">
          <BarList
            barClass="fill-emerald-500"
            items={campaigns
              .filter((c) => c.spend > 0)
              .map((c) => ({ label: c.name, value: c.revenue / c.spend }))
              .sort((a, b) => b.value - a.value)}
            formatValue={(n) => `${n.toFixed(2)}×`}
          />
          <p className="mt-4 text-xs text-neutral-500">
            Inner: {formatInteger(kindOrders("inner"))} orders. Outer: {formatInteger(kindOrders("outer"))} orders.
          </p>
        </DashCard>

        </div>

      <div className="mt-6">
        <DashCard title="Campaigns">
          <DataTable caption="Campaign performance">
            <thead>
              <tr>
                <Th>Campaign</Th>
                <Th align="right">Impr.</Th>
                <Th align="right">Clicks</Th>
                <Th align="right">CTR</Th>
                <Th align="right">Spend</Th>
                <Th align="right">Orders</Th>
                <Th align="right">Revenue</Th>
                <Th align="right">ROAS</Th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <Td>
                    <span className="block font-semibold">{c.name}</span>
                    <span className="flex items-center gap-2 text-xs text-neutral-500">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-semibold",
                          c.kind === "inner"
                            ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-200"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
                        )}
                      >
                        {c.kind}
                      </span>
                      {c.platform}
                    </span>
                    <code className="mt-1 block max-w-[14rem] truncate text-[11px] text-neutral-400" title={`${appUrl}/?ad=${c.code}`}>
                      ?ad={c.code}
                    </code>
                  </Td>
                  <Td align="right">{formatCompact(c.impressions)}</Td>
                  <Td align="right">{formatInteger(c.clicks)}</Td>
                  <Td align="right">{c.impressions ? formatPercent(c.clicks / c.impressions, 2) : "–"}</Td>
                  <Td align="right">{formatCurrency(c.spend)}</Td>
                  <Td align="right">{formatInteger(c.orders)}</Td>
                  <Td align="right" className="font-semibold">{formatCurrency(c.revenue)}</Td>
                  <Td align="right" className="font-semibold">{c.spend ? `${(c.revenue / c.spend).toFixed(2)}×` : "–"}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </DashCard>
      </div>
    </>
  );
}
