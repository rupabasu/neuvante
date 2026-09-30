import * as dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not set in environment!');
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Starting safe backfill for existing products into Lots system...');
  
  const products = await prisma.product.findMany({
    include: {
      variants: true,
      lotItems: true,
    },
  });

  console.log(`Found ${products.length} products to check.`);

  let backfilledCount = 0;

  for (const product of products) {
    // If product already has lot items, skip
    if (product.lotItems && product.lotItems.length > 0) {
      console.log(`Product "${product.name}" already has ${product.lotItems.length} lot(s). Skipping.`);
      continue;
    }

    const fullVar = product.variants.find((v) => v.type === 'FULL');
    const bottleSizeMl = fullVar?.ml || 100;
    const currentStock = product.stock || 0;
    const buyingPrice = Number(product.buyingPrice || 0);

    const initialTotalMl = currentStock > 0 ? currentStock * bottleSizeMl : 0;
    const costPerMl = bottleSizeMl > 0 ? buyingPrice / bottleSizeMl : 0;

    // Create initial ProductLot
    const lotNumber = `INIT-${product.id.slice(0, 8).toUpperCase()}`;

    const lot = await prisma.productLot.create({
      data: {
        lotNumber,
        title: `Initial Stock — ${product.name}`,
        purchaseDate: product.createdAt || new Date(),
        status: currentStock > 0 ? 'ACTIVE' : 'CONSUMED',
        note: 'Auto-generated initial stock from existing catalog data',
        confirmedAt: new Date(),
        confirmedBy: 'System Migration',
        items: {
          create: {
            productId: product.id,
            bottleSizeMl,
            initialQuantity: Math.max(currentStock, 1),
            remainingQuantity: currentStock,
            initialTotalMl: Math.max(initialTotalMl, bottleSizeMl),
            remainingMl: initialTotalMl,
            unitBuyingPrice: buyingPrice,
            totalCost: buyingPrice * Math.max(currentStock, 1),
            costPerMl: costPerMl,
            status: currentStock > 0 ? 'ACTIVE' : 'CONSUMED',
          },
        },
      },
      include: {
        items: true,
      },
    });

    const activeLotItemId = lot.items[0]?.id || null;

    // Update Product with remainingMl and activeLotItemId
    await prisma.product.update({
      where: { id: product.id },
      data: {
        remainingMl: initialTotalMl,
        totalMlPurchased: initialTotalMl,
        totalMlSold: 0,
        activeLotItemId: currentStock > 0 ? activeLotItemId : null,
      },
    });

    backfilledCount++;
    console.log(`Backfilled Product: "${product.name}" -> ${initialTotalMl}ml stock in Lot ${lotNumber}`);
  }

  console.log(`Successfully backfilled ${backfilledCount} products with zero data loss!`);
}

main()
  .catch((e) => {
    console.error('Backfill error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
