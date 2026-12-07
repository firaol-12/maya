import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Boxes, CircleCheck, DollarSign, Package, Plus, TriangleAlert } from "lucide-react";
import { requireSeller } from "@/lib/session";
import { parseRange } from "@/lib/dashboard/range";
import { getProductStats } from "@/lib/dashboard/queries";
import { formatCurrency, formatInteger, formatPercent } from "@/lib/format";
import { PRODUCT_TYPES } from "@/constants";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeSelector } from "@/components/dashboard/RangeSelector";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashCard } from "@/components/dashboard/DashCard";
import { DataTable, Td, Th } from "@/components/dashboard/DataTable";
import { BarList } from "@/components/dashboard/charts/BarList";
import { CleanUpUploadsButton } from "@/components/dashboard/CleanUpUploadsButton";
import { ProductRowActions } from "@/components/dashboard/ProductRowActions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Products" };

function StockBadge({ stock }: { stock: number }): React.JSX.Element {
  const tone =
    stock === 0
      ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
      : stock <= 5
        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300";
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", tone)}>
      {stock === 0 ? "Out of stock" : `${stock} in stock`}
    </span>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; created?: string; updated?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const params = await searchParams;
  const range = parseRange(params.range);
  const created = params.created;
  const updated = params.updated;
  const products = await getProductStats(user.id, range.from, range.to);

  const typeLabel = (v: string): string => PRODUCT_TYPES.find((t) => t.value === v)?.label ?? v;
  const units = products.reduce((a, p) => a + p.units, 0);
  const stockValue = products.reduce((a, p) => a + p.stock * p.price, 0);
  const low = products.filter((p) => p.stock <= 5).length;

  const byType = PRODUCT_TYPES.map((t) => ({
    label: t.label,
    value: products.filter((p) => p.type === t.value).reduce((a, p) => a + p.revenue, 0),
  })).filter((t) => t.value > 0);

  return (
    <>
      <PageHeader
        title="Products"
        description="Sales, attention and stock for every item in your catalog."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <RangeSelector active={range.days} />
            <CleanUpUploadsButton />
            <Button asChild>
              <Link href="/dashboard/products/new">
                <Plus />
                Add product
              </Link>
            </Button>
          </div>
        }
      />
      {updated && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <CircleCheck className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
          <span className="font-semibold">Your changes are saved and live in the shop.</span>
          <Link href={`/products/${encodeURIComponent(updated)}`} className="font-semibold text-brand-600 underline underline-offset-4">
            View product page
          </Link>
        </div>
      )}
      {created && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <CircleCheck className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
          <span className="font-semibold">Your product is live in the shop.</span>
          <Link href={`/products/${encodeURIComponent(created)}`} className="font-semibold text-brand-600 underline underline-offset-4">
            View product page
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={formatInteger(products.length)} icon={<Package />} />
        <StatCard label="Units sold" value={formatInteger(units)} icon={<Boxes />} note={`last ${range.days} days`} />
        <StatCard label="Inventory value" value={formatCurrency(stockValue)} icon={<DollarSign />} note="at retail price" />
        <StatCard label="Needs restock" value={formatInteger(low)} icon={<TriangleAlert />} note="5 units or fewer" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <DashCard title="Revenue by type" description="Glasses, hats, necklaces and earrings">
          {byType.length ? (
            <BarList items={byType} formatValue={formatCurrency} />
          ) : (
            <p className="text-sm text-neutral-500">No sales in this period.</p>
          )}
        </DashCard>

        <DashCard title="Stock health" description="How many products need attention">
          <BarList
            barClass="fill-emerald-500"
            items={[
              { label: "Well stocked (6+)", value: products.filter((p) => p.stock > 5).length },
              { label: "Low (1-5)", value: products.filter((p) => p.stock > 0 && p.stock <= 5).length },
              { label: "Out of stock", value: products.filter((p) => p.stock === 0).length },
            ]}
            formatValue={(n) => `${n} products`}
          />
        </DashCard>
      </div>

      <div className="mt-6">
        <DashCard title="All products">
          <DataTable caption="Product performance">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Stock</Th>
                <Th align="right">Price</Th>
                <Th align="right">Sold</Th>
                <Th align="right">Revenue</Th>
                <Th align="right">Views</Th>
                <Th align="right">Try-ons</Th>
                <Th align="right">Conv.</Th>
                <Th align="right"><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <Link href={`/products/${p.slug}`} className="flex items-center gap-3 hover:text-brand-500">
                      <Image src={p.imageUrl} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg bg-brand-50 object-cover dark:bg-neutral-800" />
                      <span>
                        <span className="block font-semibold">{p.name}</span>
                        <span className="block text-xs capitalize text-neutral-500">{typeLabel(p.type)} · {p.category.replace("-", " ")}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td><StockBadge stock={p.stock} /></Td>
                  <Td align="right">{formatCurrency(p.price)}</Td>
                  <Td align="right">{formatInteger(p.units)}</Td>
                  <Td align="right" className="font-semibold">{formatCurrency(p.revenue)}</Td>
                  <Td align="right">{formatInteger(p.views)}</Td>
                  <Td align="right">{formatInteger(p.tryOns)}</Td>
                  <Td align="right">{p.views ? formatPercent(p.orders / p.views) : "–"}</Td>
                  <Td align="right">
                    <ProductRowActions productId={p.id} productName={p.name} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </DashCard>
      </div>
    </>
  );
}
