const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Start seeding variants...');

  const products = await prisma.product.findMany({
    include: { variants: true },
  });

  let createdCount = 0;

  for (const product of products) {
    if (product.variants.length === 0) {
      console.log(`Product ${product.name} has no variants. Creating default...`);
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          ml: 100,
          type: 'FULL',
          price: product.sellingPrice,
          stock: product.stock,
        },
      });
      createdCount++;
    }
  }

  console.log(`Seeding finished. Created variants for ${createdCount} products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
