/**
 * Fills a seller account with ~90 days of demo orders, events and ad data.
 * Usage: npm run db:seed:demo -- seller@example.com
 * (omit the email to use the first seller account). Safe to re-run.
 */
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma, type AdCampaign } from "../src/generated/prisma/client";

config({ path: ".env.local" });

const DAYS = 90;
const DAY_MS = 86_400_000;

// Small deterministic PRNG so repeated runs look the same.
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const between = (min: number, max: number): number => min + rand() * (max - min);
const int = (min: number, max: number): number => Math.floor(between(min, max + 1));
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)];

const BUYERS = [
  "Amina K.", "Daniel M.", "Sara T.", "Yonas B.", "Liya G.", "Noah W.", "Emma R.", "Kebede A.",
  "Hanna S.", "Lucas P.", "Mia C.", "Abel D.", "Zoe H.", "Samuel F.", "Ruth E.", "Omar N.",
];

const CAMPAIGNS = [
  { name: "Homepage Banner", kind: "inner", platform: "Maya Home", reach: 900, ctr: 0.05, cost: 0.05 },
  { name: "Try-On Spotlight", kind: "inner", platform: "Maya Try-On Feed", reach: 600, ctr: 0.07, cost: 0.06 },
  { name: "Spring Reel", kind: "outer", platform: "Instagram", reach: 2200, ctr: 0.021, cost: 0.32 },
  { name: "Shopping Ads", kind: "outer", platform: "Google Ads", reach: 1600, ctr: 0.034, cost: 0.45 },
  { name: "Creator Collab", kind: "outer", platform: "TikTok", reach: 2800, ctr: 0.016, cost: 0.28 },
  { name: "Retargeting", kind: "outer", platform: "Facebook", reach: 1100, ctr: 0.028, cost: 0.34 },
] as const;

function statusFor(ageDays: number): "pending" | "paid" | "shipped" | "delivered" | "cancelled" | "refunded" {
  const r = rand();
  if (r < 0.04) return "cancelled";
  if (r < 0.07) return "refunded";
  if (ageDays > 10) return "delivered";
  if (ageDays > 5) return r < 0.5 ? "delivered" : "shipped";
  if (ageDays > 2) return r < 0.5 ? "shipped" : "paid";
  return r < 0.5 ? "pending" : "paid";
}

async function main(): Promise<void> {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  const email = process.argv[2];
  const seller = await db.user.findFirst({
    where: email ? { email } : { role: "seller" },
  });
  if (!seller) {
    throw new Error(
      "No seller found. Sign up as a seller in the app first, then run: npm run db:seed:demo -- you@example.com",
    );
  }
  if (seller.role !== "seller") {
    await db.user.update({ where: { id: seller.id }, data: { role: "seller" } });
  }
  console.log(`Seeding demo data for ${seller.email}`);

  // Claim unowned products and give them stock.
  // (also takes over products held by throwaway @maya.test demo accounts)
  await db.product.updateMany({
    where: { OR: [{ sellerId: null }, { seller: { email: { endsWith: "@maya.test" } } }] },
    data: { sellerId: seller.id },
  });
  const products = await db.product.findMany({ where: { sellerId: seller.id } });
  if (products.length === 0) throw new Error("No products. Run: npm run db:seed");
  for (const [i, p] of products.entries()) {
    const stock = i === 1 ? 0 : i === 3 ? 3 : i === 6 ? 5 : int(12, 80);
    await db.product.update({ where: { id: p.id }, data: { stock } });
  }
  const weights = products.map(() => between(0.5, 2));

  // Clear earlier demo data for this seller.
  const ids = products.map((p) => p.id);
  await db.order.deleteMany({ where: { items: { some: { productId: { in: ids } } } } });
  await db.productEvent.deleteMany({ where: { productId: { in: ids } } });
  await db.adCampaign.deleteMany({ where: { sellerId: seller.id } });

  const campaigns: ((typeof CAMPAIGNS)[number] & { row: AdCampaign })[] = [];
  for (const c of CAMPAIGNS) {
    campaigns.push({
      ...c,
      row: await db.adCampaign.create({
        data: {
          sellerId: seller.id,
          name: c.name,
          kind: c.kind,
          platform: c.platform,
          code: `${c.platform.toLowerCase().replace(/[^a-z]+/g, "-")}-${c.name.toLowerCase().replace(/[^a-z]+/g, "-")}-${seller.id.slice(0, 4)}`,
        },
      }),
    });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const events: Prisma.ProductEventCreateManyInput[] = [];
  const stats: Prisma.AdDailyStatCreateManyInput[] = [];
  let orderCount = 0;

  for (let d = DAYS - 1; d >= 0; d--) {
    const day = new Date(today.getTime() - d * DAY_MS);
    const growth = 0.7 + (0.55 * (DAYS - d)) / DAYS;
    const weekday = day.getUTCDay();
    const weekend = weekday === 0 || weekday === 6 ? 1.25 : 1;
    const trend = growth * weekend;
    const at = (): Date => new Date(day.getTime() + int(7, 23) * 3_600_000 + int(0, 59) * 60_000);

    // Ad stats
    for (const c of campaigns) {
      const impressions = Math.round(c.reach * trend * between(0.7, 1.3));
      const clicks = Math.round(impressions * c.ctr * between(0.7, 1.3));
      stats.push({
        campaignId: c.row.id,
        date: day,
        impressions,
        clicks,
        spend: new Prisma.Decimal((clicks * c.cost * between(0.8, 1.2)).toFixed(2)),
      });
    }

    // Product events
    for (const [i, p] of products.entries()) {
      const views = Math.round(between(8, 24) * weights[i] * trend);
      const tryOns = Math.round(views * between(0.22, 0.42));
      const carts = Math.round(views * between(0.06, 0.12) + tryOns * 0.1);
      const add = (type: "view" | "try_on" | "add_to_cart", n: number): void => {
        for (let k = 0; k < n; k++) {
          events.push({
            productId: p.id,
            type,
            anonSessionId: `anon-${d}-${i}-${type}-${k}`,
            campaignId: rand() < 0.25 ? pick(campaigns).row.id : null,
            createdAt: at(),
          });
        }
      };
      add("view", views);
      add("try_on", tryOns);
      add("add_to_cart", carts);
    }

    // Orders
    const orders = Math.round(between(3, 7) * trend);
    for (let o = 0; o < orders; o++) {
      const total = rand();
      const lineCount = total < 0.7 ? 1 : total < 0.93 ? 2 : 3;
      const chosen = new Set<number>();
      while (chosen.size < Math.min(lineCount, products.length)) {
        let r = rand() * weights.reduce((a, b) => a + b, 0);
        let idx = 0;
        for (; idx < weights.length - 1; idx++) {
          r -= weights[idx];
          if (r <= 0) break;
        }
        chosen.add(idx);
      }
      const lines = [...chosen].map((idx) => ({
        productId: products[idx].id,
        quantity: rand() < 0.8 ? 1 : 2,
        unitPrice: products[idx].price,
      }));
      const sum = lines.reduce((acc, l) => acc + Number(l.unitPrice) * l.quantity, 0);
      const tried = rand() < 0.58;
      const fromAd = rand() < (tried ? 0.5 : 0.35);
      await db.order.create({
        data: {
          buyerName: pick(BUYERS),
          status: statusFor(d),
          total: sum.toFixed(2),
          triedOn: tried,
          campaignId: fromAd ? pick(campaigns).row.id : null,
          createdAt: at(),
          items: { create: lines },
        },
      });
      orderCount++;
    }
  }

  for (let i = 0; i < events.length; i += 5000) {
    await db.productEvent.createMany({ data: events.slice(i, i + 5000) });
  }
  await db.adDailyStat.createMany({ data: stats });
  console.log(`Created ${orderCount} orders, ${events.length} events, ${stats.length} ad stat rows`);
  await db.$disconnect();
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
