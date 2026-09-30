import { PrismaClient, UserRole, ProductStatus, CategoryStatus, ProductBadge, UnitMeasurement } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as bcrypt from "bcrypt";
import * as dotenv from "dotenv";

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined in environment variables");
}

// Initialize PostgreSQL adapter matching the app's PrismaService config
const pool = new Pool({
  connectionString: databaseUrl,
});
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting database seeding...");

  // Generate a standard hashed password for all seed users: "12345678"
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash("12345678", salt);

  const users = [
    {
      name: "Super Admin User",
      email: "superadmin@gmail.com",
      password: hashedPassword,
      role: UserRole.SUPER_ADMIN,
      is_active: true,
      is_verified: true,
    },
    {
      name: "Admin User",
      email: "admin@gmail.com",
      password: hashedPassword,
      role: UserRole.ADMIN,
      is_active: true,
      is_verified: true,
    },
    {
      name: "Staff User",
      email: "staff@gmail.com",
      password: hashedPassword,
      role: UserRole.STAFF,
      is_active: true,
      is_verified: true,
    },
    {
      name: "Customer User",
      email: "customer@gmail.com",
      password: hashedPassword,
      role: UserRole.CUSTOMER,
      is_active: true,
      is_verified: true,
    },
  ];

  console.log("Seeding users...");
  for (const user of users) {
    const seededUser = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: user,
    });
    console.log(`- Created/Verified ${seededUser.role}: ${seededUser.email}`);
  }

  // --- SEED PERFUME CATEGORIES ---
  console.log("Seeding categories...");
  const mainCategory = await prisma.category.upsert({
    where: { slug: "perfumes" },
    update: { name: "Perfumes", status: CategoryStatus.ACTIVE },
    create: {
      id: "perfumes",
      name: "Perfumes",
      slug: "perfumes",
      status: CategoryStatus.ACTIVE,
      displayOrder: 1,
    },
  });
  console.log(`- Seeded main category: ${mainCategory.name} (${mainCategory.id})`);

  // --- SEED PERFUME PRODUCTS ---
  console.log("Seeding products...");
  const perfumesList = [
    {
      id: "1",
      name: "Aventus",
      slug: "creed-aventus",
      description: "A bold, masculine fragrance that embodies power, vision, and success. Aventus celebrates strength with a rich blend of fruity and woody notes.",
      shortDescription: "A bold, masculine fragrance celebrating power and strength.",
      regularPrice: 52000,
      sellingPrice: 52000,
      badge: ProductBadge.BEST_SELLING,
      isFeatured: true,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["creed", "aventus", "men"],
    },
    {
      id: "2",
      name: "Lost Cherry",
      slug: "tom-ford-lost-cherry",
      description: "A seductive and tantalizing fragrance that captures the luscious, tempting richness of ripe cherry with a sensual Turkish rose and jasmine heart.",
      shortDescription: "A seductive fragrance capturing the luscious richness of cherry.",
      regularPrice: 46000,
      sellingPrice: 46000,
      badge: ProductBadge.BEST_SELLING,
      isFeatured: true,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["tom ford", "cherry", "unisex"],
    },
    {
      id: "3",
      name: "Baccarat Rouge 540",
      slug: "mfk-baccarat-rouge-540",
      description: "An iconic, luminous fragrance with an alchemy of saffron and amberwood. It radiates with a warm, crystal-clear aura that lingers beautifully.",
      shortDescription: "An iconic, luminous fragrance with saffron and amberwood.",
      regularPrice: 39000,
      sellingPrice: 39000,
      badge: ProductBadge.BEST_SELLING,
      isFeatured: true,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["mfk", "baccarat", "unisex"],
    },
    {
      id: "4",
      name: "Sauvage Elixir",
      slug: "dior-sauvage-elixir",
      description: "An intense, concentrated fragrance that pushes the boundaries of freshness with a powerful spicy lavender heart and rich woody base.",
      shortDescription: "An intense fragrance with powerful spicy lavender.",
      regularPrice: 23400,
      sellingPrice: 23400,
      badge: ProductBadge.BEST_SELLING,
      isFeatured: false,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["dior", "sauvage", "men"],
    },
    {
      id: "5",
      name: "Layton",
      slug: "pdm-layton",
      description: "A sophisticated and versatile fragrance blending fresh apple with warm vanilla and cardamom. A true crowd-pleaser.",
      shortDescription: "A sophisticated fragrance blending apple and vanilla.",
      regularPrice: 37200,
      sellingPrice: 37200,
      badge: ProductBadge.NEW_ARRIVAL,
      isFeatured: true,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["pdm", "layton", "men"],
    },
    {
      id: "6",
      name: "Chance Eau Tendre",
      slug: "chanel-chance-eau-tendre",
      description: "A delicate, sparkling floral fragrance with a round and tender embrace. The embodiment of femininity and grace.",
      shortDescription: "A delicate, sparkling floral fragrance of femininity.",
      regularPrice: 21000,
      sellingPrice: 21000,
      badge: ProductBadge.NEW_ARRIVAL,
      isFeatured: true,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["chanel", "chance", "women"],
    },
    {
      id: "7",
      name: "Side Effect",
      slug: "initio-side-effect",
      description: "An addictive, gourmand fragrance that blends rum, vanilla, and tobacco into a warm, intoxicating scent designed to captivate.",
      shortDescription: "An addictive fragrance blending rum and tobacco.",
      regularPrice: 40800,
      sellingPrice: 40800,
      badge: ProductBadge.BEST_SELLING,
      isFeatured: false,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["initio", "rum", "unisex"],
    },
    {
      id: "8",
      name: "Libre Intense",
      slug: "ysl-libre-intense",
      description: "A bold and intense lavender-orange blossom fusion. A statement of freedom and femininity with a warm dry-down.",
      shortDescription: "A bold and intense lavender-orange blossom fusion.",
      regularPrice: 19800,
      sellingPrice: 19800,
      badge: ProductBadge.NEW_ARRIVAL,
      isFeatured: false,
      stock: 100,
      images: ["/placeholder.svg"],
      categoryId: "perfumes",
      status: ProductStatus.ACTIVE,
      unit: UnitMeasurement.PCS,
      tags: ["ysl", "libre", "women"],
    },
  ];

  for (const perf of perfumesList) {
    const seededProduct = await prisma.product.upsert({
      where: { id: perf.id },
      update: {
        name: perf.name,
        slug: perf.slug,
        description: perf.description,
        shortDescription: perf.shortDescription,
        regularPrice: perf.regularPrice,
        sellingPrice: perf.sellingPrice,
        badge: perf.badge,
        isFeatured: perf.isFeatured,
        stock: perf.stock,
        status: perf.status,
      },
      create: perf,
    });
    console.log(`- Seeded product: ${seededProduct.name} (ID: ${seededProduct.id}, Slug: ${seededProduct.slug})`);
  }

  // --- SEED FAQ ---
  console.log("Seeding FAQs...");
  const faqsList = [
    { question: 'Are all your perfumes authentic?', answer: 'Absolutely. Every fragrance sold by Neuvante is 100% authentic, sourced from authorized distributors. We never sell imitations, clones, or inspired fragrances.', displayOrder: 1 },
    { question: 'What is a decant?', answer: 'A decant is a smaller portion of an original perfume, carefully transferred from the original bottle into a premium travel-friendly atomizer. It allows you to experience luxury fragrances without committing to a full bottle.', displayOrder: 2 },
    { question: 'What decant sizes are available?', answer: 'We offer decants in 3ml, 5ml, 10ml, 15ml, and 30ml sizes. Each comes in a high-quality glass atomizer bottle.', displayOrder: 3 },
    { question: 'What is a full presentation?', answer: 'A full presentation is the complete, original bottle with its original packaging from the perfume house. This is ideal when you\'ve found your signature scent.', displayOrder: 4 },
    { question: 'How should I store my fragrances?', answer: 'Keep your fragrances in a cool, dry place away from direct sunlight and extreme temperatures. This helps preserve the scent quality and longevity.', displayOrder: 5 },
    { question: 'Do you offer returns or exchanges?', answer: 'Due to the nature of fragrance products, we cannot accept returns on opened items. However, if your order arrives damaged or incorrect, we will gladly resolve the issue. Please contact us within 48 hours of delivery.', displayOrder: 6 },
    { question: 'How long does shipping take?', answer: 'Orders are typically processed within 1-2 business days. Delivery within Dhaka takes 1-2 days, and outside Dhaka takes 2-4 business days.', displayOrder: 7 },
    { question: 'Do you deliver across Bangladesh?', answer: 'Yes, we deliver nationwide across Bangladesh. Delivery charges may vary depending on your location.', displayOrder: 8 },
    { question: 'What currency are prices listed in?', answer: 'All prices on our website are in Bangladeshi Taka (BDT / ৳).', displayOrder: 9 },
    { question: 'How are decants prepared?', answer: 'Each decant is portioned from the original bottle using sterile equipment in a clean environment. We ensure precise measurements and proper sealing of every atomizer.', displayOrder: 10 },
  ];

  for (const faq of faqsList) {
    await prisma.faq.upsert({
      where: { id: `faq-${faq.displayOrder}` },
      update: {
        question: faq.question,
        answer: faq.answer,
        displayOrder: faq.displayOrder,
      },
      create: {
        id: `faq-${faq.displayOrder}`,
        question: faq.question,
        answer: faq.answer,
        displayOrder: faq.displayOrder,
      },
    });
  }

  console.log("✅ Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
