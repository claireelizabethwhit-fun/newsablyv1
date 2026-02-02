import { db } from "./db";
import { industries } from "../shared/schema";

const industriesData = [
  {
    industry: "Fintech",
    mustHaveSignals: ["financial technology platform", "digital payments", "embedded finance", "banking-as-a-service", "fintech infrastructure", "KYC compliance", "AML regulation", "transaction monitoring", "payment processing", "lending platform", "financial APIs", "open banking", "fintech regulation", "cross-border payments", "card issuing", "stable coins", "on ramps"],
    coreEntities: ["Stripe", "Plaid", "Square", "Block", "Adyen", "PayPal", "Revolut", "Wise", "Chime", "Klarna", "Affirm", "Marqeta", "Visa", "Mastercard", "American Express", "FCA", "SEC", "OCC", "Worldpay", "Checkout.com"],
    adjacentAllowList: ["regtech", "insurtech", "crypto infrastructure", "financial data providers", "B2B payments", "wealthtech platforms", "neobanking", "fraud prevention"],
    excludeSignals: ["personal investing", "stock picks", "crypto price speculation", "retail trading", "consumer budgeting", "personal finance advice", "meme stocks", "day trading"]
  },
  {
    industry: "Insurtech",
    mustHaveSignals: ["insurance technology", "digital insurance platform", "underwriting automation", "claims automation", "insurance APIs", "policy administration", "actuarial analytics", "risk modeling", "embedded insurance", "usage-based insurance", "insurtech regulation", "policy lifecycle", "reinsurance technology", "insurance compliance", "distribution technology"],
    coreEntities: ["Lemonade", "Root Insurance", "Hippo", "Next Insurance", "Oscar Health", "Metromile", "Clearcover", "Zego", "Coalition", "Guidewire", "Duck Creek", "Snapsheet", "CoverGenius", "Munich Re", "Swiss Re"],
    adjacentAllowList: ["fintech", "regtech", "risk analytics", "cybersecurity insurance", "climate risk", "fraud detection", "healthcare insurance"],
    excludeSignals: ["personal insurance advice", "policy comparisons", "consumer premium tips", "accident news", "disaster coverage", "lifestyle finance"]
  },
  {
    industry: "HR Tech",
    mustHaveSignals: ["HR technology", "HRIS platform", "applicant tracking system", "payroll software", "workforce management", "talent acquisition software", "employee engagement platform", "performance management software", "learning management system", "people analytics", "benefits administration", "workforce compliance", "global payroll", "employee lifecycle management", "HR automation"],
    coreEntities: ["Workday", "ADP", "Gusto", "BambooHR", "Rippling", "Greenhouse", "Lever", "UKG", "Deel", "Personio", "SAP SuccessFactors", "Paychex", "HiBob", "Cornerstone OnDemand", "Namely", "Paylocity", "Ceridian", "Oracle HCM"],
    adjacentAllowList: ["future of work", "labor law compliance", "DEI technology", "remote work platforms", "workforce analytics", "employee wellbeing tech", "organizational design", "productivity tools"],
    excludeSignals: ["job search advice", "resume writing", "interview tips", "leadership motivation", "workplace culture opinion", "career coaching", "employee lifestyle content"]
  },
  {
    industry: "HealthTech",
    mustHaveSignals: ["healthcare technology", "digital health platform", "electronic health records", "clinical workflow software", "telehealth services", "patient data management", "healthcare interoperability", "HIPAA compliance", "medical software", "care delivery technology", "population health management", "clinical decision support", "healthcare analytics", "provider software", "health IT infrastructure"],
    coreEntities: ["Epic Systems", "Cerner", "Oracle Health", "Teladoc", "Amwell", "Athenahealth", "Flatiron Health", "Omada Health", "Meditech", "Veradigm", "Epicor Health", "CVS Health", "UnitedHealth Group", "FDA", "NHS", "HHS", "Philips Healthcare", "Siemens Healthineers"],
    adjacentAllowList: ["medtech", "biotech platforms", "AI diagnostics", "remote patient monitoring", "health data standards", "life sciences IT", "payer technology"],
    excludeSignals: ["fitness tips", "wellness advice", "diet trends", "mental health self-help", "consumer health gadgets", "lifestyle health content", "medical news for patients"]
  },
  {
    industry: "MarTech & SalesTech",
    mustHaveSignals: ["marketing technology", "sales technology", "marketing automation", "CRM platform", "customer data platform", "campaign orchestration", "sales enablement", "revenue operations", "lead scoring", "marketing attribution", "lifecycle marketing", "pipeline management", "demand generation", "go-to-market software", "sales analytics"],
    coreEntities: ["HubSpot", "Salesforce", "Marketo", "Segment", "Braze", "Klaviyo", "Adobe Experience Cloud", "Mailchimp", "Amplitude", "Mixpanel", "Outreach", "Gong", "Salesloft", "Pipedrive", "ZoomInfo", "Drift", "Intercom", "Iterable", "Tealium", "ActiveCampaign"],
    adjacentAllowList: ["adtech", "ecommerce marketing", "growth analytics", "SEO tools", "conversion optimization", "product marketing", "RevOps", "customer success"],
    excludeSignals: ["social media trends", "influencer marketing", "brand opinion", "viral campaigns", "creator economy", "consumer advertising"]
  },
  {
    industry: "Climate Tech",
    mustHaveSignals: ["climate technology", "carbon accounting software", "emissions tracking", "decarbonization solutions", "clean energy platforms", "sustainability reporting", "climate compliance", "ESG data platforms", "carbon credits", "energy transition", "climate risk modeling", "net-zero strategy", "environmental analytics", "climate infrastructure", "carbon reduction software"],
    coreEntities: ["Watershed", "Persefoni", "Sweep", "Patch", "Plan A", "Climeworks", "South Pole", "Tesla Energy", "Ørsted", "Vestas", "Enel Green Power", "EPA", "IEA", "UNFCCC", "SBTi", "Microsoft Sustainability"],
    adjacentAllowList: ["renewable energy", "carbon markets", "supply chain sustainability", "energy storage", "climate policy", "green finance", "industrial decarbonization"],
    excludeSignals: ["climate activism", "protest coverage", "political opinion", "weather events", "lifestyle sustainability", "consumer eco tips"]
  },
  {
    industry: "Supply Chain",
    mustHaveSignals: ["supply chain software", "logistics platform", "demand forecasting", "inventory optimization", "warehouse management system", "transportation management system", "procurement technology", "supply chain visibility", "fulfillment optimization", "logistics analytics", "supplier management", "trade compliance software", "order routing", "supply planning", "supply chain automation"],
    coreEntities: ["SAP", "Oracle", "Blue Yonder", "Manhattan Associates", "Coupa", "Flexport", "Project44", "Kinaxis", "Descartes", "Infor", "E2open", "FourKites", "o9 Solutions", "Transporeon", "Zebra Technologies", "Siemens Digital Logistics", "Körber", "JDA Software"],
    adjacentAllowList: ["manufacturing tech", "ecommerce fulfillment", "industrial IoT", "ERP systems", "warehouse robotics", "trade finance", "transportation infrastructure"],
    excludeSignals: ["consumer shipping delays", "port congestion", "fuel prices", "geopolitical trade news", "retail shortages", "logistics labor disputes"]
  },
  {
    industry: "Infrastructure",
    mustHaveSignals: ["cloud infrastructure", "compute infrastructure", "data center operations", "networking software", "storage systems", "infrastructure-as-code", "cloud security", "platform engineering", "distributed systems", "scalability architecture", "uptime reliability", "infrastructure monitoring", "container orchestration", "backend systems", "enterprise infrastructure"],
    coreEntities: ["AWS", "Microsoft Azure", "Google Cloud", "Oracle Cloud", "IBM Cloud", "Cloudflare", "Fastly", "Akamai", "VMware", "Red Hat", "HashiCorp", "Snowflake", "Datadog", "New Relic", "Elastic", "Cisco", "Juniper Networks", "Nvidia", "Intel", "DigitalOcean"],
    adjacentAllowList: ["DevOps", "cybersecurity", "data platforms", "AI infrastructure", "edge computing", "telecoms", "platform engineering", "SaaS tooling"],
    excludeSignals: ["consumer internet", "gadget launches", "social media apps", "gaming hardware", "end-user devices", "consumer tech reviews"]
  },
  {
    industry: "Social & Wellbeing",
    mustHaveSignals: ["digital wellbeing platform", "mental health technology", "social connection software", "community platforms", "wellbeing analytics", "employee wellbeing tools", "behavior change technology", "digital therapeutics", "mindfulness apps", "loneliness reduction", "wellbeing measurement", "preventative care tech", "communication", "social media"],
    coreEntities: ["Headspace", "Calm", "BetterUp", "Modern Health", "Ginger", "Talkspace", "Lyra Health", "Spring Health", "Woebot", "Happify", "Noom", "Fitbit Health", "Facebook", "Meta", "Telegram", "TikTok", "BetterHelp"],
    adjacentAllowList: ["community building", "digital therapeutics", "preventive healthcare", "lifestyle platforms", "community tools", "social media regulation", "digital privacy"],
    excludeSignals: ["self-help advice", "lifestyle blogs", "influencer wellness", "motivational content", "personal stories", "opinion pieces"]
  },
  {
    industry: "Sports & Wearables",
    mustHaveSignals: ["wearable technology", "sports analytics", "fitness tracking devices", "biometric monitoring", "performance analytics", "athlete data", "health sensors", "connected devices", "sports technology platform", "real-time tracking", "physiological metrics", "sports science software"],
    coreEntities: ["Apple Watch", "Garmin", "Whoop", "Fitbit", "Oura", "Polar", "Catapult Sports", "Strava", "Nike Training Club", "Under Armour Connected Fitness", "Peloton", "Samsung Wearables", "Google Fit", "Zepp", "Suunto"],
    adjacentAllowList: ["digital health", "wellness platforms", "IoT devices", "biomechanics", "consumer health tech", "performance coaching"],
    excludeSignals: ["sports news", "match results", "athlete gossip", "fan culture", "sports commentary", "lifestyle fitness"]
  },
  {
    industry: "Ecommerce",
    mustHaveSignals: ["ecommerce platform", "online retail software", "digital storefront", "checkout optimization", "conversion rate optimization", "inventory management", "order management system", "payment gateway", "marketplace seller tools", "ecommerce analytics", "fulfillment operations", "cart abandonment", "omnichannel commerce", "ecommerce infrastructure", "retail automation"],
    coreEntities: ["Shopify", "Amazon", "WooCommerce", "BigCommerce", "Magento", "Stripe", "PayPal", "Adyen", "Klaviyo", "Etsy", "Walmart Marketplace", "eBay", "Square", "Lightspeed", "Salesforce Commerce Cloud", "Oracle Commerce", "VTEX", "Mirakl"],
    adjacentAllowList: ["logistics technology", "last-mile delivery", "retail media networks", "digital advertising", "CRM platforms", "subscription commerce", "supply chain tech"],
    excludeSignals: ["shopping guides", "product reviews", "discount roundups", "gift guides", "fashion trends", "consumer deal alerts", "lifestyle shopping content"]
  },
  {
    industry: "LegalTech",
    mustHaveSignals: ["legal technology", "contract management software", "legal automation", "document automation", "compliance technology", "e-discovery", "legal workflow software", "regulatory compliance", "contract lifecycle management", "legal analytics", "law firm technology", "corporate legal ops", "risk management software", "case management", "legal AI"],
    coreEntities: ["Ironclad", "DocuSign", "Clio", "Relativity", "Onit", "Evisort", "Luminance", "LawGeex", "Everlaw", "Thomson Reuters", "LexisNexis", "Westlaw", "Litera", "ContractPodAI", "Wolters Kluwer"],
    adjacentAllowList: ["regtech", "compliance software", "governance risk management", "enterprise software", "contract analytics", "AI platforms", "regulation", "EU AI Act"],
    excludeSignals: ["legal advice", "court cases", "crime reporting", "political law", "personal legal disputes", "opinion pieces"]
  }
];

async function seedIndustries() {
  console.log("Seeding industries table...");
  
  for (const data of industriesData) {
    try {
      await db.insert(industries).values({
        industry: data.industry,
        mustHaveSignals: data.mustHaveSignals,
        coreEntities: data.coreEntities,
        adjacentAllowList: data.adjacentAllowList,
        excludeSignals: data.excludeSignals,
        isActive: true
      }).onConflictDoUpdate({
        target: industries.industry,
        set: {
          mustHaveSignals: data.mustHaveSignals,
          coreEntities: data.coreEntities,
          adjacentAllowList: data.adjacentAllowList,
          excludeSignals: data.excludeSignals,
          isActive: true,
          updatedAt: new Date()
        }
      });
      console.log(`Seeded industry: ${data.industry}`);
    } catch (error) {
      console.error(`Error seeding industry ${data.industry}:`, error);
    }
  }
  
  console.log("Industries seeding complete!");
}

seedIndustries().catch(console.error);
