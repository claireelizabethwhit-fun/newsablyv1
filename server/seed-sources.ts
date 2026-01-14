import { db } from "./db";
import { sources, sourceIndustryMappings } from "@shared/schema";
import { eq, and } from "drizzle-orm";

interface SourceData {
  name: string;
  homepageUrl: string;
}

interface MappingData {
  sourceName: string;
  industry: string;
  status: 'anchor' | 'specialist';
}

const sourcesData: SourceData[] = [
  { name: "Financial Times", homepageUrl: "https://www.ft.com" },
  { name: "Bloomberg", homepageUrl: "https://www.bloomberg.com" },
  { name: "The Information", homepageUrl: "https://www.theinformation.com" },
  { name: "Reuters", homepageUrl: "https://www.reuters.com" },
  { name: "The Wall Street Journal", homepageUrl: "https://www.wsj.com" },
  { name: "Sifted", homepageUrl: "https://sifted.eu" },
  { name: "TechCrunch", homepageUrl: "https://techcrunch.com" },
  { name: "American Banker", homepageUrl: "https://www.americanbanker.com" },
  { name: "Finextra", homepageUrl: "https://www.finextra.com" },
  { name: "Retail Dive", homepageUrl: "https://www.retaildive.com" },
  { name: "Modern Retail", homepageUrl: "https://www.modernretail.co" },
  { name: "STAT", homepageUrl: "https://www.statnews.com" },
  { name: "Fierce Healthcare", homepageUrl: "https://www.fiercehealthcare.com" },
  { name: "AdExchanger", homepageUrl: "https://www.adexchanger.com" },
  { name: "Marketing Brew", homepageUrl: "https://www.marketingbrew.com" },
  { name: "Supply Chain Dive", homepageUrl: "https://www.supplychaindive.com" },
  { name: "GreenBiz", homepageUrl: "https://www.greenbiz.com" },
];

const industryMappings: MappingData[] = [
  // SaaS
  { sourceName: "Financial Times", industry: "SaaS", status: "anchor" },
  { sourceName: "Bloomberg", industry: "SaaS", status: "anchor" },
  { sourceName: "The Information", industry: "SaaS", status: "anchor" },
  { sourceName: "Sifted", industry: "SaaS", status: "specialist" },
  { sourceName: "TechCrunch", industry: "SaaS", status: "specialist" },
  
  // Fintech
  { sourceName: "Financial Times", industry: "Fintech", status: "anchor" },
  { sourceName: "Bloomberg", industry: "Fintech", status: "anchor" },
  { sourceName: "Reuters", industry: "Fintech", status: "anchor" },
  { sourceName: "American Banker", industry: "Fintech", status: "specialist" },
  { sourceName: "Finextra", industry: "Fintech", status: "specialist" },
  
  // Ecommerce
  { sourceName: "Financial Times", industry: "Ecommerce", status: "anchor" },
  { sourceName: "Bloomberg", industry: "Ecommerce", status: "anchor" },
  { sourceName: "Reuters", industry: "Ecommerce", status: "anchor" },
  { sourceName: "Retail Dive", industry: "Ecommerce", status: "specialist" },
  { sourceName: "Modern Retail", industry: "Ecommerce", status: "specialist" },
  
  // HealthTech
  { sourceName: "Financial Times", industry: "HealthTech", status: "anchor" },
  { sourceName: "Bloomberg", industry: "HealthTech", status: "anchor" },
  { sourceName: "Reuters", industry: "HealthTech", status: "anchor" },
  { sourceName: "STAT", industry: "HealthTech", status: "specialist" },
  { sourceName: "Fierce Healthcare", industry: "HealthTech", status: "specialist" },
  
  // MarTech
  { sourceName: "Financial Times", industry: "MarTech", status: "anchor" },
  { sourceName: "Bloomberg", industry: "MarTech", status: "anchor" },
  { sourceName: "Reuters", industry: "MarTech", status: "anchor" },
  { sourceName: "AdExchanger", industry: "MarTech", status: "specialist" },
  { sourceName: "Marketing Brew", industry: "MarTech", status: "specialist" },
  
  // Supply Chain
  { sourceName: "Financial Times", industry: "Supply Chain", status: "anchor" },
  { sourceName: "Bloomberg", industry: "Supply Chain", status: "anchor" },
  { sourceName: "The Wall Street Journal", industry: "Supply Chain", status: "anchor" },
  { sourceName: "Supply Chain Dive", industry: "Supply Chain", status: "specialist" },
  { sourceName: "Reuters", industry: "Supply Chain", status: "specialist" },
  
  // Climate Tech
  { sourceName: "Financial Times", industry: "Climate Tech", status: "anchor" },
  { sourceName: "Bloomberg", industry: "Climate Tech", status: "anchor" },
  { sourceName: "Reuters", industry: "Climate Tech", status: "anchor" },
  { sourceName: "GreenBiz", industry: "Climate Tech", status: "specialist" },
  { sourceName: "Sifted", industry: "Climate Tech", status: "specialist" },
];

async function seedSources() {
  console.log("Starting sources seeding...");
  
  const sourceIdMap: Record<string, number> = {};
  
  for (const sourceData of sourcesData) {
    const [existing] = await db
      .select()
      .from(sources)
      .where(eq(sources.name, sourceData.name));
    
    if (existing) {
      console.log(`Source already exists: ${sourceData.name}`);
      sourceIdMap[sourceData.name] = existing.id;
    } else {
      const [created] = await db
        .insert(sources)
        .values({
          name: sourceData.name,
          homepageUrl: sourceData.homepageUrl,
          isActive: true,
        })
        .returning();
      console.log(`Created source: ${sourceData.name}`);
      sourceIdMap[sourceData.name] = created.id;
    }
  }
  
  console.log("\nCreating industry mappings...");
  
  for (const mapping of industryMappings) {
    const sourceId = sourceIdMap[mapping.sourceName];
    if (!sourceId) {
      console.error(`Source not found: ${mapping.sourceName}`);
      continue;
    }
    
    const [existing] = await db
      .select()
      .from(sourceIndustryMappings)
      .where(
        and(
          eq(sourceIndustryMappings.sourceId, sourceId),
          eq(sourceIndustryMappings.industry, mapping.industry)
        )
      );
    
    if (existing) {
      console.log(`Mapping already exists: ${mapping.sourceName} -> ${mapping.industry}`);
    } else {
      await db.insert(sourceIndustryMappings).values({
        sourceId,
        industry: mapping.industry,
        status: mapping.status,
      });
      console.log(`Created mapping: ${mapping.sourceName} -> ${mapping.industry} (${mapping.status})`);
    }
  }
  
  console.log("\nSeeding complete!");
}

seedSources()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  });
