var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import express2 from "express";
import cors from "cors";
import session from "express-session";

// server/routes.ts
import { createServer } from "http";
import bcrypt from "bcrypt";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  agentCalls: () => agentCalls,
  agentCallsRelations: () => agentCallsRelations,
  articleSummaries: () => articleSummaries,
  articleSummariesRelations: () => articleSummariesRelations,
  featureInterestClicks: () => featureInterestClicks,
  reportOutputs: () => reportOutputs,
  reportOutputsRelations: () => reportOutputsRelations,
  reportRuns: () => reportRuns,
  reportRunsRelations: () => reportRunsRelations,
  reports: () => reports,
  reportsRelations: () => reportsRelations,
  sourceIndustryMappings: () => sourceIndustryMappings,
  sourceIndustryMappingsRelations: () => sourceIndustryMappingsRelations,
  sourceRuns: () => sourceRuns,
  sourceRunsRelations: () => sourceRunsRelations,
  sources: () => sources,
  sourcesRelations: () => sourcesRelations,
  toolCalls: () => toolCalls,
  toolCallsRelations: () => toolCallsRelations,
  userProfiles: () => userProfiles,
  userProfilesRelations: () => userProfilesRelations,
  users: () => users,
  usersRelations: () => usersRelations
});
import { pgTable, serial, varchar, text, timestamp, boolean, integer, real, json } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at")
});
var userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  name: varchar("name", { length: 255 }),
  industry: varchar("industry", { length: 100 }),
  industryDefinition: text("industry_definition"),
  roleLevel: varchar("role_level", { length: 100 }),
  geography: varchar("geography", { length: 100 }),
  subtopics: json("subtopics").$type().default([]),
  exclusions: json("exclusions").$type().default([]),
  preferences: json("preferences").$type().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var sources = pgTable("sources", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  homepageUrl: varchar("homepage_url", { length: 500 }).notNull(),
  allowedDomains: json("allowed_domains").$type().default([]),
  seedRssUrls: json("seed_rss_urls").$type().default([]),
  seedSitemapUrls: json("seed_sitemap_urls").$type().default([]),
  isActive: boolean("is_active").default(true).notNull()
});
var sourceIndustryMappings = pgTable("source_industry_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  industry: varchar("industry", { length: 100 }).notNull(),
  status: varchar("status", { length: 50 }).notNull()
  // 'anchor' or 'specialist'
});
var reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  industry: varchar("industry", { length: 100 }),
  roleLevel: varchar("role_level", { length: 100 }),
  geography: varchar("geography", { length: 100 }),
  subtopics: json("subtopics").$type().default([]),
  exclusions: json("exclusions").$type().default([]),
  preferences: json("preferences").$type().default({}),
  timeWindowStart: timestamp("time_window_start"),
  timeWindowEnd: timestamp("time_window_end"),
  status: varchar("status", { length: 50 }).default("running").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message")
});
var reportRuns = pgTable("report_runs", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  appVersion: varchar("app_version", { length: 50 }),
  promptVersionSourceScrolling: varchar("prompt_version_source_scrolling", { length: 50 }),
  promptVersionInsight: varchar("prompt_version_insight", { length: 50 }),
  status: varchar("status", { length: 50 }).default("running").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
});
var sourceRuns = pgTable("source_runs", {
  id: serial("id").primaryKey(),
  reportRunId: integer("report_run_id").references(() => reportRuns.id).notNull(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  status: varchar("status", { length: 50 }).default("queued").notNull(),
  strategyUsed: varchar("strategy_used", { length: 50 }),
  articlesFound: integer("articles_found").default(0),
  articlesFetched: integer("articles_fetched").default(0),
  articlesSummarized: integer("articles_summarized").default(0),
  notes: text("notes"),
  errorCode: varchar("error_code", { length: 100 }),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at")
});
var articleSummaries = pgTable("article_summaries", {
  id: serial("id").primaryKey(),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id).notNull(),
  sourceName: varchar("source_name", { length: 255 }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  url: varchar("url", { length: 1e3 }).notNull(),
  publishedAt: timestamp("published_at"),
  topics: json("topics").$type().default([]),
  relevanceScore: real("relevance_score"),
  selectionReason: text("selection_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var reportOutputs = pgTable("report_outputs", {
  id: serial("id").primaryKey(),
  reportRunId: integer("report_run_id").references(() => reportRuns.id).notNull(),
  outputJson: json("output_json").notNull(),
  sourcesScanned: integer("sources_scanned").default(0),
  sourceCoverage: real("source_coverage"),
  executiveSummary: text("executive_summary"),
  keyTakeaways: json("key_takeaways").$type().default([]),
  whatChanged: json("what_changed").$type().default([]),
  whyItMatters: json("why_it_matters").$type().default([]),
  recommendedActions: json("recommended_actions").$type().default([]),
  reportSummaries: text("report_summaries"),
  sourcesUsed: json("sources_used").$type().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var agentCalls = pgTable("agent_calls", {
  id: serial("id").primaryKey(),
  reportRunId: integer("report_run_id").references(() => reportRuns.id).notNull(),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id),
  agentName: varchar("agent_name", { length: 50 }).notNull(),
  requestId: varchar("request_id", { length: 100 }),
  inputJson: json("input_json"),
  outputJson: json("output_json"),
  status: varchar("status", { length: 50 }).default("ok").notNull(),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at")
});
var toolCalls = pgTable("tool_calls", {
  id: serial("id").primaryKey(),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id).notNull(),
  toolName: varchar("tool_name", { length: 100 }).notNull(),
  inputJson: json("input_json"),
  outputJson: json("output_json"),
  status: varchar("status", { length: 50 }).default("ok").notNull(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at")
});
var featureInterestClicks = pgTable("feature_interest_clicks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  featureName: varchar("feature_name", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId]
  }),
  reports: many(reports)
}));
var userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id]
  })
}));
var reportsRelations = relations(reports, ({ one, many }) => ({
  user: one(users, {
    fields: [reports.userId],
    references: [users.id]
  }),
  reportRuns: many(reportRuns)
}));
var reportRunsRelations = relations(reportRuns, ({ one, many }) => ({
  report: one(reports, {
    fields: [reportRuns.reportId],
    references: [reports.id]
  }),
  sourceRuns: many(sourceRuns),
  reportOutputs: many(reportOutputs),
  agentCalls: many(agentCalls)
}));
var sourceRunsRelations = relations(sourceRuns, ({ one, many }) => ({
  reportRun: one(reportRuns, {
    fields: [sourceRuns.reportRunId],
    references: [reportRuns.id]
  }),
  source: one(sources, {
    fields: [sourceRuns.sourceId],
    references: [sources.id]
  }),
  articleSummaries: many(articleSummaries),
  agentCalls: many(agentCalls),
  toolCalls: many(toolCalls)
}));
var articleSummariesRelations = relations(articleSummaries, ({ one }) => ({
  sourceRun: one(sourceRuns, {
    fields: [articleSummaries.sourceRunId],
    references: [sourceRuns.id]
  })
}));
var reportOutputsRelations = relations(reportOutputs, ({ one }) => ({
  reportRun: one(reportRuns, {
    fields: [reportOutputs.reportRunId],
    references: [reportRuns.id]
  })
}));
var agentCallsRelations = relations(agentCalls, ({ one }) => ({
  reportRun: one(reportRuns, {
    fields: [agentCalls.reportRunId],
    references: [reportRuns.id]
  }),
  sourceRun: one(sourceRuns, {
    fields: [agentCalls.sourceRunId],
    references: [sourceRuns.id]
  })
}));
var toolCallsRelations = relations(toolCalls, ({ one }) => ({
  sourceRun: one(sourceRuns, {
    fields: [toolCalls.sourceRunId],
    references: [sourceRuns.id]
  })
}));
var sourcesRelations = relations(sources, ({ many }) => ({
  industryMappings: many(sourceIndustryMappings),
  sourceRuns: many(sourceRuns)
}));
var sourceIndustryMappingsRelations = relations(sourceIndustryMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceIndustryMappings.sourceId],
    references: [sources.id]
  })
}));

// server/db.ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
var { Pool } = pg;
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?"
  );
}
var pool = new Pool({ connectionString: process.env.DATABASE_URL });
var db = drizzle(pool, { schema: schema_exports });

// server/storage.ts
import { eq, desc } from "drizzle-orm";
var DatabaseStorage = class {
  // Users
  async getUser(id) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || void 0;
  }
  async getUserByEmail(email) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || void 0;
  }
  async createUser(insertUser) {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }
  async updateUserLastLogin(id) {
    await db.update(users).set({ lastLoginAt: /* @__PURE__ */ new Date() }).where(eq(users.id, id));
  }
  async updateUserEmail(id, email) {
    await db.update(users).set({ email }).where(eq(users.id, id));
  }
  async updateUserPassword(id, passwordHash) {
    await db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }
  // User Profiles
  async getUserProfile(userId) {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile || void 0;
  }
  async createUserProfile(profile) {
    const [created] = await db.insert(userProfiles).values(profile).returning();
    return created;
  }
  async updateUserProfile(userId, updates) {
    const [updated] = await db.update(userProfiles).set({ ...updates, updatedAt: /* @__PURE__ */ new Date() }).where(eq(userProfiles.userId, userId)).returning();
    return updated || void 0;
  }
  // Sources
  async getSources() {
    return db.select().from(sources);
  }
  async getActiveSources() {
    return db.select().from(sources).where(eq(sources.isActive, true));
  }
  async getSource(id) {
    const [source] = await db.select().from(sources).where(eq(sources.id, id));
    return source || void 0;
  }
  async createSource(source) {
    const [created] = await db.insert(sources).values(source).returning();
    return created;
  }
  async getSourcesByIndustry(industry) {
    const mappings = await db.select().from(sourceIndustryMappings).where(eq(sourceIndustryMappings.industry, industry));
    const results = [];
    for (const mapping of mappings) {
      const source = await this.getSource(mapping.sourceId);
      if (source && source.isActive) {
        results.push({ ...source, status: mapping.status });
      }
    }
    return results;
  }
  async createSourceIndustryMapping(mapping) {
    const [created] = await db.insert(sourceIndustryMappings).values(mapping).returning();
    return created;
  }
  // Reports
  async getReportsByUser(userId) {
    return db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt));
  }
  async getReport(id) {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report || void 0;
  }
  async createReport(report) {
    const [created] = await db.insert(reports).values(report).returning();
    return created;
  }
  async updateReportStatus(id, status, errorMessage) {
    await db.update(reports).set({
      status,
      errorMessage,
      completedAt: status === "complete" || status === "failed" ? /* @__PURE__ */ new Date() : void 0
    }).where(eq(reports.id, id));
  }
  // Report Runs
  async getReportRun(id) {
    const [run] = await db.select().from(reportRuns).where(eq(reportRuns.id, id));
    return run || void 0;
  }
  async getReportRunsByReport(reportId) {
    return db.select().from(reportRuns).where(eq(reportRuns.reportId, reportId)).orderBy(desc(reportRuns.id));
  }
  async createReportRun(run) {
    const [created] = await db.insert(reportRuns).values(run).returning();
    return created;
  }
  async updateReportRunStatus(id, status) {
    await db.update(reportRuns).set({
      status,
      completedAt: status === "complete" || status === "failed" ? /* @__PURE__ */ new Date() : void 0
    }).where(eq(reportRuns.id, id));
  }
  // Source Runs
  async getSourceRun(id) {
    const [run] = await db.select().from(sourceRuns).where(eq(sourceRuns.id, id));
    return run || void 0;
  }
  async getSourceRunsByReportRun(reportRunId) {
    return db.select().from(sourceRuns).where(eq(sourceRuns.reportRunId, reportRunId));
  }
  async createSourceRun(run) {
    const [created] = await db.insert(sourceRuns).values(run).returning();
    return created;
  }
  async updateSourceRun(id, updates) {
    await db.update(sourceRuns).set(updates).where(eq(sourceRuns.id, id));
  }
  // Article Summaries
  async getArticleSummariesBySourceRun(sourceRunId) {
    return db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, sourceRunId));
  }
  async getArticleSummariesByReportRun(reportRunId) {
    const runs = await this.getSourceRunsByReportRun(reportRunId);
    const runIds = runs.map((r) => r.id);
    if (runIds.length === 0) return [];
    const results = [];
    for (const runId of runIds) {
      const summaries = await db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, runId));
      results.push(...summaries);
    }
    return results;
  }
  async createArticleSummary(summary) {
    const [created] = await db.insert(articleSummaries).values(summary).returning();
    return created;
  }
  async getArticleSummariesByReport(reportId, topicFilter) {
    const runs = await this.getReportRunsByReport(reportId);
    if (runs.length === 0) return [];
    const results = [];
    for (const run of runs) {
      const summaries = await this.getArticleSummariesByReportRun(run.id);
      results.push(...summaries);
    }
    if (topicFilter) {
      const normalizedFilter = topicFilter.trim().toLowerCase();
      return results.filter(
        (summary) => summary.topics && summary.topics.some((topic) => topic.trim().toLowerCase() === normalizedFilter)
      );
    }
    return results;
  }
  async getTopicFrequenciesByReport(reportId) {
    const summaries = await this.getArticleSummariesByReport(reportId);
    const topicCounts = {};
    for (const summary of summaries) {
      if (summary.topics) {
        for (const topic of summary.topics) {
          const normalizedTopic = topic.trim();
          topicCounts[normalizedTopic] = (topicCounts[normalizedTopic] || 0) + 1;
        }
      }
    }
    return Object.entries(topicCounts).map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count);
  }
  // Report Outputs
  async getReportOutput(reportRunId) {
    const [output] = await db.select().from(reportOutputs).where(eq(reportOutputs.reportRunId, reportRunId));
    return output || void 0;
  }
  async getReportOutputByReport(reportId) {
    const runs = await this.getReportRunsByReport(reportId);
    if (runs.length === 0) return void 0;
    const latestRun = runs[0];
    return this.getReportOutput(latestRun.id);
  }
  async createReportOutput(output) {
    const [created] = await db.insert(reportOutputs).values(output).returning();
    return created;
  }
  // Agent Calls
  async createAgentCall(call) {
    const [created] = await db.insert(agentCalls).values(call).returning();
    return created;
  }
  async getAgentCallsByReportRun(reportRunId) {
    return db.select().from(agentCalls).where(eq(agentCalls.reportRunId, reportRunId));
  }
  async updateAgentCall(id, updates) {
    await db.update(agentCalls).set(updates).where(eq(agentCalls.id, id));
  }
  // Tool Calls
  async createToolCall(call) {
    const [created] = await db.insert(toolCalls).values(call).returning();
    return created;
  }
  async getToolCallsBySourceRun(sourceRunId) {
    return db.select().from(toolCalls).where(eq(toolCalls.sourceRunId, sourceRunId));
  }
  // Feature Interest Tracking
  async trackFeatureInterest(userId, featureName) {
    const [created] = await db.insert(featureInterestClicks).values({
      userId,
      featureName
    }).returning();
    return created;
  }
};
var storage = new DatabaseStorage();

// server/auth.ts
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    req.user = { id: req.session.userId };
    next();
  } else {
    res.status(401).json({ error: "unauthorized" });
  }
}
function getCurrentUserId(req) {
  return req.user?.id ?? req.session?.userId;
}
function toolAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const toolSecret = process.env.TOOL_SECRET;
  if (!toolSecret) {
    console.error("TOOL_SECRET environment variable is not set");
    return res.status(500).json({ error: "server configuration error" });
  }
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const token = authHeader.substring(7);
  if (token !== toolSecret) {
    return res.status(401).json({ error: "unauthorized" });
  }
  next();
}

// server/tools-router.ts
import { Router } from "express";
var router = Router();
var placeholderResponse = {
  schema_version: "v1",
  warnings: [],
  errors: []
};
router.use(toolAuth);
router.get("/sources", async (req, res) => {
  try {
    const { industry } = req.query;
    if (industry && typeof industry === "string") {
      const sources3 = await storage.getSourcesByIndustry(industry);
      return res.json(sources3);
    }
    const sources2 = await storage.getSources();
    res.json(sources2);
  } catch (error) {
    console.error("Error fetching sources:", error);
    res.status(500).json({ error: "Failed to fetch sources" });
  }
});
router.post("/discover_source_endpoints", (req, res) => {
  res.json(placeholderResponse);
});
router.post("/fetch_feed_items", (req, res) => {
  res.json(placeholderResponse);
});
router.post("/fetch_sitemap_urls", (req, res) => {
  res.json(placeholderResponse);
});
router.post("/discover_homepage_articles", (req, res) => {
  res.json(placeholderResponse);
});
router.post("/fetch_article", (req, res) => {
  res.json(placeholderResponse);
});
router.post("/fetch_articles_batch", (req, res) => {
  res.json(placeholderResponse);
});
var tools_router_default = router;

// server/orchestration.ts
var STUB_DELAY_MS = 500;
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function runSourceScrollingAgentForSource(sourceRunId) {
  try {
    await storage.updateSourceRun(sourceRunId, {
      status: "running",
      startedAt: /* @__PURE__ */ new Date()
    });
    await delay(STUB_DELAY_MS);
    const sourceRun = await storage.getSourceRun(sourceRunId);
    if (!sourceRun) {
      throw new Error(`Source run ${sourceRunId} not found`);
    }
    const source = await storage.getSource(sourceRun.sourceId);
    const sourceName = source?.name || "Unknown Source";
    const dummyArticles = [
      {
        sourceRunId,
        sourceName,
        title: `Breaking: Major Development in ${sourceName} Coverage`,
        summary: "This is a stub summary for testing the end-to-end flow. In production, this would contain an AI-generated summary of the article content.",
        url: `https://example.com/article-${sourceRunId}-1`,
        publishedAt: /* @__PURE__ */ new Date(),
        topics: ["Technology", "Business"],
        relevanceScore: 0.85,
        selectionReason: "High relevance to user's industry and interests"
      },
      {
        sourceRunId,
        sourceName,
        title: `Analysis: Industry Trends from ${sourceName}`,
        summary: "Another stub summary demonstrating the article summarization pipeline. Real summaries would highlight key insights and actionable information.",
        url: `https://example.com/article-${sourceRunId}-2`,
        publishedAt: /* @__PURE__ */ new Date(),
        topics: ["Market Trends", "Strategy"],
        relevanceScore: 0.78,
        selectionReason: "Matches user's selected subtopics"
      },
      {
        sourceRunId,
        sourceName,
        title: `Report: Key Metrics and Insights`,
        summary: "Third stub article summary. The source scrolling agent would analyze multiple articles and select the most relevant ones for the user's profile.",
        url: `https://example.com/article-${sourceRunId}-3`,
        publishedAt: /* @__PURE__ */ new Date(),
        topics: ["Analytics", "Performance"],
        relevanceScore: 0.72,
        selectionReason: "Contains actionable metrics relevant to PM role"
      }
    ];
    for (const article of dummyArticles) {
      await storage.createArticleSummary(article);
    }
    await storage.updateSourceRun(sourceRunId, {
      status: "ok",
      articlesFound: 10,
      articlesFetched: 5,
      articlesSummarized: 3,
      strategyUsed: "rss_feed",
      finishedAt: /* @__PURE__ */ new Date()
    });
  } catch (error) {
    console.error(`Error in source scrolling agent for source run ${sourceRunId}:`, error);
    await storage.updateSourceRun(sourceRunId, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      finishedAt: /* @__PURE__ */ new Date()
    });
    throw error;
  }
}
async function runInsightAgentForReport(reportRunId) {
  try {
    const reportRun = await storage.getReportRun(reportRunId);
    if (!reportRun) {
      throw new Error(`Report run ${reportRunId} not found`);
    }
    const report = await storage.getReport(reportRun.reportId);
    if (!report) {
      throw new Error(`Report ${reportRun.reportId} not found`);
    }
    await delay(STUB_DELAY_MS);
    const summaries = await storage.getArticleSummariesByReportRun(reportRunId);
    const sourcesUsed = [...new Set(summaries.map((s) => s.sourceName).filter(Boolean))];
    const dummyOutput = {
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      industry: report.industry,
      roleLevel: report.roleLevel,
      geography: report.geography,
      executiveSummary: `This week's intelligence report covers ${summaries.length} articles from ${sourcesUsed.length} sources relevant to your ${report.industry} focus.`,
      keyTakeaways: [
        "Market conditions show continued growth in key segments",
        "New regulatory developments may impact product roadmaps",
        "Competitor activity suggests shifting priorities toward AI integration"
      ],
      whatChanged: [
        "Funding environment stabilizing after Q3 volatility",
        "Enterprise adoption rates exceeding analyst projections",
        "Supply chain constraints easing in APAC region"
      ],
      whyItMatters: [
        "Product teams should prioritize AI feature development",
        "Regulatory compliance may require roadmap adjustments",
        "Market timing favorable for expansion initiatives"
      ],
      recommendedActions: [
        "Review competitive positioning against new market entrants",
        "Assess regulatory impact on current product features",
        "Consider partnership opportunities in emerging segments"
      ],
      articleCount: summaries.length,
      sourcesUsed
    };
    await storage.createReportOutput({
      reportRunId,
      outputJson: dummyOutput,
      sourcesScanned: sourcesUsed.length,
      sourceCoverage: 1,
      executiveSummary: dummyOutput.executiveSummary,
      keyTakeaways: dummyOutput.keyTakeaways,
      whatChanged: dummyOutput.whatChanged,
      whyItMatters: dummyOutput.whyItMatters,
      recommendedActions: dummyOutput.recommendedActions,
      sourcesUsed
    });
    await storage.updateReportRunStatus(reportRunId, "complete");
    await storage.updateReportStatus(reportRun.reportId, "complete");
  } catch (error) {
    console.error(`Error in insight agent for report run ${reportRunId}:`, error);
    const reportRun = await storage.getReportRun(reportRunId);
    if (reportRun) {
      await storage.updateReportRunStatus(reportRunId, "failed");
      await storage.updateReportStatus(
        reportRun.reportId,
        "failed",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
    throw error;
  }
}
async function runReportOrchestration(reportId, reportRunId) {
  try {
    const sourceRuns2 = await storage.getSourceRunsByReportRun(reportRunId);
    for (const sourceRun of sourceRuns2) {
      await runSourceScrollingAgentForSource(sourceRun.id);
    }
    await runInsightAgentForReport(reportRunId);
    console.log(`Report ${reportId} completed successfully`);
  } catch (error) {
    console.error(`Report orchestration failed for report ${reportId}:`, error);
    await storage.updateReportRunStatus(reportRunId, "failed");
    await storage.updateReportStatus(
      reportId,
      "failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// server/routes.ts
var SALT_ROUNDS = 10;
async function registerRoutes(app2) {
  app2.use("/api/tools", tools_router_default);
  app2.get("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const profile = await storage.getUserProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });
  app2.put("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const { name, industry, industryDefinition, roleLevel, geography, subtopics, exclusions, preferences } = req.body;
      const existingProfile = await storage.getUserProfile(userId);
      if (existingProfile) {
        const updated = await storage.updateUserProfile(userId, {
          name,
          industry,
          industryDefinition,
          roleLevel,
          geography,
          subtopics,
          exclusions,
          preferences
        });
        res.json(updated);
      } else {
        const created = await storage.createUserProfile({
          userId,
          name,
          industry,
          industryDefinition,
          roleLevel,
          geography,
          subtopics,
          exclusions,
          preferences
        });
        res.status(201).json(created);
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      res.status(500).json({ message: "Failed to save profile" });
    }
  });
  app2.patch("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const updates = req.body;
      const updated = await storage.updateUserProfile(userId, updates);
      if (!updated) {
        return res.status(404).json({ message: "Profile not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });
  app2.get("/api/sources", async (req, res) => {
    try {
      const sources2 = await storage.getActiveSources();
      res.json(sources2);
    } catch (error) {
      console.error("Error fetching sources:", error);
      res.status(500).json({ message: "Failed to fetch sources" });
    }
  });
  app2.post("/api/sources", async (req, res) => {
    try {
      const source = await storage.createSource(req.body);
      res.status(201).json(source);
    } catch (error) {
      console.error("Error creating source:", error);
      res.status(500).json({ message: "Failed to create source" });
    }
  });
  app2.get("/api/reports", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reports2 = await storage.getReportsByUser(userId);
      res.json(reports2);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });
  app2.get("/api/reports/with-outputs", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reports2 = await storage.getReportsByUser(userId);
      const reportsWithOutputs = await Promise.all(
        reports2.map(async (report) => {
          const output = await storage.getReportOutputByReport(report.id);
          return {
            id: report.id,
            createdAt: output?.createdAt || report.createdAt,
            executiveSummary: output?.executiveSummary || null,
            keyTakeaways: output?.keyTakeaways || [],
            status: report.status
          };
        })
      );
      reportsWithOutputs.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      res.json(reportsWithOutputs);
    } catch (error) {
      console.error("Error fetching reports with outputs:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });
  app2.get("/api/report/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const id = parseInt(req.params.id);
      const report = await storage.getReport(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ message: "Failed to fetch report" });
    }
  });
  app2.get("/api/report-output/:reportRunId", async (req, res) => {
    try {
      const reportRunId = parseInt(req.params.reportRunId);
      const output = await storage.getReportOutput(reportRunId);
      if (!output) {
        return res.status(404).json({ message: "Report output not found" });
      }
      res.json(output);
    } catch (error) {
      console.error("Error fetching report output:", error);
      res.status(500).json({ message: "Failed to fetch report output" });
    }
  });
  app2.get("/api/reports/:reportId/summaries", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reportId = parseInt(req.params.reportId);
      const topicFilter = req.query.topic;
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const summaries = await storage.getArticleSummariesByReport(reportId, topicFilter);
      const reportRuns2 = await storage.getReportRunsByReport(reportId);
      const latestRun = reportRuns2[0];
      let sourceProgress = { completed: 0, total: 0, sources: [] };
      if (latestRun) {
        const sourceRuns2 = await storage.getSourceRunsByReportRun(latestRun.id);
        const completedSources = sourceRuns2.filter((sr) => sr.status === "ok" || sr.status === "failed");
        sourceProgress = {
          completed: completedSources.length,
          total: sourceRuns2.length,
          sources: await Promise.all(sourceRuns2.map(async (sr) => {
            const source = await storage.getSource(sr.sourceId);
            const srSummaries = await storage.getArticleSummariesBySourceRun(sr.id);
            return {
              name: source?.name || "Unknown",
              status: sr.status || "queued",
              articleCount: srSummaries.length
            };
          }))
        };
      }
      res.json({
        summaries,
        progress: sourceProgress,
        reportStatus: report.status
      });
    } catch (error) {
      console.error("Error fetching summaries:", error);
      res.status(500).json({ message: "Failed to fetch summaries" });
    }
  });
  app2.get("/api/reports/:reportId/topics", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reportId = parseInt(req.params.reportId);
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const topics = await storage.getTopicFrequenciesByReport(reportId);
      res.json(topics);
    } catch (error) {
      console.error("Error fetching topics:", error);
      res.status(500).json({ message: "Failed to fetch topics" });
    }
  });
  app2.get("/api/summaries/:reportRunId", async (req, res) => {
    try {
      const reportRunId = parseInt(req.params.reportRunId);
      const summaries = await storage.getArticleSummariesByReportRun(reportRunId);
      res.json(summaries);
    } catch (error) {
      console.error("Error fetching summaries:", error);
      res.status(500).json({ message: "Failed to fetch summaries" });
    }
  });
  app2.get("/api/reports/:reportId/insights", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reportId = parseInt(req.params.reportId);
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const output = await storage.getReportOutputByReport(reportId);
      if (!output) {
        return res.status(404).json({ message: "No insights available for this report" });
      }
      res.json(output);
    } catch (error) {
      console.error("Error fetching report insights:", error);
      res.status(500).json({ message: "Failed to fetch report insights" });
    }
  });
  app2.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const user = await storage.createUser({
        email,
        passwordHash
      });
      req.session.userId = user.id;
      res.status(201).json({ id: user.id, email: user.email });
    } catch (error) {
      console.error("Error registering user:", error);
      res.status(500).json({ message: "Failed to register user" });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      const user = await storage.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      await storage.updateUserLastLogin(user.id);
      req.session.userId = user.id;
      res.json({ id: user.id, email: user.email });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });
  app2.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });
  app2.get("/api/auth/me", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const profile = await storage.getUserProfile(userId);
      res.json({
        id: user.id,
        email: user.email,
        profile: profile || null
      });
    } catch (error) {
      console.error("Error getting current user:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });
  app2.patch("/api/auth/email", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const { newEmail, currentPassword } = req.body;
      if (!newEmail || !currentPassword) {
        return res.status(400).json({ message: "New email and current password are required" });
      }
      const user = await storage.getUser(userId);
      if (!user || !user.passwordHash) {
        return res.status(404).json({ message: "User not found" });
      }
      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      const existingUser = await storage.getUserByEmail(newEmail);
      if (existingUser && existingUser.id !== userId) {
        return res.status(400).json({ message: "Email already in use" });
      }
      await storage.updateUserEmail(userId, newEmail);
      res.json({ message: "Email updated successfully", email: newEmail });
    } catch (error) {
      console.error("Error updating email:", error);
      res.status(500).json({ message: "Failed to update email" });
    }
  });
  app2.patch("/api/auth/password", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      const user = await storage.getUser(userId);
      if (!user || !user.passwordHash) {
        return res.status(404).json({ message: "User not found" });
      }
      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await storage.updateUserPassword(userId, newPasswordHash);
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error updating password:", error);
      res.status(500).json({ message: "Failed to update password" });
    }
  });
  app2.post("/api/onboarding/complete", async (req, res) => {
    try {
      const { email, password, name, industry, industryDefinition, subtopics, roleLevel, geography } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      if (!name) {
        return res.status(400).json({ message: "Name is required" });
      }
      if (!industry) {
        return res.status(400).json({ message: "Industry is required" });
      }
      if (!subtopics || subtopics.length === 0) {
        return res.status(400).json({ message: "At least one topic is required" });
      }
      if (!roleLevel) {
        return res.status(400).json({ message: "Role level is required" });
      }
      if (!geography) {
        return res.status(400).json({ message: "Geography is required" });
      }
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const user = await storage.createUser({
        email,
        passwordHash
      });
      const profile = await storage.createUserProfile({
        userId: user.id,
        name,
        industry,
        industryDefinition: industryDefinition || null,
        subtopics,
        roleLevel,
        geography
      });
      req.session.userId = user.id;
      res.status(201).json({
        user: { id: user.id, email: user.email },
        profile: { id: profile.id, name: profile.name, industry: profile.industry }
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });
  app2.post("/api/track/feature-interest", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      const { featureName } = req.body;
      if (!featureName) {
        return res.status(400).json({ message: "Feature name is required" });
      }
      await storage.trackFeatureInterest(userId || null, featureName);
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error tracking feature interest:", error);
      res.status(500).json({ message: "Failed to track interest" });
    }
  });
  app2.post("/api/reports", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.id;
      const profile = await storage.getUserProfile(userId);
      if (!profile || !profile.industry) {
        return res.status(400).json({ error: "User profile with industry required" });
      }
      const industrySources = await storage.getSourcesByIndustry(profile.industry);
      if (industrySources.length === 0) {
        return res.status(400).json({ error: "No sources available for your industry" });
      }
      const report = await storage.createReport({
        userId,
        industry: profile.industry,
        roleLevel: profile.roleLevel,
        geography: profile.geography,
        subtopics: profile.subtopics || [],
        exclusions: profile.exclusions || [],
        preferences: profile.preferences || {},
        status: "running"
      });
      const reportRun = await storage.createReportRun({
        reportId: report.id,
        status: "running"
      });
      const sourcesToUse = industrySources.slice(0, 5);
      for (const source of sourcesToUse) {
        await storage.createSourceRun({
          reportRunId: reportRun.id,
          sourceId: source.id,
          status: "queued"
        });
      }
      res.json({
        report_id: report.id,
        run_id: reportRun.id,
        status: "running"
      });
      runReportOrchestration(report.id, reportRun.id).catch((err) => {
        console.error("Background orchestration failed:", err);
      });
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).json({ error: "Failed to create report" });
    }
  });
  app2.get("/api/reports/:report_id/status", isAuthenticated, async (req, res) => {
    try {
      const reportId = parseInt(req.params.report_id);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: "Invalid report ID" });
      }
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }
      if (report.userId !== req.user.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
      res.json({ status: report.status });
    } catch (error) {
      console.error("Error getting report status:", error);
      res.status(500).json({ error: "Failed to get report status" });
    }
  });
  app2.get("/api/reports/:report_id", isAuthenticated, async (req, res) => {
    try {
      const reportId = parseInt(req.params.report_id);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: "Invalid report ID" });
      }
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }
      if (report.userId !== req.user.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
      if (report.status !== "complete") {
        return res.json({ status: report.status });
      }
      const output = await storage.getReportOutputByReport(reportId);
      if (!output) {
        return res.json({ status: "running" });
      }
      res.json(output.outputJson);
    } catch (error) {
      console.error("Error getting report:", error);
      res.status(500).json({ error: "Failed to get report" });
    }
  });
  app2.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
async function setupVite(app2, server) {
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: { server }
    },
    appType: "spa"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      if (url.startsWith("/api")) {
        return next();
      }
      let template = fs.readFileSync(
        path.resolve(__dirname, "..", "index.html"),
        "utf-8"
      );
      template = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(template);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path.resolve(__dirname, "..", "build");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (req, res, next) => {
    const url = req.originalUrl;
    if (url.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
app.use(cors());
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || "newsably-secret-key-change-in-production",
  resave: false,
  saveUninitialized: false,
  proxy: process.env.NODE_ENV === "production",
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1e3
    // 24 hours
  }
}));
app.use((req, res, next) => {
  const start = Date.now();
  const path2 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path2.startsWith("/api")) {
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      console.log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = 5e3;
  server.listen({
    port,
    host: "0.0.0.0"
  }, () => {
    console.log(`Server running on port ${port}`);
  });
})();
