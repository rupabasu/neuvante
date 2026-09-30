require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const count = await prisma.product.count();
    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        regularPrice: true,
        sellingPrice: true,
        buyingPrice: true,
        variants: {
          select: { id: true, ml: true, type: true, sellingPrice: true, regularPrice: true }
        }
      }
    });
    const categories = await prisma.category.findMany({ select: { id: true, name: true, slug: true } });
    const brands = await prisma.brand.findMany({ select: { id: true, name: true, slug: true } });

    console.log('--- PERFUME DB STATUS ---');
    console.log('Total Products in DB:', count);
    console.log('Categories:', categories);
    console.log('Brands Count:', brands.length);
    console.log('Existing Products List:');
    products.forEach(p => {
      console.log(`- ${p.name} | Regular: ${p.regularPrice} | Selling: ${p.sellingPrice} | Buying: ${p.buyingPrice} | Variants: ${p.variants.length}`);
    });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch(console.error);
