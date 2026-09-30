require('dotenv').config({ path: './.env' });
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL.replace('-pooler', '') });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const lots = await prisma.productLot.findMany({
    include: { items: true }
  });
  for (const l of lots) {
    console.log('Lot:', l.lotNumber, 'Status:', l.status, 'Items:', l.items.map(i => ({ id: i.id, status: i.status, rem: i.remainingMl, init: i.initialTotalMl })));
  }
}

main().catch(console.error).finally(async () => {
  await prisma.$disconnect();
  await pool.end();
});
