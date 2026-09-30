const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
require('dotenv/config');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const BOTTLE_SIZE_MAP = {
  '9 PM': 100,
  '9 PM Night Out': 100,
  '9 PM Rebel': 100,
  "Supremacy Collector's Edition": 100,
  'Turathi Blue': 90,
  Kaaf: 100,
  'Amber Oud Aqua Dubai': 100,
  'Amber Oud Gold Edition': 120,
  'Kayaan Classic': 100,
  'Al Faris Arabe': 100,
  'Oud Al Layl': 100,
  'Oud Al Layl Midnight Edition': 100,
  Marwa: 100,
  'Club de Nuit Iconic': 105,
  'Club de Nuit Intense Man': 105,
  'Club de Nuit Maleka': 105,
  'Club de Nuit Woman': 105,
  'Odyssey Aqua': 100,
  'Odyssey Dubai Chocolate': 100,
  'Odyssey Mandarin Sky Elixir': 100,
  'Absolute Chill': 100,
  'Absolute Noir': 100,
  'Venti Absolu': 100,
  'Aether Extrait': 100,
  'Liquid Brun': 100,
  'Safari Breeze': 100,
  'Zenith Blue': 100,
  'Mango Ice': 100,
  Sanaya: 200,
  Island: 100,
  'Island Dreams': 100,
  'Karus Gold Absolu': 100,
  Titan: 100,
  'Ana Abiyedh Coral': 60,
  'Art of Universe Gift Set': 100,
  'Asad Bourbon': 100,
  'Asad Elixir': 100,
  "Bade'e Al Oud Honor & Glory": 100,
  Dynasty: 100,
  Eclaire: 100,
  'Fakhar Black': 100,
  'Hayaati Black': 100,
  Khamrah: 100,
  'Pink Miss': 140,

  // Added from Excel
  'Bade’e Al Oud Honor & Glory': 100,
  'Najdia Intense': 100,
  'Qaed Al Fursan': 90,
  'Qimmah for Women': 100,
  'Rave Now': 100,
  'Rave Now Women': 100,
  'Yara Candy': 100,
  'Yara Elixir': 100,
  'Yara Pink': 100,
  'III Thriller': 100,
  'Hawas Black': 100,
  'Hawas Chrome': 100,
  'Hawas Diva': 100,
  'Hawas Fire': 100,
  'Hawas for Him': 100,
  'Hawas Ice': 100,
  'Hawas Kobra': 100,
  'Hawas Lava Gold': 100,
  Aloha: 100,
  Aquatica: 100,
  Azul: 100,
  Elixir: 100,
  Floriana: 100,
  'Jungle Vibe': 100,
  Lion: 100,
  'Nocturno Elixir': 100,
  'Ocean Rush': 100,
  'Pacific Aura': 100,
  Pharaoh: 100,
  Terra: 100,
  Tiger: 100,
  'Tonquin Giza': 100,
  'Tropical Vibe': 100,
  'Ateeq Nusuk': 100,
};

async function main() {
  const allProducts = await prisma.product.findMany({
    select: { id: true, name: true, fullBottleMl: true },
  });
  console.log('Total products in DB: ' + allProducts.length);
  let updated = 0,
    alreadyCorrect = 0,
    notFound = [];

  for (const [mappedName, ml] of Object.entries(BOTTLE_SIZE_MAP)) {
    const match = allProducts.find(
      (p) => p.name.trim().toLowerCase() === mappedName.trim().toLowerCase(),
    );
    if (!match) {
      notFound.push(mappedName);
      continue;
    }
    if (match.fullBottleMl === ml) {
      alreadyCorrect++;
      console.log('[SKIP] ' + match.name + ' -> already ' + ml + 'ml');
      continue;
    }
    await prisma.product.update({
      where: { id: match.id },
      data: { fullBottleMl: ml },
    });
    console.log(
      '[UPDATED] ' +
        match.name +
        ': ' +
        match.fullBottleMl +
        'ml -> ' +
        ml +
        'ml',
    );
    updated++;
  }

  const mappedLower = Object.keys(BOTTLE_SIZE_MAP).map((n) =>
    n.trim().toLowerCase(),
  );
  const notInMap = allProducts.filter(
    (p) => !mappedLower.includes(p.name.trim().toLowerCase()),
  );

  console.log('\n========== SUMMARY ==========');
  console.log(
    'Updated: ' +
      updated +
      ' | Already correct: ' +
      alreadyCorrect +
      ' | Not found in DB: ' +
      notFound.length,
  );
  if (notFound.length) {
    console.log('\nIn your list but NOT in DB:');
    notFound.forEach((n) => console.log('  - ' + n));
  }
  if (notInMap.length) {
    console.log('\nDB products NOT in your list (' + notInMap.length + '):');
    notInMap.forEach((p) =>
      console.log('  - "' + p.name + '" (' + p.fullBottleMl + 'ml)'),
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
