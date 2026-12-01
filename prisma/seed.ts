import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { MOCK_PRODUCTS } from "../src/lib/mock-data";

config({ path: ".env.local" });

async function main(): Promise<void> {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  for (const p of MOCK_PRODUCTS) {
    const data = {
      name: p.name,
      description: p.description,
      price: p.price,
      type: p.type,
      category: p.category,
      imageUrl: p.image_url,
      modelUrl: p.model_url,
    };
    await db.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { slug: p.slug, ...data },
    });
  }
  await db.$disconnect();
  console.log(`Seeded ${MOCK_PRODUCTS.length} products`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
