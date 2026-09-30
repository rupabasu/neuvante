import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import 'dotenv/config';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const products = await prisma.product.findMany({
    where: { fullBottleMl: 0 },
    include: {
      variants: true,
    },
  });

  console.log(`Found ${products.length} product(s) with fullBottleMl unset (0).`);

  let fromVariant = 0;
  let fromLot = 0;
  let leftAtZero = 0;

  for (const product of products) {
    const fullVariant = product.variants.find((v) => v.type === 'FULL');
    let resolvedMl: number | null = null;
    let source = '';

    if (fullVariant?.ml) {
      resolvedMl = Number(fullVariant.ml);
      source = 'FULL variant';
      fromVariant++;
    } else {
      const activeLot = product.activeLotItemId
        ? await prisma.productLotItem.findUnique({
            where: { id: product.activeLotItemId },
            select: { bottleSizeMl: true },
          })
        : null;
      if (activeLot?.bottleSizeMl) {
        resolvedMl = Number(activeLot.bottleSizeMl);
        source = 'active lot';
        fromLot++;
      } else {
        leftAtZero++;
      }
    }

    if (resolvedMl) {
      await prisma.product.update({
        where: { id: product.id },
        data: { fullBottleMl: resolvedMl },
      });
      console.log(`  ${product.name} -> ${resolvedMl}ml (from ${source})`);
    } else {
      console.log(`  ${product.name} -> left at 0 (no FULL variant, no active lot)`);
    }
  }

  console.log('\nSummary:');
  console.log(`  Backfilled from FULL variant: ${fromVariant}`);
  console.log(`  Backfilled from active lot:   ${fromLot}`);
  console.log(`  Left at 0 (truly unknown):    ${leftAtZero}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
