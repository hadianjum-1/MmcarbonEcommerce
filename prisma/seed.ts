import { PrismaClient, Role, ProductStatus } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const rawConnectionString = process.env.DATABASE_URL;
if (!rawConnectionString) {
  throw new Error("DATABASE_URL is required to seed the database");
}
const connectionString = rawConnectionString.includes("uselibpqcompat=")
  ? rawConnectionString
  : rawConnectionString.replace(
      /([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/g,
      "$1sslmode=verify-full"
    );

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding MM Carbon LLC database...");

  // 1. Admin Account Bootstrap (Saadredot@gmail.com)
  const ownerEmail = (process.env.ADMIN_EMAIL || process.env.INITIAL_OWNER_EMAIL || "saadredot@gmail.com")
    .toLowerCase()
    .trim();
  const rawPassword = process.env.INITIAL_OWNER_PASSWORD || "MMCarbonAdmin@2026";
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(rawPassword, salt);

  await prisma.user.upsert({
    where: { email: ownerEmail },
    update: {
      name: process.env.INITIAL_OWNER_NAME || "Saad",
      passwordHash,
      role: Role.OWNER,
      failedLoginAttempts: 0,
      lockoutUntil: null,
    },
    create: {
      name: process.env.INITIAL_OWNER_NAME || "Saad",
      email: ownerEmail,
      passwordHash,
      role: Role.OWNER,
    },
  });
  console.log(`Synced Admin Owner account: ${ownerEmail}`);

  // 2. Automotive Aftermarket Categories
  const initialCategories = [
    {
      name: "Steering Wheels",
      slug: "steering-wheels",
      sectionTitle: "Custom Steering Wheels",
      description: "Handcrafted carbon fiber, perforated leather, and Alcantara steering wheels engineered on OEM cores.",
      imageUrl: "/mm-carbon-craftsmanship.jpg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: true,
      displayOrder: 1,
      metaTitle: "Custom Carbon Fiber Steering Wheels | MM Carbon LLC",
      metaDescription: "Direct-fit OEM core carbon fiber and Alcantara steering wheels for enthusiasts.",
    },
    {
      name: "Brakes",
      slug: "brakes",
      sectionTitle: "Braking Performance",
      description: "Multi-piston big brake kits, two-piece slotted rotors, stainless lines, and track-grade pad compounds.",
      imageUrl: "/categories/brakes.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: true,
      displayOrder: 2,
      metaTitle: "Performance Brakes & Big Brake Kits | MM Carbon LLC",
      metaDescription: "Upgrade stopping power with big brake kits, slotted rotors, and motorsport brake pads.",
    },
    {
      name: "Headlights",
      slug: "headlights",
      sectionTitle: "Lighting & Visibility",
      description: "Full-LED projector assemblies, sequential DRL housings, and precision optical upgrades.",
      imageUrl: "/categories/headlights.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: true,
      displayOrder: 3,
      metaTitle: "Performance LED Headlights & Lighting | MM Carbon LLC",
      metaDescription: "Direct plug-and-play projector headlights and automotive lighting upgrades.",
    },
    {
      name: "Wheels & Rims",
      slug: "wheels-and-rims",
      sectionTitle: "Wheels & Rims",
      description: "Monoblock forged aluminum and flow-formed lightweight wheel sets built for stance and track clearance.",
      imageUrl: "/categories/wheels-and-rims.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: true,
      displayOrder: 4,
      metaTitle: "Forged Wheels & Lightweight Rims | MM Carbon LLC",
      metaDescription: "Lightweight forged and flow-formed wheels engineered for brake clearance and chassis grip.",
    },
    {
      name: "Suspension",
      slug: "suspension",
      sectionTitle: "Chassis & Suspension",
      description: "Adjustable coilover systems, lowering springs, sway bars, and billet chassis bracing.",
      imageUrl: "/categories/suspension.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: false,
      displayOrder: 5,
      metaTitle: "Coilovers & Suspension Upgrades | MM Carbon LLC",
      metaDescription: "Precision coilovers, sway bars, and suspension components for street and track handling.",
    },
    {
      name: "Exterior Accessories",
      slug: "exterior-accessories",
      sectionTitle: "Carbon Exterior & Aero",
      description: "Dry carbon front splitters, rear diffusers, mirror caps, and wind-tunnel inspired aero trim.",
      imageUrl: "/categories/exterior-accessories.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: false,
      displayOrder: 6,
      metaTitle: "Carbon Fiber Exterior & Aero Accessories | MM Carbon LLC",
      metaDescription: "Direct-fit carbon fiber splitters, diffusers, spoilers, and exterior styling upgrades.",
    },
    {
      name: "Interior Accessories",
      slug: "interior-accessories",
      sectionTitle: "Cockpit & Interior",
      description: "Extended magnetic paddle shifters, carbon trim overlays, weighted shift knobs, and driver controls.",
      imageUrl: "/categories/interior-accessories.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: false,
      displayOrder: 7,
      metaTitle: "Automotive Interior & Cockpit Accessories | MM Carbon LLC",
      metaDescription: "Upgrade your cabin with magnetic carbon paddle shifters, trim kits, and driver ergonomics.",
    },
    {
      name: "Performance Parts",
      slug: "performance-parts",
      sectionTitle: "Powertrain & Performance",
      description: "High-flow carbon intakes, titanium exhaust systems, charge pipes, and thermal management upgrades.",
      imageUrl: "/categories/performance-parts.svg",
      isActive: true,
      showOnHomepage: true,
      showInNavigation: true,
      showAsHomepageSection: false,
      displayOrder: 8,
      metaTitle: "Engine & Exhaust Performance Parts | MM Carbon LLC",
      metaDescription: "Unlock airflow and response with intakes, exhaust systems, and motorsport hardware.",
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of initialCategories) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        sectionTitle: cat.sectionTitle,
        displayOrder: cat.displayOrder,
      },
      create: cat,
    });
    categoryMap[cat.slug] = saved.id;
  }

  // 3. Vehicle Makes & Models
  const toyotaMake = await prisma.vehicleMake.upsert({
    where: { slug: "toyota" },
    update: {},
    create: { name: "Toyota", slug: "toyota" },
  });

  const supraModel = await prisma.vehicleModel.upsert({
    where: { makeId_slug: { makeId: toyotaMake.id, slug: "gr-supra" } },
    update: {},
    create: { makeId: toyotaMake.id, name: "GR Supra", slug: "gr-supra" },
  });

  const supraYear2023 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: supraModel.id, year: 2023 } },
    update: {},
    create: { modelId: supraModel.id, year: 2023 },
  });

  const supraYear2022 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: supraModel.id, year: 2022 } },
    update: {},
    create: { modelId: supraModel.id, year: 2022 },
  });

  const supraYear2024 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: supraModel.id, year: 2024 } },
    update: {},
    create: { modelId: supraModel.id, year: 2024 },
  });

  const bmwMake = await prisma.vehicleMake.upsert({
    where: { slug: "bmw" },
    update: {},
    create: { name: "BMW", slug: "bmw" },
  });

  const bmwM3Model = await prisma.vehicleModel.upsert({
    where: { makeId_slug: { makeId: bmwMake.id, slug: "m3" } },
    update: {},
    create: { makeId: bmwMake.id, name: "M3 (G80/F80)", slug: "m3" },
  });

  const bmwYear2023 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: bmwM3Model.id, year: 2023 } },
    update: {},
    create: { modelId: bmwM3Model.id, year: 2023 },
  });

  const lexusMake = await prisma.vehicleMake.upsert({
    where: { slug: "lexus" },
    update: {},
    create: { name: "Lexus", slug: "lexus" },
  });

  const lexusIsModel = await prisma.vehicleModel.upsert({
    where: { makeId_slug: { makeId: lexusMake.id, slug: "is-fsport" } },
    update: {},
    create: { makeId: lexusMake.id, name: "IS 350 / IS 500 F-Sport", slug: "is-fsport" },
  });

  const lexusYear2023 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: lexusIsModel.id, year: 2023 } },
    update: {},
    create: { modelId: lexusIsModel.id, year: 2023 },
  });

  const hondaMake = await prisma.vehicleMake.upsert({
    where: { slug: "honda" },
    update: {},
    create: { name: "Honda", slug: "honda" },
  });

  const civicModel = await prisma.vehicleModel.upsert({
    where: { makeId_slug: { makeId: hondaMake.id, slug: "civic-type-r" } },
    update: {},
    create: { makeId: hondaMake.id, name: "Civic Type R (FL5/FK8)", slug: "civic-type-r" },
  });

  const civicYear2024 = await prisma.vehicleYear.upsert({
    where: { modelId_year: { modelId: civicModel.id, year: 2024 } },
    update: {},
    create: { modelId: civicModel.id, year: 2024 },
  });

  // 4. Products
  await prisma.product.upsert({
    where: { slug: "toyota-gr-supra-custom-carbon-wheel" },
    update: {},
    create: {
      name: "Toyota GR Supra Carbon Fiber Steering Wheel",
      slug: "toyota-gr-supra-custom-carbon-wheel",
      sku: "MMC-TY-SUP-001",
      shortDescription: "Handcrafted 3K twill carbon fiber with perforated Italian leather and red 12 o'clock center stripe.",
      description: "Upgrade your Toyota GR Supra with our signature handcrafted carbon fiber steering wheel. Engineered with ergonomic thumb rests, flat-bottom racing design, and premium 3K carbon weave coated in high-gloss UV-resistant clear finish. Retains all OEM button assemblies and paddle shifters.",
      basePrice: 499.0,
      salePrice: 479.0,
      stockQuantity: 15,
      status: ProductStatus.PUBLISHED,
      isFeatured: true,
      isBestSeller: true,
      isCustomizable: true,
      specifications: {
        material: "3K Gloss Carbon Fiber & Perforated Leather",
        shape: "D-Shape Flat Bottom",
        stitching: "Performance Red",
        centerStripe: "Red 12 O'Clock",
        airbagNotice: "OEM airbag module transfers from your factory wheel.",
      },
      fitments: {
        create: [
          {
            modelId: supraModel.id,
            yearId: supraYear2023.id,
            generation: "A90 / A91",
            compatibilityNotes: "Direct plug-and-play fitment. Reuses factory controls and harness.",
            airbagRequirement: "Factory airbag must be transferred.",
          },
          {
            modelId: supraModel.id,
            yearId: supraYear2022.id,
            generation: "A90 / A91",
            compatibilityNotes: "Direct plug-and-play fitment.",
          },
          {
            modelId: supraModel.id,
            yearId: supraYear2024.id,
            generation: "A90 / A91",
            compatibilityNotes: "Direct plug-and-play fitment.",
          },
        ],
      },
      customizationOptions: {
        create: [
          {
            name: "Carbon Fiber Finish",
            description: "Select your preferred carbon weave finish",
            isRequired: true,
            displayOrder: 1,
            choices: {
              create: [
                { name: "Gloss 3K Twill Carbon", additionalPrice: 0.0, displayOrder: 1 },
                { name: "Matte 3K Twill Carbon", additionalPrice: 30.0, displayOrder: 2 },
                { name: "Forged Carbon Fiber", additionalPrice: 65.0, displayOrder: 3 },
              ],
            },
          },
          {
            name: "Grip Material",
            description: "High performance hand grip wrap",
            isRequired: true,
            displayOrder: 2,
            choices: {
              create: [
                { name: "Perforated Italian Leather", additionalPrice: 0.0, displayOrder: 1 },
                { name: "Smooth Nappa Leather", additionalPrice: 0.0, displayOrder: 2 },
                { name: "Motorsport Alcantara", additionalPrice: 45.0, displayOrder: 3 },
              ],
            },
          },
          {
            name: "Stitching Color",
            description: "Precision hand stitching accent",
            isRequired: true,
            displayOrder: 3,
            choices: {
              create: [
                { name: "Performance Red", colorHex: "#B52E32", additionalPrice: 0.0, displayOrder: 1 },
                { name: "Stealth Black", colorHex: "#101418", additionalPrice: 0.0, displayOrder: 2 },
                { name: "Apex Blue", colorHex: "#1E40AF", additionalPrice: 0.0, displayOrder: 3 },
              ],
            },
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: "bmw-m-performance-carbon-wheel" },
    update: {},
    create: {
      name: "BMW M Performance Carbon Fiber Wheel",
      slug: "bmw-m-performance-carbon-wheel",
      sku: "MMC-BMW-M3-002",
      shortDescription: "Race-inspired carbon fiber wheel engineered for BMW M3, M4 & G/F Chassis.",
      description: "Crafted specifically for BMW performance enthusiasts. Features genuine dry carbon fiber construction, contoured sport thumb grips, and tri-color M stitching.",
      basePrice: 549.0,
      stockQuantity: 12,
      status: ProductStatus.PUBLISHED,
      isFeatured: true,
      isBestSeller: true,
      isCustomizable: true,
      fitments: {
        create: [
          {
            modelId: bmwM3Model.id,
            yearId: bmwYear2023.id,
            generation: "G80 / G82",
            compatibilityNotes: "Compatible with both heated and non-heated steering configurations.",
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: "lexus-is-fsport-carbon-wheel" },
    update: {},
    create: {
      name: "Lexus IS / RC F-Sport Carbon Fiber Wheel",
      slug: "lexus-is-fsport-carbon-wheel",
      sku: "MMC-LEX-003",
      shortDescription: "Luxury 3K carbon fiber ergonomic wheel for Lexus IS350, IS500 & RC-F.",
      description: "Precision-crafted carbon fiber steering wheel retaining Lexus Safety System controls, paddle shifters, and OEM airbag fitment.",
      basePrice: 529.0,
      stockQuantity: 9,
      status: ProductStatus.PUBLISHED,
      isFeatured: true,
      isBestSeller: false,
      isCustomizable: true,
      fitments: {
        create: [
          {
            modelId: lexusIsModel.id,
            yearId: lexusYear2023.id,
            generation: "XE30",
            compatibilityNotes: "Direct fitment for F-Sport trims.",
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: "honda-civic-type-r-carbon-wheel" },
    update: {},
    create: {
      name: "Honda Civic Type R Carbon Fiber Wheel",
      slug: "honda-civic-type-r-carbon-wheel",
      sku: "MMC-HON-004",
      shortDescription: "Aggressive flat-bottom racing ergonomics with Type-R red center stripe.",
      description: "Built for track precision and daily driving comfort on FL5 and FK8 Civic Type R models.",
      basePrice: 479.0,
      stockQuantity: 11,
      status: ProductStatus.PUBLISHED,
      isFeatured: true,
      isBestSeller: false,
      isCustomizable: true,
      fitments: {
        create: [
          {
            modelId: civicModel.id,
            yearId: civicYear2024.id,
            generation: "FL5",
            compatibilityNotes: "Direct OEM harness & airbag compatibility.",
          },
        ],
      },
    },
  });

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
