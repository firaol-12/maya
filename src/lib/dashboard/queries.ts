import { db } from "@/lib/db";
import type { OrderStatus } from "@/generated/prisma/client";
import type { ProductType } from "@/types/product";
import { resolveProductType } from "@/lib/product-type";
import type { ProductCategory } from "@/types/product";

const DAY_MS = 86_400_000;

export interface Kpis {
  revenue: number;
  orders: number;
  units: number;
  triedOrders: number;
  triedRevenue: number;
  views: number;
  tryOns: number;
  addToCart: number;
}

export interface DayPoint {
  day: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
  tryOns: number;
  views: number;
}

export interface ProductStat {
  id: string;
  slug: string;
  name: string;
  type: ProductType;
  category: string;
  imageUrl: string;
  price: number;
  stock: number;
  units: number;
  revenue: number;
  orders: number;
  triedOrders: number;
  views: number;
  tryOns: number;
  carts: number;
}

export interface CampaignStat {
  id: string;
  name: string;
  kind: "inner" | "outer";
  platform: string;
  code: string;
  impressions: number;
  clicks: number;
  spend: number;
  orders: number;
  triedOrders: number;
  revenue: number;
}

export interface OrderRow {
  id: string;
  number: number;
  buyerName: string;
  status: OrderStatus;
  triedOn: boolean;
  campaign: { name: string; kind: "inner" | "outer" } | null;
  createdAt: Date;
  sellerTotal: number;
  items: { name: string; imageUrl: string; quantity: number; unitPrice: number }[];
}

export async function getKpis(sellerId: string, from: Date, to: Date): Promise<Kpis> {
  const [sales, events] = await Promise.all([
    db.$queryRaw<
      { revenue: number; orders: number; units: number; tried_orders: number; tried_revenue: number }[]
    >`
      SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)::float AS revenue,
             COUNT(DISTINCT o.id)::int AS orders,
             COALESCE(SUM(oi.quantity), 0)::int AS units,
             COUNT(DISTINCT o.id) FILTER (WHERE o.tried_on)::int AS tried_orders,
             COALESCE(SUM(oi.quantity * oi.unit_price) FILTER (WHERE o.tried_on), 0)::float AS tried_revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      WHERE p.seller_id = ${sellerId}
        AND o.created_at >= ${from} AND o.created_at < ${to}
        AND o.status::text NOT IN ('cancelled','refunded')`,
    db.$queryRaw<{ type: string; count: number }[]>`
      SELECT e.type::text AS type, COUNT(*)::int AS count
      FROM product_events e
      JOIN products p ON p.id = e.product_id
      WHERE p.seller_id = ${sellerId}
        AND e.created_at >= ${from} AND e.created_at < ${to}
      GROUP BY e.type`,
  ]);
  const s = sales[0];
  const count = (t: string): number => events.find((e) => e.type === t)?.count ?? 0;
  return {
    revenue: s?.revenue ?? 0,
    orders: s?.orders ?? 0,
    units: s?.units ?? 0,
    triedOrders: s?.tried_orders ?? 0,
    triedRevenue: s?.tried_revenue ?? 0,
    views: count("view"),
    tryOns: count("try_on"),
    addToCart: count("add_to_cart"),
  };
}

export async function getDailySeries(sellerId: string, from: Date, to: Date): Promise<DayPoint[]> {
  const [sales, events] = await Promise.all([
    db.$queryRaw<{ day: string; revenue: number; orders: number }[]>`
      SELECT to_char(date_trunc('day', o.created_at), 'YYYY-MM-DD') AS day,
             SUM(oi.quantity * oi.unit_price)::float AS revenue,
             COUNT(DISTINCT o.id)::int AS orders
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      WHERE p.seller_id = ${sellerId}
        AND o.created_at >= ${from} AND o.created_at < ${to}
        AND o.status::text NOT IN ('cancelled','refunded')
      GROUP BY 1`,
    db.$queryRaw<{ day: string; try_ons: number; views: number }[]>`
      SELECT to_char(date_trunc('day', e.created_at), 'YYYY-MM-DD') AS day,
             COUNT(*) FILTER (WHERE e.type = 'try_on')::int AS try_ons,
             COUNT(*) FILTER (WHERE e.type = 'view')::int AS views
      FROM product_events e
      JOIN products p ON p.id = e.product_id
      WHERE p.seller_id = ${sellerId}
        AND e.created_at >= ${from} AND e.created_at < ${to}
      GROUP BY 1`,
  ]);
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);
  const result: DayPoint[] = [];
  for (let i = 0; i < days; i++) {
    const key = new Date(from.getTime() + i * DAY_MS).toISOString().slice(0, 10);
    const sale = sales.find((r) => r.day === key);
    const ev = events.find((r) => r.day === key);
    result.push({
      day: key,
      revenue: sale?.revenue ?? 0,
      orders: sale?.orders ?? 0,
      tryOns: ev?.try_ons ?? 0,
      views: ev?.views ?? 0,
    });
  }
  return result;
}

export async function getProductStats(sellerId: string, from: Date, to: Date): Promise<ProductStat[]> {
  const rows = await db.$queryRaw<
    {
      id: string; slug: string; name: string; type: string; category: string; image_url: string;
      price: number; stock: number; units: number; revenue: number; orders: number;
      tried_orders: number; views: number; try_ons: number; carts: number;
    }[]
  >`
    SELECT p.id, p.slug, p.name, p.type, p.category, p.image_url, p.price::float AS price, p.stock,
           COALESCE(s.units, 0)::int AS units, COALESCE(s.revenue, 0)::float AS revenue,
           COALESCE(s.orders, 0)::int AS orders, COALESCE(s.tried_orders, 0)::int AS tried_orders,
           COALESCE(e.views, 0)::int AS views, COALESCE(e.try_ons, 0)::int AS try_ons,
           COALESCE(e.carts, 0)::int AS carts
    FROM products p
    LEFT JOIN (
      SELECT oi.product_id,
             SUM(oi.quantity) AS units,
             SUM(oi.quantity * oi.unit_price) AS revenue,
             COUNT(DISTINCT o.id) AS orders,
             COUNT(DISTINCT o.id) FILTER (WHERE o.tried_on) AS tried_orders
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.created_at >= ${from} AND o.created_at < ${to}
        AND o.status::text NOT IN ('cancelled','refunded')
      GROUP BY oi.product_id
    ) s ON s.product_id = p.id
    LEFT JOIN (
      SELECT product_id,
             COUNT(*) FILTER (WHERE type = 'view') AS views,
             COUNT(*) FILTER (WHERE type = 'try_on') AS try_ons,
             COUNT(*) FILTER (WHERE type = 'add_to_cart') AS carts
      FROM product_events
      WHERE created_at >= ${from} AND created_at < ${to}
      GROUP BY product_id
    ) e ON e.product_id = p.id
    WHERE p.seller_id = ${sellerId}
    ORDER BY revenue DESC, p.name ASC`;
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    type: resolveProductType({ type: r.type, category: r.category as ProductCategory }),
    category: r.category,
    imageUrl: r.image_url,
    price: r.price,
    stock: r.stock,
    units: r.units,
    revenue: r.revenue,
    orders: r.orders,
    triedOrders: r.tried_orders,
    views: r.views,
    tryOns: r.try_ons,
    carts: r.carts,
  }));
}

export async function getStatusCounts(
  sellerId: string,
  from?: Date,
  to?: Date,
): Promise<Record<OrderStatus, number>> {
  const groups = await db.order.groupBy({
    by: ["status"],
    where: {
      items: { some: { product: { sellerId } } },
      ...(from && to ? { createdAt: { gte: from, lt: to } } : {}),
    },
    _count: { _all: true },
  });
  const result: Record<OrderStatus, number> = {
    pending: 0, paid: 0, shipped: 0, delivered: 0, cancelled: 0, refunded: 0,
  };
  for (const g of groups) result[g.status] = g._count._all;
  return result;
}

export async function getOrders(
  sellerId: string,
  options: { limit: number; status?: OrderStatus; from?: Date; to?: Date },
): Promise<OrderRow[]> {
  const rows = await db.order.findMany({
    where: {
      items: { some: { product: { sellerId } } },
      ...(options.status ? { status: options.status } : {}),
      ...(options.from && options.to ? { createdAt: { gte: options.from, lt: options.to } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: options.limit,
    include: {
      campaign: { select: { name: true, kind: true } },
      items: {
        where: { product: { sellerId } },
        include: { product: { select: { name: true, imageUrl: true } } },
      },
    },
  });
  return rows.map((o) => {
    const items = o.items.map((i) => ({
      name: i.product.name,
      imageUrl: i.product.imageUrl,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
    }));
    return {
      id: o.id,
      number: o.number,
      buyerName: o.buyerName,
      status: o.status,
      triedOn: o.triedOn,
      campaign: o.campaign ? { name: o.campaign.name, kind: o.campaign.kind } : null,
      createdAt: o.createdAt,
      sellerTotal: items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0),
      items,
    };
  });
}

export async function getCampaignStats(sellerId: string, from: Date, to: Date): Promise<CampaignStat[]> {
  const rows = await db.$queryRaw<
    {
      id: string; name: string; kind: string; platform: string; code: string;
      impressions: number; clicks: number; spend: number;
      orders: number; tried_orders: number; revenue: number;
    }[]
  >`
    SELECT c.id, c.name, c.kind::text AS kind, c.platform, c.code,
           COALESCE(d.impressions, 0)::int AS impressions, COALESCE(d.clicks, 0)::int AS clicks,
           COALESCE(d.spend, 0)::float AS spend,
           COALESCE(o.orders, 0)::int AS orders, COALESCE(o.tried_orders, 0)::int AS tried_orders,
           COALESCE(o.revenue, 0)::float AS revenue
    FROM ad_campaigns c
    LEFT JOIN (
      SELECT campaign_id, SUM(impressions) AS impressions, SUM(clicks) AS clicks, SUM(spend) AS spend
      FROM ad_daily_stats
      WHERE date >= ${from}::date AND date < ${to}::date
      GROUP BY campaign_id
    ) d ON d.campaign_id = c.id
    LEFT JOIN (
      SELECT o.campaign_id,
             COUNT(DISTINCT o.id) AS orders,
             COUNT(DISTINCT o.id) FILTER (WHERE o.tried_on) AS tried_orders,
             SUM(oi.quantity * oi.unit_price) AS revenue
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.id
      JOIN products p ON p.id = oi.product_id
      WHERE p.seller_id = ${sellerId}
        AND o.campaign_id IS NOT NULL
        AND o.created_at >= ${from} AND o.created_at < ${to}
        AND o.status::text NOT IN ('cancelled','refunded')
      GROUP BY o.campaign_id
    ) o ON o.campaign_id = c.id
    WHERE c.seller_id = ${sellerId}
    ORDER BY revenue DESC`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind === "inner" ? "inner" : "outer",
    platform: r.platform,
    code: r.code,
    impressions: r.impressions,
    clicks: r.clicks,
    spend: r.spend,
    orders: r.orders,
    triedOrders: r.tried_orders,
    revenue: r.revenue,
  }));
}

export async function getAdClicksSeries(
  sellerId: string,
  from: Date,
  to: Date,
): Promise<{ day: string; inner: number; outer: number }[]> {
  const rows = await db.$queryRaw<{ day: string; kind: string; clicks: number }[]>`
    SELECT to_char(s.date, 'YYYY-MM-DD') AS day, c.kind::text AS kind, SUM(s.clicks)::int AS clicks
    FROM ad_daily_stats s
    JOIN ad_campaigns c ON c.id = s.campaign_id
    WHERE c.seller_id = ${sellerId} AND s.date >= ${from}::date AND s.date < ${to}::date
    GROUP BY 1, 2`;
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);
  return Array.from({ length: days }, (_, i) => {
    const key = new Date(from.getTime() + i * DAY_MS).toISOString().slice(0, 10);
    return {
      day: key,
      inner: rows.find((r) => r.day === key && r.kind === "inner")?.clicks ?? 0,
      outer: rows.find((r) => r.day === key && r.kind === "outer")?.clicks ?? 0,
    };
  });
}
