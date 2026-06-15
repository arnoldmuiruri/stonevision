import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { MaterialCategory } from "../src/generated/prisma/enums";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

async function main() {
  const tenant = await db.tenant.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "StoneVision Demo",
      notificationEmail: "admin@stonevision.demo",
    },
  });

  const materials = [
    {
      name: "Calacatta Gold",
      category: MaterialCategory.MARBLE,
      textureUrl: "https://plus.unsplash.com/premium_photo-1706838707088-e3b4170054e6?w=512&h=512&fit=crop&auto=format",
    },
    {
      name: "Black Galaxy",
      category: MaterialCategory.GRANITE,
      textureUrl: "https://images.unsplash.com/photo-1628977614615-f5f4068361ed?w=512&h=512&fit=crop&auto=format",
    },
    {
      name: "Silestone White",
      category: MaterialCategory.QUARTZ,
      textureUrl: "https://images.unsplash.com/photo-1595871213029-7476de0d71dd?w=512&h=512&fit=crop&auto=format",
    },
    {
      name: "Taj Mahal",
      category: MaterialCategory.QUARTZITE,
      textureUrl: "https://plus.unsplash.com/premium_photo-1673766648341-a8a622258663?w=512&h=512&fit=crop&auto=format",
    },
    {
      name: "Pietra Grey",
      category: MaterialCategory.SOAPSTONE,
      textureUrl: "https://images.unsplash.com/photo-1762088875280-f7b53f1bc217?w=512&h=512&fit=crop&auto=format",
    },
  ];

  for (const [i, mat] of materials.entries()) {
    await db.material.upsert({
      where: { id: `seed-${i}` },
      update: { textureUrl: mat.textureUrl },
      create: {
        id: `seed-${i}`,
        tenantId: tenant.id,
        name: mat.name,
        category: mat.category,
        textureUrl: mat.textureUrl,
        sortOrder: i,
      },
    });
  }

  console.log("Seed complete");
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
