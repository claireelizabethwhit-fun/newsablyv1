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
import crypto2 from "crypto";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  agentCalls: () => agentCalls,
  agentCallsRelations: () => agentCallsRelations,
  articleSummaries: () => articleSummaries,
  articleSummariesRelations: () => articleSummariesRelations,
  featureInterestClicks: () => featureInterestClicks,
  passwordResetTokens: () => passwordResetTokens,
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
  sourceScrollingJobs: () => sourceScrollingJobs,
  sourceScrollingJobsRelations: () => sourceScrollingJobsRelations,
  sources: () => sources,
  sourcesRelations: () => sourcesRelations,
  toolCalls: () => toolCalls,
  toolCallsRelations: () => toolCallsRelations,
  userProfiles: () => userProfiles,
  userProfilesRelations: () => userProfilesRelations,
  users: () => users,
  usersRelations: () => usersRelations
});
import { pgTable, serial, varchar, text, timestamp, boolean, integer, real, json, unique } from "drizzle-orm/pg-core";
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
  reportId: integer("report_id"),
  runId: integer("run_id"),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id),
  requestId: varchar("request_id", { length: 100 }),
  sourceName: varchar("source_name", { length: 255 }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  url: varchar("url", { length: 1e3 }).notNull(),
  publishedAt: varchar("published_at", { length: 20 }),
  topics: json("topics").$type().default([]),
  relevanceScore: real("relevance_score"),
  selectionReason: text("selection_reason"),
  evidenceUrls: json("evidence_urls").$type().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  uniqueSourceRunUrl: unique().on(table.sourceRunId, table.url)
}));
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
var passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tokenHash: varchar("token_hash", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var sourceScrollingJobs = pgTable("source_scrolling_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  triggerType: varchar("trigger_type", { length: 50 }).notNull(),
  // 'onboarding' | 'preferences_update' | 'weekly'
  priority: integer("priority").notNull(),
  // 1=onboarding (highest), 2=preferences_update, 3=weekly (lowest)
  scheduledFor: timestamp("scheduled_for").notNull(),
  status: varchar("status", { length: 50 }).default("queued").notNull(),
  // 'queued' | 'running' | 'completed' | 'completed_with_errors' | 'failed'
  // Locking
  lockedAt: timestamp("locked_at"),
  lockedBy: varchar("locked_by", { length: 100 }),
  heartbeatAt: timestamp("heartbeat_at"),
  // Retry
  attempts: integer("attempts").default(0).notNull(),
  maxAttempts: integer("max_attempts").default(3).notNull(),
  nextRetryAt: timestamp("next_retry_at"),
  lastError: text("last_error"),
  // Execution metadata
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  durationMs: integer("duration_ms"),
  // Results
  sourceResults: json("source_results").$type().default([]),
  reportId: integer("report_id").references(() => reports.id),
  runId: integer("run_id").references(() => reportRuns.id),
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId]
  }),
  reports: many(reports),
  sourceScrollingJobs: many(sourceScrollingJobs)
}));
var sourceScrollingJobsRelations = relations(sourceScrollingJobs, ({ one }) => ({
  user: one(users, {
    fields: [sourceScrollingJobs.userId],
    references: [users.id]
  }),
  report: one(reports, {
    fields: [sourceScrollingJobs.reportId],
    references: [reports.id]
  }),
  reportRun: one(reportRuns, {
    fields: [sourceScrollingJobs.runId],
    references: [reportRuns.id]
  })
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
import { eq, desc, and, inArray, sql } from "drizzle-orm";
var TRIGGER_PRIORITY = {
  onboarding: 1,
  preferences_update: 2,
  weekly: 3
};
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
  async getArticleSummaryCountByReport(reportId) {
    const summaries = await this.getArticleSummariesByReport(reportId);
    return summaries.length;
  }
  async storeArticleSummary(data) {
    if (data.sourceRunId != null) {
      const existing = await db.select().from(articleSummaries).where(and(
        eq(articleSummaries.sourceRunId, data.sourceRunId),
        eq(articleSummaries.url, data.url)
      )).limit(1);
      if (existing.length > 0) {
        return { id: existing[0].id, isDuplicate: true };
      }
    }
    const [created] = await db.insert(articleSummaries).values({
      reportId: data.reportId,
      runId: data.runId,
      sourceRunId: data.sourceRunId,
      requestId: data.requestId,
      sourceName: data.sourceName,
      url: data.url,
      title: data.title,
      summary: data.summary,
      publishedAt: data.publishedAt,
      topics: data.topics,
      relevanceScore: data.relevanceScore,
      selectionReason: data.selectionReason,
      evidenceUrls: data.evidenceUrls
    }).returning();
    return { id: created.id, isDuplicate: false };
  }
  async listArticleSummaries(filters) {
    const conditions = [];
    if (filters.reportId != null) {
      conditions.push(eq(articleSummaries.reportId, filters.reportId));
    }
    if (filters.runId != null) {
      conditions.push(eq(articleSummaries.runId, filters.runId));
    }
    if (filters.sourceRunId != null) {
      conditions.push(eq(articleSummaries.sourceRunId, filters.sourceRunId));
    }
    if (conditions.length === 0) {
      return [];
    }
    return db.select().from(articleSummaries).where(and(...conditions)).orderBy(desc(articleSummaries.relevanceScore), desc(articleSummaries.createdAt)).limit(filters.limit);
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
  // Password Reset Tokens
  async createPasswordResetToken(token) {
    const [created] = await db.insert(passwordResetTokens).values(token).returning();
    return created;
  }
  async getPasswordResetTokenByHash(tokenHash) {
    const [token] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash));
    return token || void 0;
  }
  async markPasswordResetTokenUsed(id) {
    await db.update(passwordResetTokens).set({ usedAt: /* @__PURE__ */ new Date() }).where(eq(passwordResetTokens.id, id));
  }
  async invalidateUserPasswordResetTokens(userId) {
    await db.update(passwordResetTokens).set({ usedAt: /* @__PURE__ */ new Date() }).where(eq(passwordResetTokens.userId, userId));
  }
  async deleteUserAccount(userId) {
    await db.transaction(async (tx) => {
      const userReports = await tx.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
      const reportIds = userReports.map((r) => r.id);
      if (reportIds.length > 0) {
        const userReportRuns = await tx.select({ id: reportRuns.id }).from(reportRuns).where(inArray(reportRuns.reportId, reportIds));
        const reportRunIds = userReportRuns.map((rr) => rr.id);
        if (reportRunIds.length > 0) {
          const userSourceRuns = await tx.select({ id: sourceRuns.id }).from(sourceRuns).where(inArray(sourceRuns.reportRunId, reportRunIds));
          const sourceRunIds = userSourceRuns.map((sr) => sr.id);
          if (sourceRunIds.length > 0) {
            await tx.delete(toolCalls).where(inArray(toolCalls.sourceRunId, sourceRunIds));
            await tx.delete(articleSummaries).where(inArray(articleSummaries.sourceRunId, sourceRunIds));
          }
          await tx.delete(agentCalls).where(inArray(agentCalls.reportRunId, reportRunIds));
          await tx.delete(reportOutputs).where(inArray(reportOutputs.reportRunId, reportRunIds));
          await tx.delete(sourceRuns).where(inArray(sourceRuns.reportRunId, reportRunIds));
        }
        await tx.delete(reportRuns).where(inArray(reportRuns.reportId, reportIds));
      }
      await tx.delete(reports).where(eq(reports.userId, userId));
      await tx.delete(featureInterestClicks).where(eq(featureInterestClicks.userId, userId));
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
      await tx.delete(sourceScrollingJobs).where(eq(sourceScrollingJobs.userId, userId));
      await tx.delete(userProfiles).where(eq(userProfiles.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));
    });
  }
  // Source Scrolling Jobs (Job Queue)
  async enqueueJob(userId, triggerType, scheduledFor = /* @__PURE__ */ new Date()) {
    const priority = TRIGGER_PRIORITY[triggerType];
    try {
      const [job] = await db.insert(sourceScrollingJobs).values({
        userId,
        triggerType,
        priority,
        scheduledFor,
        status: "queued"
      }).onConflictDoNothing().returning();
      return job || null;
    } catch (error) {
      const errorMsg = error.message || "";
      if (errorMsg.includes("duplicate") || errorMsg.includes("unique")) {
        return null;
      }
      throw error;
    }
  }
  async claimJobs(workerId, limit = 2) {
    const now = /* @__PURE__ */ new Date();
    const result = await db.execute(sql`
      UPDATE source_scrolling_jobs
      SET 
        status = 'running',
        locked_at = ${now},
        locked_by = ${workerId},
        started_at = ${now},
        heartbeat_at = ${now},
        attempts = attempts + 1,
        updated_at = ${now}
      WHERE id IN (
        SELECT id FROM source_scrolling_jobs
        WHERE status = 'queued'
          AND (next_retry_at IS NULL OR next_retry_at <= ${now})
          AND locked_at IS NULL
        ORDER BY priority ASC, scheduled_for ASC
        FOR UPDATE SKIP LOCKED
        LIMIT ${limit}
      )
      RETURNING *
    `);
    return result.rows || [];
  }
  async updateJobHeartbeat(jobId) {
    await db.update(sourceScrollingJobs).set({
      heartbeatAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq(sourceScrollingJobs.id, jobId));
  }
  async completeJob(jobId, data) {
    const job = await this.getJob(jobId);
    const now = /* @__PURE__ */ new Date();
    const durationMs = job?.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    await db.update(sourceScrollingJobs).set({
      status: data.status,
      sourceResults: data.sourceResults,
      reportId: data.reportId,
      runId: data.runId,
      finishedAt: now,
      durationMs,
      lockedAt: null,
      lockedBy: null,
      updatedAt: now
    }).where(eq(sourceScrollingJobs.id, jobId));
  }
  async failJob(jobId, error, sourceResults) {
    const job = await this.getJob(jobId);
    if (!job) return;
    const now = /* @__PURE__ */ new Date();
    const durationMs = job.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    const attempts = job.attempts;
    const maxAttempts = job.maxAttempts;
    if (attempts < maxAttempts) {
      const backoffMinutes = Math.pow(4, attempts - 1);
      const nextRetryAt = new Date(now.getTime() + backoffMinutes * 60 * 1e3);
      await db.update(sourceScrollingJobs).set({
        status: "queued",
        lastError: error,
        sourceResults: sourceResults || job.sourceResults,
        nextRetryAt,
        lockedAt: null,
        lockedBy: null,
        finishedAt: now,
        durationMs,
        updatedAt: now
      }).where(eq(sourceScrollingJobs.id, jobId));
    } else {
      await db.update(sourceScrollingJobs).set({
        status: "failed",
        lastError: error,
        sourceResults: sourceResults || job.sourceResults,
        finishedAt: now,
        durationMs,
        lockedAt: null,
        lockedBy: null,
        updatedAt: now
      }).where(eq(sourceScrollingJobs.id, jobId));
    }
  }
  async cleanupStuckJobs(staleMinutes = 5) {
    const staleThreshold = new Date(Date.now() - staleMinutes * 60 * 1e3);
    const result = await db.execute(sql`
      UPDATE source_scrolling_jobs
      SET 
        status = 'queued',
        locked_at = NULL,
        locked_by = NULL,
        next_retry_at = NOW() + INTERVAL '1 minute',
        last_error = 'Job timed out (worker likely crashed)',
        updated_at = NOW()
      WHERE status = 'running'
        AND locked_at < ${staleThreshold}
      RETURNING id
    `);
    return (result.rows || []).length;
  }
  async getActiveUsersForWeeklyJobs() {
    const usersWithProfiles = await db.select({ userId: userProfiles.userId }).from(userProfiles).where(sql`${userProfiles.industry} IS NOT NULL`);
    return usersWithProfiles.map((u) => u.userId);
  }
  async getJob(jobId) {
    const [job] = await db.select().from(sourceScrollingJobs).where(eq(sourceScrollingJobs.id, jobId));
    return job || void 0;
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

// server/tool-handlers.ts
import * as cheerio from "cheerio";
import Parser from "rss-parser";

// server/tool-utils.ts
var DEFAULTS = {
  TIMEOUT_MS: 1e4,
  MAX_ITEMS: 50,
  MAX_ITEMS_IN_WINDOW: 40,
  MAX_ITEMS_IN_WINDOW_HARD_MAX: 50,
  MAX_REQUESTS_PER_TOOL_CALL: 5,
  MAX_REQUESTS_HARD_MAX: 10,
  MAX_CHARS: 5e3,
  MAX_CHARS_HARD_MAX: 1e4,
  MAX_CANDIDATES_PER_TYPE: 50,
  MAX_CANDIDATES_PER_TYPE_HARD_MAX: 100,
  MAX_DISCOVERED_URLS: 300,
  MAX_ARTICLES_TO_FETCH: 25,
  MAX_ARTICLES_TO_SUMMARIZE: 8
};
function extractDomain(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
function isDomainAllowed(url, allowedDomains) {
  const domain = extractDomain(url);
  if (!domain) return false;
  const normalizedAllowed = allowedDomains.map((d) => d.replace(/^www\./, "").toLowerCase());
  const normalizedDomain = domain.toLowerCase();
  return normalizedAllowed.some(
    (allowed) => normalizedDomain === allowed || normalizedDomain.endsWith("." + allowed)
  );
}
async function safeFetch(url, options = {}) {
  const {
    timeoutMs = DEFAULTS.TIMEOUT_MS,
    allowedDomains = [],
    checkRedirect = true
  } = options;
  if (allowedDomains.length > 0 && !isDomainAllowed(url, allowedDomains)) {
    return {
      ok: false,
      status: 0,
      error: `URL domain not in allowed_domains: ${extractDomain(url)}`
    };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: checkRedirect ? "follow" : "manual",
      headers: {
        "User-Agent": "Newsably/1.0 (News Aggregator)",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      }
    });
    clearTimeout(timeout);
    const finalUrl = response.url;
    if (checkRedirect && allowedDomains.length > 0 && !isDomainAllowed(finalUrl, allowedDomains)) {
      return {
        ok: false,
        status: response.status,
        error: `Redirected to off-domain URL: ${extractDomain(finalUrl)}`,
        finalUrl
      };
    }
    const text2 = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      text: text2,
      finalUrl
    };
  } catch (error) {
    clearTimeout(timeout);
    if (error.name === "AbortError") {
      return {
        ok: false,
        status: 0,
        error: `Request timed out after ${timeoutMs}ms`
      };
    }
    return {
      ok: false,
      status: 0,
      error: error.message
    };
  }
}
function normalizeDate(dateStr) {
  if (!dateStr) return null;
  try {
    const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    if (isNaN(date.getTime())) return null;
    return date.toISOString().split("T")[0];
  } catch {
    return null;
  }
}
function isDateInWindow(dateStr, startDate, endDate) {
  if (!dateStr) return false;
  return dateStr >= startDate && dateStr <= endDate;
}
function getDefaultTimeWindow() {
  const now = /* @__PURE__ */ new Date();
  const endDate = now.toISOString().split("T")[0];
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const startDate = sevenDaysAgo.toISOString().split("T")[0];
  return { start_date: startDate, end_date: endDate };
}
var RequestCounter = class {
  constructor(max = DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL) {
    this.count = 0;
    this.max = Math.min(max, DEFAULTS.MAX_REQUESTS_HARD_MAX);
  }
  canMakeRequest() {
    return this.count < this.max;
  }
  increment() {
    this.count++;
  }
  getCount() {
    return this.count;
  }
  getRemaining() {
    return Math.max(0, this.max - this.count);
  }
};
function truncateText(text2, maxChars) {
  if (text2.length <= maxChars) return text2;
  return text2.slice(0, maxChars) + "...";
}
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// server/contracts/tool-schemas.ts
import { z } from "zod";
var schemaVersionSchema = z.literal("v1").optional().describe(
  "Schema version (optional, server defaults to 'v1')"
);
var requestContextSchema = z.object({
  request_id: z.string().optional().describe("Request ID for tracing (optional, server generates UUID if missing)"),
  report_id: z.string().describe("Report ID (required)"),
  run_id: z.string().describe("Run ID (required)"),
  source_run_id: z.string().optional().describe("Source run ID (optional)")
}).describe("Context for the request");
var allowedDomainsSchema = z.array(z.string()).min(1).describe(
  "List of allowed domains for URL validation (required, at least one)"
);
var timeWindowSchema = z.object({
  start_date: z.string().describe("Start date in YYYY-MM-DD format (inclusive)"),
  end_date: z.string().describe("End date in YYYY-MM-DD format (inclusive)")
}).optional().describe("Time window for filtering items (optional, defaults to last 7 days)");
var discoverSourceEndpointsInputSchema = z.object({
  schema_version: schemaVersionSchema,
  homepage_url: z.string().describe("Homepage URL to discover feeds from (required)"),
  allowed_domains: allowedDomainsSchema,
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000, max: 30000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 5, max: 10)"),
  max_candidates_per_type: z.number().optional().describe("Max candidates per type (optional, default: 50, max: 100)")
});
var fetchFeedItemsInputSchema = z.object({
  schema_version: schemaVersionSchema,
  feed_url: z.string().describe("The RSS/Atom feed URL to fetch (required)"),
  allowed_domains: allowedDomainsSchema,
  time_window: timeWindowSchema,
  max_items: z.number().optional().describe("Max total items to inspect (optional, default: 200, max: 500)"),
  max_items_in_window: z.number().optional().describe("Max items to return within time window (optional, default: 40, max: 50)"),
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 5, max: 10)")
});
var fetchArticleInputSchema = z.object({
  schema_version: schemaVersionSchema,
  url: z.string().describe("The article URL to fetch (required)"),
  allowed_domains: allowedDomainsSchema,
  max_chars: z.number().optional().describe("Max characters to extract (optional, default: 5000, max: 10000)"),
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 1, max: 10)")
});
var storeArticleSummaryInputSchema = z.object({
  schema_version: schemaVersionSchema,
  request_context: z.object({
    request_id: z.string().optional().describe("Request ID for tracing (optional, server generates UUID)"),
    report_id: z.string().describe("Report ID (required)"),
    run_id: z.string().describe("Run ID (required)"),
    source_run_id: z.string().optional().describe("Source run ID (optional)")
  }).describe("Context for the request"),
  source: z.object({
    name: z.string().describe("Source name (required, e.g., TechCrunch)")
  }).describe("Source information"),
  article: z.object({
    url: z.string().describe("Article URL (required)"),
    title: z.string().describe("Article title (required)"),
    published_at: z.string().optional().describe("Published date YYYY-MM-DD (optional, server defaults to null)"),
    topics: z.array(z.string()).max(6).optional().describe("Topics/tags (optional, default: [], max: 6)"),
    relevance_score: z.number().min(0).max(1).optional().describe("Relevance score 0-1 (optional, default: 0)"),
    selection_reason: z.string().optional().describe("Why this article was selected (optional, default: '')"),
    summary: z.string().describe("Article summary (required)"),
    evidence_urls: z.array(z.string()).max(1).optional().describe("Evidence URLs (optional, server auto-fills with [article.url])")
  }).describe("Article data to store")
});
var listArticleSummariesInputSchema = z.object({
  schema_version: schemaVersionSchema,
  request_context: z.object({
    report_id: z.string().describe("Report ID (required)"),
    run_id: z.string().describe("Run ID (required)"),
    source_run_id: z.string().optional().describe("Filter to specific source run (optional)")
  }).describe("Context for the query"),
  limit: z.number().min(1).max(500).optional().describe("Max items to return (optional, default: 200, max: 500)")
});
var toolResponseSchema = z.object({
  schema_version: z.literal("v1"),
  status_code: z.number(),
  warnings: z.array(z.string()),
  errors: z.array(z.string()),
  notes: z.array(z.string()),
  data: z.unknown()
});

// server/contracts/defaults.ts
import { randomUUID } from "crypto";
function ensureRequestId(requestId) {
  return requestId || randomUUID();
}
function normalizeDate2(dateStr) {
  if (!dateStr || dateStr.trim() === "") {
    return null;
  }
  return dateStr.trim();
}
function normalizeEvidenceUrls(evidenceUrls, articleUrl) {
  const canonical = [articleUrl];
  if (!evidenceUrls || evidenceUrls.length === 0) {
    return { evidence_urls: canonical, warning: null };
  }
  if (evidenceUrls.length !== 1) {
    return {
      evidence_urls: canonical,
      warning: `evidence_urls had ${evidenceUrls.length} items, expected 1; overwritten to [article.url]`
    };
  }
  const providedUrl = evidenceUrls[0];
  try {
    new URL(providedUrl);
  } catch {
    return {
      evidence_urls: canonical,
      warning: `evidence_urls[0] was invalid URL; overwritten to [article.url]`
    };
  }
  if (providedUrl !== articleUrl) {
    return {
      evidence_urls: canonical,
      warning: `evidence_overridden: evidence_urls[0] differed from article.url; set to [article.url]`
    };
  }
  return { evidence_urls: evidenceUrls, warning: null };
}
function toFiniteNumberOrDefault(value, defaultVal) {
  if (value === void 0 || value === null) {
    return defaultVal;
  }
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : defaultVal;
}
function clampNumber(value, defaultVal, max) {
  const n = toFiniteNumberOrDefault(value, defaultVal);
  return Math.min(Math.max(n, 0), max);
}
function parseIntId(value, fieldName) {
  if (value === void 0 || value === null || value.trim() === "") {
    return { value: null, error: `${fieldName} is required` };
  }
  const trimmed = value.trim();
  const parsed = parseInt(trimmed, 10);
  if (!Number.isFinite(parsed)) {
    return {
      value: null,
      error: `${fieldName} must be a numeric integer (received "${trimmed}"). Use actual database IDs, not string keys.`
    };
  }
  if (String(parsed) !== trimmed && !/^-?\d+$/.test(trimmed)) {
    return {
      value: null,
      error: `${fieldName} must be a numeric integer (received "${trimmed}"). Use actual database IDs, not string keys.`
    };
  }
  return { value: parsed, error: null };
}
function parseOptionalIntId(value, fieldName) {
  if (value === void 0 || value === null || value.trim() === "") {
    return { value: null, error: null };
  }
  return parseIntId(value, fieldName);
}
function normalizeArticleForStorage(article) {
  const warnings = [];
  const { evidence_urls, warning: evidenceWarning } = normalizeEvidenceUrls(
    article.evidence_urls,
    article.url
  );
  if (evidenceWarning) {
    warnings.push(evidenceWarning);
  }
  let topics = article.topics || [];
  if (topics.length > 6) {
    warnings.push(`Trimmed topics from ${topics.length} to 6`);
    topics = topics.slice(0, 6);
  }
  const normalized = {
    url: article.url,
    title: article.title,
    summary: article.summary,
    published_at: normalizeDate2(article.published_at),
    topics,
    relevance_score: toFiniteNumberOrDefault(article.relevance_score, 0),
    selection_reason: article.selection_reason ?? "",
    evidence_urls
  };
  return { article: normalized, warnings };
}
function normalizeRequestContext(context) {
  return {
    request_id: ensureRequestId(context.request_id),
    report_id: context.report_id,
    run_id: context.run_id,
    source_run_id: context.source_run_id || null
  };
}

// server/tool-handlers.ts
var rssParser = new Parser({
  timeout: DEFAULTS.TIMEOUT_MS,
  headers: {
    "User-Agent": "Newsably/1.0 (News Aggregator)"
  }
});
function createResponse(statusCode, data, warnings = [], errors = [], notes = []) {
  return {
    schema_version: "v1",
    status_code: statusCode,
    warnings,
    errors,
    notes,
    ...data !== void 0 && { data }
  };
}
function logToolCall(tool, params, result) {
  const p = params;
  console.log(`[TOOL] ${tool}`, {
    url: p.url || p.feed_url || p.homepage_url,
    status_code: result.status_code,
    ...result.duration_ms !== void 0 && { duration_ms: result.duration_ms },
    ...result.itemCount !== void 0 && { items_in_window: result.itemCount },
    ...result.rejected && { rejected: result.rejected },
    ...result.error_code && { error_code: result.error_code }
  });
}
function createEmptyDiscoveryResult(maxCandidates) {
  return {
    robots_txt: { checked: false, status: "not_implemented" },
    homepage_discovery: {
      checked: false,
      discovered_feeds: [],
      discovered_sitemaps: [],
      total_feeds_found: 0,
      total_sitemaps_found: 0,
      max_candidates_per_type: maxCandidates,
      requests_made: 0
    }
  };
}
async function discoverSourceEndpoints(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  const maxCandidates = clamp(params.max_candidates_per_type ?? DEFAULTS.MAX_CANDIDATES_PER_TYPE, 1, DEFAULTS.MAX_CANDIDATES_PER_TYPE_HARD_MAX);
  try {
    const { homepage_url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const maxRequests = clamp(params.max_requests_per_tool_call ?? DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    const requestCounter = new RequestCounter(maxRequests);
    if (!homepage_url) {
      errors.push("homepage_url is required");
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_url" });
      return createResponse(400, {
        homepage_url: null,
        allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates)
      }, warnings, errors, notes);
    }
    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required (at least one domain)");
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, {
        homepage_url,
        allowed_domains: [],
        ...createEmptyDiscoveryResult(maxCandidates)
      }, warnings, errors, notes);
    }
    if (!isDomainAllowed(homepage_url, allowed_domains)) {
      errors.push(`homepage_url domain not in allowed_domains`);
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, {
        homepage_url,
        allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates)
      }, warnings, errors, notes);
    }
    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("discover_source_endpoints", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, {
        homepage_url,
        allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates)
      }, warnings, errors, notes);
    }
    requestCounter.increment();
    const result = await safeFetch(homepage_url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains
    });
    if (!result.ok) {
      errors.push(result.error || `Failed to fetch homepage: HTTP ${result.status}`);
      logToolCall("discover_source_endpoints", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime, error_code: "fetch_failed" });
      return createResponse(result.status || 500, {
        homepage_url,
        allowed_domains,
        robots_txt: { checked: false, status: "not_implemented" },
        homepage_discovery: {
          checked: false,
          discovered_feeds: [],
          discovered_sitemaps: [],
          total_feeds_found: 0,
          total_sitemaps_found: 0,
          max_candidates_per_type: maxCandidates,
          requests_made: requestCounter.getCount()
        }
      }, warnings, errors, notes);
    }
    const $ = cheerio.load(result.text || "");
    const discoveredFeeds = [];
    const discoveredSitemaps = [];
    $('link[type="application/rss+xml"], link[type="application/atom+xml"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href) {
        try {
          const absoluteUrl = new URL(href, homepage_url).toString();
          if (isDomainAllowed(absoluteUrl, allowed_domains)) {
            discoveredFeeds.push(absoluteUrl);
          } else {
            warnings.push(`Skipped off-domain feed: ${absoluteUrl}`);
          }
        } catch {
          warnings.push(`Invalid feed URL: ${href}`);
        }
      }
    });
    $('link[rel="sitemap"], a[href*="sitemap"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href && href.includes("sitemap")) {
        try {
          const absoluteUrl = new URL(href, homepage_url).toString();
          if (isDomainAllowed(absoluteUrl, allowed_domains)) {
            if (!discoveredSitemaps.includes(absoluteUrl)) {
              discoveredSitemaps.push(absoluteUrl);
            }
          }
        } catch {
          warnings.push(`Invalid sitemap URL: ${href}`);
        }
      }
    });
    const domain = extractDomain(homepage_url);
    if (domain) {
      const sources2 = await storage.getSources();
      const matchingSource = sources2.find((s) => {
        const sourceDomain = extractDomain(s.homepageUrl);
        return sourceDomain === domain;
      });
      if (matchingSource) {
        const sourceFeeds = matchingSource.seedRssUrls || [];
        const sourceSitemaps = matchingSource.seedSitemapUrls || [];
        sourceFeeds.forEach((feed) => {
          if (!discoveredFeeds.includes(feed)) {
            discoveredFeeds.push(feed);
            notes.push(`Added feed from database: ${feed}`);
          }
        });
        sourceSitemaps.forEach((sitemap) => {
          if (!discoveredSitemaps.includes(sitemap)) {
            discoveredSitemaps.push(sitemap);
            notes.push(`Added sitemap from database: ${sitemap}`);
          }
        });
      }
    }
    const totalFeeds = discoveredFeeds.length;
    const totalSitemaps = discoveredSitemaps.length;
    const cappedFeeds = discoveredFeeds.slice(0, maxCandidates);
    const cappedSitemaps = discoveredSitemaps.slice(0, maxCandidates);
    if (totalFeeds > maxCandidates) {
      notes.push(`Capped feeds from ${totalFeeds} to ${maxCandidates} (max_candidates_per_type)`);
    }
    if (totalSitemaps > maxCandidates) {
      notes.push(`Capped sitemaps from ${totalSitemaps} to ${maxCandidates} (max_candidates_per_type)`);
    }
    notes.push(`Discovered ${totalFeeds} feeds and ${totalSitemaps} sitemaps, returning ${cappedFeeds.length} feeds and ${cappedSitemaps.length} sitemaps`);
    logToolCall("discover_source_endpoints", params, { status_code: 200, itemCount: cappedFeeds.length, duration_ms: Date.now() - startTime });
    return createResponse(200, {
      homepage_url,
      allowed_domains,
      robots_txt: { checked: false, status: "not_implemented" },
      homepage_discovery: {
        checked: true,
        discovered_feeds: cappedFeeds,
        discovered_sitemaps: cappedSitemaps,
        total_feeds_found: totalFeeds,
        total_sitemaps_found: totalSitemaps,
        max_candidates_per_type: maxCandidates,
        requests_made: requestCounter.getCount()
      }
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in discoverSourceEndpoints:", error);
    errors.push(error.message);
    logToolCall("discover_source_endpoints", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, {
      homepage_url: params.homepage_url || null,
      allowed_domains: params.allowed_domains || [],
      ...createEmptyDiscoveryResult(maxCandidates)
    }, warnings, errors, notes);
  }
}
async function fetchFeedItems(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const { feed_url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const timeWindow = params.time_window || getDefaultTimeWindow();
    const maxItems = clamp(params.max_items ?? 200, 1, 500);
    const maxItemsInWindow = clamp(params.max_items_in_window ?? DEFAULTS.MAX_ITEMS_IN_WINDOW, 1, DEFAULTS.MAX_ITEMS_IN_WINDOW_HARD_MAX);
    const maxRequests = clamp(params.max_requests_per_tool_call ?? DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    const requestCounter = new RequestCounter(maxRequests);
    const rejected = {
      missing_date: 0,
      out_of_window: 0,
      off_domain: 0,
      invalid_url: 0
    };
    if (!feed_url) {
      errors.push("feed_url is required");
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_feed_url" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required and must contain at least one domain");
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    if (!isDomainAllowed(feed_url, allowed_domains)) {
      errors.push(`feed_url domain not in allowed_domains`);
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("fetch_feed_items", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, void 0, warnings, errors, notes);
    }
    requestCounter.increment();
    let feed;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout_ms);
      feed = await rssParser.parseURL(feed_url);
      clearTimeout(timeoutId);
    } catch (parseError) {
      errors.push(`Failed to parse feed: ${parseError.message}`);
      logToolCall("fetch_feed_items", params, { status_code: 502, duration_ms: Date.now() - startTime, rejected, error_code: "parse_failed" });
      return createResponse(502, { parsed_ok: false, items: [], rejected }, warnings, errors, notes);
    }
    const items = [];
    let inspectedCount = 0;
    for (const entry of feed.items) {
      if (inspectedCount >= maxItems) {
        notes.push(`Stopped after inspecting max_items (${maxItems})`);
        break;
      }
      inspectedCount++;
      if (items.length >= maxItemsInWindow) {
        notes.push(`Collected max_items_in_window (${maxItemsInWindow}), stopping early`);
        break;
      }
      let itemUrl = entry.link || entry.guid;
      if (!itemUrl) {
        rejected.invalid_url++;
        continue;
      }
      itemUrl = itemUrl.trim();
      try {
        new URL(itemUrl);
      } catch {
        rejected.invalid_url++;
        continue;
      }
      if (allowed_domains.length > 0 && !isDomainAllowed(itemUrl, allowed_domains)) {
        rejected.off_domain++;
        continue;
      }
      const publishedAt = normalizeDate(entry.pubDate || entry.isoDate);
      if (!publishedAt) {
        rejected.missing_date++;
        continue;
      }
      if (!isDateInWindow(publishedAt, timeWindow.start_date, timeWindow.end_date)) {
        rejected.out_of_window++;
        continue;
      }
      items.push({
        title: entry.title || "Untitled",
        url: itemUrl,
        published_at: publishedAt,
        guid: entry.guid,
        description: entry.contentSnippet ? truncateText(entry.contentSnippet, 500) : void 0
      });
    }
    notes.push(`Feed: ${feed.title || "Unknown"}`);
    notes.push(`Time window: ${timeWindow.start_date} to ${timeWindow.end_date}`);
    notes.push(`Inspected ${inspectedCount} items, ${items.length} in window`);
    logToolCall("fetch_feed_items", params, { status_code: 200, duration_ms: Date.now() - startTime, itemCount: items.length, rejected });
    return createResponse(200, {
      parsed_ok: true,
      feed_title: feed.title,
      feed_url,
      time_window: timeWindow,
      items,
      items_in_window: items.length,
      items_inspected: inspectedCount,
      rejected,
      requests_made: requestCounter.getCount()
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in fetchFeedItems:", error);
    errors.push(error.message);
    logToolCall("fetch_feed_items", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, void 0, warnings, errors, notes);
  }
}
async function fetchArticle(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const { url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const maxChars = clamp(params.max_chars ?? DEFAULTS.MAX_CHARS, 100, DEFAULTS.MAX_CHARS_HARD_MAX);
    const maxRequests = clamp(params.max_requests_per_tool_call ?? 1, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    const requestCounter = new RequestCounter(maxRequests);
    if (!url) {
      errors.push("url is required");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_url" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required and must contain at least one domain");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    if (!isDomainAllowed(url, allowed_domains)) {
      errors.push(`URL domain not in allowed_domains: ${extractDomain(url)}`);
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, void 0, warnings, errors, notes);
    }
    let urlPath;
    try {
      urlPath = new URL(url).pathname;
    } catch {
      errors.push("Invalid URL format");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_url" });
      return createResponse(400, { extracted_ok: false }, warnings, errors, notes);
    }
    const badUrlPatterns = [
      /^\/(tag|category|author|page|search|topics|archive)\//i,
      // Non-article paths
      /\.(jpg|jpeg|png|gif|pdf|mp3|mp4|webp|svg)$/i
      // Media files
    ];
    if (badUrlPatterns.some((pattern) => pattern.test(urlPath))) {
      errors.push("URL appears to be a non-article path");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "bad_url_pattern" });
      return createResponse(400, { extracted_ok: false }, warnings, errors, notes);
    }
    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("fetch_article", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, void 0, warnings, errors, notes);
    }
    requestCounter.increment();
    const result = await safeFetch(url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains
    });
    if (!result.ok) {
      errors.push(result.error || `Failed to fetch article: HTTP ${result.status}`);
      logToolCall("fetch_article", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime, error_code: "fetch_failed" });
      return createResponse(result.status || 500, { extracted_ok: false }, warnings, errors, notes);
    }
    const $ = cheerio.load(result.text || "");
    $("script, style, nav, footer, header, aside, .advertisement, .ads, .social-share, .comments").remove();
    $(`
      [class*='newsletter'], [class*='subscribe'], [class*='subscription'],
      [class*='signup'], [class*='sign-up'], [class*='email-capture'],
      [class*='related'], [class*='recommended'], [class*='more-stories'],
      [class*='trending'], [class*='popular'], [class*='also-read'],
      [id*='newsletter'], [id*='subscribe'], [id*='related'],
      .promo, .cta, .callout, .author-bio, .bio-card,
      [data-component='newsletter'], [data-testid*='newsletter'],
      form[action*='subscribe'], form[action*='newsletter']
    `.replace(/\s+/g, " ")).remove();
    let title = null;
    const ogTitle = $('meta[property="og:title"]').attr("content");
    const htmlTitle = $("title").text();
    const h1Title = $("h1").first().text();
    title = ogTitle || htmlTitle || h1Title || null;
    if (title) title = title.trim();
    let publishedAt = null;
    $('script[type="application/ld+json"]').each((_, el) => {
      if (publishedAt) return;
      try {
        const json2 = JSON.parse($(el).html() || "");
        const datePublished = json2.datePublished || Array.isArray(json2) && json2[0]?.datePublished;
        if (datePublished) {
          publishedAt = normalizeDate(datePublished);
        }
      } catch {
      }
    });
    if (!publishedAt) {
      const metaDate = $('meta[property="article:published_time"]').attr("content") || $('meta[name="pubdate"]').attr("content") || $('meta[name="date"]').attr("content");
      if (metaDate) {
        publishedAt = normalizeDate(metaDate);
      }
    }
    if (!publishedAt) {
      const timeEl = $("time[datetime]").first().attr("datetime");
      if (timeEl) {
        publishedAt = normalizeDate(timeEl);
      }
    }
    let paragraphs = [];
    const articleEl = $("article");
    if (articleEl.length > 0) {
      articleEl.find("p").each((_, el) => {
        const text2 = $(el).text().trim();
        if (text2.length > 20) {
          paragraphs.push(text2);
        }
      });
    }
    if (paragraphs.length === 0) {
      $("main p, .content p, .article-body p, .post-content p, [class*='article'] p").each((_, el) => {
        const text2 = $(el).text().trim();
        if (text2.length > 20) {
          paragraphs.push(text2);
        }
      });
    }
    if (paragraphs.length === 0) {
      $("p").each((_, el) => {
        const text2 = $(el).text().trim();
        if (text2.length > 30) {
          paragraphs.push(text2);
        }
      });
    }
    const boilerplatePatterns = [
      /^(subscribe|sign up|newsletter|get our|join our|follow us)/i,
      /^(read more|related|also read|you may also|recommended)/i,
      /^(share this|share on|tweet this|email this)/i,
      /^(advertisement|sponsored|promoted)/i,
      /^(comments|leave a comment|post a comment)/i,
      /(subscribe now|sign up now|get the newsletter)/i,
      /(your email address|enter your email)/i,
      /^(tags:|topics:|categories:)/i,
      /^(published|updated|written by|by\s+[A-Z])/i
    ];
    paragraphs = paragraphs.filter(
      (p) => !boilerplatePatterns.some((pattern) => pattern.test(p))
    );
    const SHORT_LINE_THRESHOLD = 80;
    const MIN_CONSECUTIVE_SHORT = 3;
    let trailingShortCount = 0;
    for (let i = paragraphs.length - 1; i >= 0; i--) {
      if (paragraphs[i].length < SHORT_LINE_THRESHOLD) {
        trailingShortCount++;
      } else {
        break;
      }
    }
    if (trailingShortCount >= MIN_CONSECUTIVE_SHORT) {
      paragraphs = paragraphs.slice(0, paragraphs.length - trailingShortCount);
      notes.push(`Removed ${trailingShortCount} trailing short lines (likely related links)`);
    }
    let extractedText = paragraphs.join("\n\n");
    const originalLength = extractedText.length;
    const truncated = originalLength > maxChars;
    if (truncated) {
      extractedText = extractedText.slice(0, maxChars);
      const lastPeriod = extractedText.lastIndexOf(".");
      if (lastPeriod > maxChars * 0.8) {
        extractedText = extractedText.slice(0, lastPeriod + 1);
      }
    }
    const article = {
      url: result.finalUrl || url,
      title,
      published_at: publishedAt,
      extracted_text: extractedText,
      text_length: extractedText.length,
      truncated
    };
    notes.push(`Extracted ${paragraphs.length} paragraphs`);
    if (truncated) {
      notes.push(`Text truncated from ${originalLength} to ${extractedText.length} chars`);
    }
    if (publishedAt) {
      notes.push(`Published date: ${publishedAt}`);
    } else {
      warnings.push("Could not extract published date");
    }
    logToolCall("fetch_article", params, { status_code: 200, duration_ms: Date.now() - startTime });
    return createResponse(200, {
      extracted_ok: true,
      article,
      requests_made: requestCounter.getCount()
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in fetchArticle:", error);
    errors.push(error.message);
    logToolCall("fetch_article", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { extracted_ok: false }, warnings, errors, notes);
  }
}
async function fetchSitemapUrls(params) {
  return createResponse(501, [], [], ["Sitemap fetching not yet implemented - Phase 2"], []);
}
async function discoverHomepageArticles(params) {
  return createResponse(501, [], [], ["Homepage discovery not yet implemented - Phase 2"], []);
}
async function fetchArticlesBatch(params) {
  return createResponse(501, [], [], ["Batch article fetching not yet implemented - Phase 2"], []);
}
async function storeArticleSummary(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const { request_context, source, article } = params;
    if (!request_context?.report_id) {
      errors.push("request_context.report_id is required");
    }
    if (!request_context?.run_id) {
      errors.push("request_context.run_id is required");
    }
    if (!source?.name) {
      errors.push("source.name is required");
    }
    if (!article?.url) {
      errors.push("article.url is required");
    }
    if (!article?.title) {
      errors.push("article.title is required");
    }
    if (!article?.summary) {
      errors.push("article.summary is required");
    }
    if (errors.length > 0) {
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    try {
      new URL(article.url);
    } catch {
      errors.push("article.url is not a valid URL");
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_url" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    if (article.relevance_score !== void 0 && (article.relevance_score < 0 || article.relevance_score > 1)) {
      errors.push("article.relevance_score must be between 0 and 1");
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_relevance_score" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    const normalizedContext = normalizeRequestContext({
      request_id: request_context.request_id,
      report_id: request_context.report_id,
      run_id: request_context.run_id,
      source_run_id: request_context.source_run_id
    });
    const { article: normalizedArticle, warnings: articleWarnings } = normalizeArticleForStorage({
      url: article.url,
      title: article.title,
      summary: article.summary,
      published_at: article.published_at,
      topics: article.topics,
      relevance_score: article.relevance_score,
      selection_reason: article.selection_reason,
      evidence_urls: article.evidence_urls
    });
    warnings.push(...articleWarnings);
    const reportIdResult = parseIntId(normalizedContext.report_id, "request_context.report_id");
    const runIdResult = parseIntId(normalizedContext.run_id, "request_context.run_id");
    const sourceRunIdResult = parseOptionalIntId(normalizedContext.source_run_id, "request_context.source_run_id");
    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
    }
    if (runIdResult.error) {
      errors.push(runIdResult.error);
    }
    if (sourceRunIdResult.error) {
      errors.push(sourceRunIdResult.error);
    }
    if (errors.length > 0) {
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_id_format" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    const reportId = reportIdResult.value;
    const runId = runIdResult.value;
    let sourceRunId = sourceRunIdResult.value;
    let result;
    try {
      result = await storage.storeArticleSummary({
        reportId,
        runId,
        sourceRunId,
        requestId: normalizedContext.request_id,
        sourceName: source.name,
        url: normalizedArticle.url,
        title: normalizedArticle.title,
        summary: normalizedArticle.summary,
        publishedAt: normalizedArticle.published_at || "",
        topics: normalizedArticle.topics,
        relevanceScore: normalizedArticle.relevance_score,
        selectionReason: normalizedArticle.selection_reason,
        evidenceUrls: normalizedArticle.evidence_urls
      });
    } catch (dbError) {
      const errorMsg = dbError.message || "";
      if (errorMsg.includes("source_run_id") && errorMsg.includes("foreign key")) {
        warnings.push(`source_run_id ${sourceRunId} not found in source_runs table; storing without source_run_id`);
        sourceRunId = null;
        result = await storage.storeArticleSummary({
          reportId,
          runId,
          sourceRunId: null,
          requestId: normalizedContext.request_id,
          sourceName: source.name,
          url: normalizedArticle.url,
          title: normalizedArticle.title,
          summary: normalizedArticle.summary,
          publishedAt: normalizedArticle.published_at || "",
          topics: normalizedArticle.topics,
          relevanceScore: normalizedArticle.relevance_score,
          selectionReason: normalizedArticle.selection_reason,
          evidenceUrls: normalizedArticle.evidence_urls
        });
      } else {
        throw dbError;
      }
    }
    notes.push(`Stored article summary with ID ${result.id}`);
    logToolCall("store_article_summary", params, {
      status_code: 200,
      duration_ms: Date.now() - startTime,
      itemCount: 1
    });
    return createResponse(200, {
      id: `article_${result.id}`
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in storeArticleSummary:", error);
    errors.push(error.message);
    logToolCall("store_article_summary", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { id: null }, warnings, errors, notes);
  }
}
async function listArticleSummaries(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const { request_context } = params;
    if (!request_context?.report_id) {
      errors.push("request_context.report_id is required");
    }
    if (!request_context?.run_id) {
      errors.push("request_context.run_id is required");
    }
    if (errors.length > 0) {
      logToolCall("list_article_summaries", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { items: [] }, warnings, errors, notes);
    }
    const reportIdResult = parseIntId(request_context.report_id, "request_context.report_id");
    const runIdResult = parseIntId(request_context.run_id, "request_context.run_id");
    const sourceRunIdResult = parseOptionalIntId(request_context?.source_run_id, "request_context.source_run_id");
    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
    }
    if (runIdResult.error) {
      errors.push(runIdResult.error);
    }
    if (sourceRunIdResult.error) {
      errors.push(sourceRunIdResult.error);
    }
    if (errors.length > 0) {
      logToolCall("list_article_summaries", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_id_format" });
      return createResponse(400, { items: [] }, warnings, errors, notes);
    }
    const limit = clampNumber(params.limit, 200, 500);
    const reportId = reportIdResult.value;
    const runId = runIdResult.value;
    const sourceRunId = sourceRunIdResult.value;
    const items = await storage.listArticleSummaries({
      reportId,
      runId,
      sourceRunId,
      limit
    });
    notes.push(`Retrieved ${items.length} article summaries`);
    logToolCall("list_article_summaries", params, {
      status_code: 200,
      duration_ms: Date.now() - startTime,
      itemCount: items.length
    });
    return createResponse(200, { items }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in listArticleSummaries:", error);
    errors.push(error.message);
    logToolCall("list_article_summaries", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { items: [] }, warnings, errors, notes);
  }
}
var toolHandlers = {
  discover_source_endpoints: discoverSourceEndpoints,
  fetch_feed_items: fetchFeedItems,
  fetch_sitemap_urls: fetchSitemapUrls,
  discover_homepage_articles: discoverHomepageArticles,
  fetch_article: fetchArticle,
  fetch_articles_batch: fetchArticlesBatch,
  store_article_summary: storeArticleSummary,
  list_article_summaries: listArticleSummaries
};

// server/tools-router.ts
var router = Router();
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
router.post("/discover_source_endpoints", async (req, res) => {
  const result = await discoverSourceEndpoints(req.body);
  res.json(result);
});
router.post("/fetch_feed_items", async (req, res) => {
  const result = await fetchFeedItems(req.body);
  res.json(result);
});
router.post("/fetch_sitemap_urls", async (req, res) => {
  const result = await fetchSitemapUrls(req.body);
  res.json(result);
});
router.post("/discover_homepage_articles", async (req, res) => {
  const result = await discoverHomepageArticles(req.body);
  res.json(result);
});
router.post("/fetch_article", async (req, res) => {
  const result = await fetchArticle(req.body);
  res.json(result);
});
router.post("/fetch_articles_batch", async (req, res) => {
  const result = await fetchArticlesBatch(req.body);
  res.json(result);
});
router.post("/store_article_summary", async (req, res) => {
  const result = await storeArticleSummary(req.body);
  res.json(result);
});
router.post("/list_article_summaries", async (req, res) => {
  const result = await listArticleSummaries(req.body);
  res.json(result);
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

// server/email.ts
import { Resend } from "resend";
var resend = new Resend(process.env.RESEND_API_KEY);
var FROM_EMAIL = "Newsably <onboarding@resend.dev>";
async function sendPasswordResetEmail(toEmail, resetToken, baseUrl) {
  const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [toEmail],
      subject: "Reset your Newsably password",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background-color: #F8F9FA;">
          <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
              <div style="text-align: center; margin-bottom: 32px;">
                <div style="width: 56px; height: 56px; background: #1F6FEB; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center;">
                  <span style="color: white; font-size: 24px;">N</span>
                </div>
              </div>
              
              <h1 style="color: #0F172A; font-size: 24px; font-weight: 600; text-align: center; margin: 0 0 16px 0;">
                Reset your password
              </h1>
              
              <p style="color: #64748B; font-size: 16px; line-height: 1.6; text-align: center; margin: 0 0 32px 0;">
                We received a request to reset your password. Click the button below to create a new password.
              </p>
              
              <div style="text-align: center; margin-bottom: 32px;">
                <a href="${resetUrl}" style="display: inline-block; background: #1F6FEB; color: white; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-weight: 500; font-size: 16px;">
                  Reset Password
                </a>
              </div>
              
              <p style="color: #94A3B8; font-size: 14px; text-align: center; margin: 0 0 16px 0;">
                This link will expire in 1 hour.
              </p>
              
              <p style="color: #94A3B8; font-size: 14px; text-align: center; margin: 0;">
                If you didn't request a password reset, you can safely ignore this email.
              </p>
              
              <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 32px 0;">
              
              <p style="color: #CBD5E1; font-size: 12px; text-align: center; margin: 0;">
                If the button doesn't work, copy and paste this link into your browser:
                <br>
                <a href="${resetUrl}" style="color: #1F6FEB; text-decoration: none; word-break: break-all;">${resetUrl}</a>
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    });
    if (error) {
      console.error("Resend error:", error);
      return { success: false, error: error.message };
    }
    console.log("Password reset email sent:", data?.id);
    return { success: true };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { success: false, error: "Failed to send email" };
  }
}

// server/mcp-server.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z as z2 } from "zod";
function createMcpServer() {
  const server = new McpServer({
    name: "newsably-tools",
    version: "1.0.0"
  });
  server.tool(
    "discover_source_endpoints",
    "Discover available news source endpoints (RSS feeds, sitemaps) from a homepage URL. Returns structured robots_txt and homepage_discovery objects.",
    discoverSourceEndpointsInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: discover_source_endpoints");
      const result = await toolHandlers.discover_source_endpoints(params);
      console.log("[MCP] discover_source_endpoints completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "fetch_feed_items",
    "Fetch and parse items from an RSS or Atom feed URL, filtered by time window (defaults to last 7 days).",
    fetchFeedItemsInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_feed_items");
      const result = await toolHandlers.fetch_feed_items(params);
      console.log("[MCP] fetch_feed_items completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "fetch_sitemap_urls",
    "Fetch URLs from a sitemap XML file. (Phase 2 - Not yet implemented)",
    {
      sitemap_url: z2.string().optional().describe("The sitemap URL to fetch"),
      limit: z2.number().optional().describe("Maximum number of URLs to return")
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_sitemap_urls");
      const result = await toolHandlers.fetch_sitemap_urls(params);
      console.log("[MCP] fetch_sitemap_urls completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "discover_homepage_articles",
    "Discover article links from a news site homepage. (Phase 2 - Not yet implemented)",
    {
      homepage_url: z2.string().optional().describe("The homepage URL to scrape"),
      selectors: z2.string().optional().describe("CSS selectors to find article links")
    },
    async (params) => {
      console.log("[MCP] Tool invoked: discover_homepage_articles");
      const result = await toolHandlers.discover_homepage_articles(params);
      console.log("[MCP] discover_homepage_articles completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "fetch_article",
    "Fetch and extract content from a single article URL. Extracts title, published date, and main text.",
    fetchArticleInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_article");
      const result = await toolHandlers.fetch_article(params);
      console.log("[MCP] fetch_article completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "fetch_articles_batch",
    "Fetch and extract content from multiple article URLs in batch. (Phase 2 - Not yet implemented)",
    {
      urls: z2.array(z2.string()).optional().describe("Array of article URLs to fetch")
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_articles_batch");
      const result = await toolHandlers.fetch_articles_batch(params);
      console.log("[MCP] fetch_articles_batch completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "store_article_summary",
    "Store ONE article summary into the database. Server auto-fills optional fields (schema_version, request_id, evidence_urls, etc). Returns the stored article ID.",
    storeArticleSummaryInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: store_article_summary");
      const result = await toolHandlers.store_article_summary(params);
      console.log("[MCP] store_article_summary completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "list_article_summaries",
    "List stored article summaries for a given report/run. Returns summaries ordered by relevance_score desc then created_at desc.",
    listArticleSummariesInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: list_article_summaries");
      const result = await toolHandlers.list_article_summaries(params);
      console.log("[MCP] list_article_summaries completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  return server;
}

// server/job-worker.ts
import crypto from "crypto";
function generateUUID() {
  return crypto.randomUUID();
}
var DEFAULT_WORKFLOW_ID = "wf_6968f81ddfe08190944fe4fe4dee1a1d02954009604f5688";
var DEFAULT_OPENAI_API_URL = "https://api.openai.com/v1/responses";
function getWorkflowId() {
  return process.env.SOURCE_SCROLLING_WORKFLOW_ID || DEFAULT_WORKFLOW_ID;
}
function getOpenAIApiUrl() {
  return process.env.OPENAI_API_URL || DEFAULT_OPENAI_API_URL;
}
var WORKER_CONFIG = {
  POLL_INTERVAL_MS: 1e4,
  JOBS_PER_TICK: 2,
  MAX_CONCURRENT_OPENAI_CALLS: 10,
  STUCK_JOB_THRESHOLD_MINUTES: 5,
  HEARTBEAT_INTERVAL_MS: 3e4,
  MIN_SOURCES_FOR_SUCCESS: 3
};
var Semaphore = class {
  constructor(permits) {
    this.waitQueue = [];
    this.permits = permits;
  }
  async acquire() {
    if (this.permits > 0) {
      this.permits--;
      return;
    }
    return new Promise((resolve) => {
      this.waitQueue.push(resolve);
    });
  }
  release() {
    if (this.waitQueue.length > 0) {
      const next = this.waitQueue.shift();
      next?.();
    } else {
      this.permits++;
    }
  }
};
var openAISemaphore = new Semaphore(WORKER_CONFIG.MAX_CONCURRENT_OPENAI_CALLS);
function formatDateUTC(date) {
  return date.toISOString().split("T")[0];
}
function getTimeWindow() {
  const now = /* @__PURE__ */ new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 7);
  return {
    start_date: formatDateUTC(startDate),
    end_date: formatDateUTC(endDate)
  };
}
function buildAgentPayload(requestId, reportId, runId, sourceRunId, source, profile) {
  return {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      report_id: reportId,
      run_id: runId,
      source_run_id: sourceRunId
    },
    source: {
      name: source.name,
      homepage_url: source.homepageUrl,
      allowed_domains: source.allowedDomains || [],
      seed_rss_urls: source.seedRssUrls || [],
      seed_sitemap_urls: source.seedSitemapUrls || []
    },
    time_window: getTimeWindow(),
    profile: {
      subtopics: profile.subtopics || [],
      industry_definition: profile.industryDefinition || profile.industry || "",
      exclusions: profile.exclusions || []
    },
    constraints: {
      max_discovered_urls: DEFAULTS.MAX_DISCOVERED_URLS,
      max_articles_to_fetch: DEFAULTS.MAX_ARTICLES_TO_FETCH,
      max_articles_to_summarize: DEFAULTS.MAX_ARTICLES_TO_SUMMARIZE,
      max_article_chars: DEFAULTS.MAX_CHARS
    }
  };
}
async function callOpenAIWorkflow(payload) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { success: false, error: "OPENAI_API_KEY not configured" };
  }
  await openAISemaphore.acquire();
  try {
    const response = await fetch(getOpenAIApiUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        workflow_id: getWorkflowId(),
        input: payload
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `OpenAI API error: ${response.status} - ${errorText}` };
    }
    const result = await response.json();
    return {
      success: true,
      agentRunId: result.id || result.run_id || "unknown"
    };
  } catch (error) {
    return { success: false, error: `Network error: ${error.message}` };
  } finally {
    openAISemaphore.release();
  }
}
async function processJob(job, workerId) {
  console.log(`[WORKER ${workerId}] Processing job ${job.id} for user ${job.userId} (${job.triggerType})`);
  const profile = await storage.getUserProfile(job.userId);
  if (!profile || !profile.industry) {
    await storage.failJob(job.id, "User profile not found or missing industry");
    return;
  }
  const sources2 = await storage.getSourcesByIndustry(profile.industry);
  if (sources2.length === 0) {
    await storage.failJob(job.id, `No sources found for industry: ${profile.industry}`);
    return;
  }
  const timeWindow = getTimeWindow();
  const report = await storage.createReport({
    userId: job.userId,
    industry: profile.industry,
    roleLevel: profile.roleLevel || void 0,
    geography: profile.geography || void 0,
    subtopics: profile.subtopics || [],
    exclusions: profile.exclusions || [],
    preferences: profile.preferences || {},
    timeWindowStart: new Date(timeWindow.start_date),
    timeWindowEnd: new Date(timeWindow.end_date),
    status: "running"
  });
  const reportRun = await storage.createReportRun({
    reportId: report.id,
    appVersion: "1.0.0",
    promptVersionSourceScrolling: "v1",
    status: "running"
  });
  const sourceResults = sources2.slice(0, 5).map((s) => ({
    sourceId: s.id,
    sourceName: s.name,
    status: "pending"
  }));
  const heartbeatInterval = setInterval(async () => {
    try {
      await storage.updateJobHeartbeat(job.id);
    } catch (e) {
      console.error(`[WORKER ${workerId}] Heartbeat failed for job ${job.id}:`, e);
    }
  }, WORKER_CONFIG.HEARTBEAT_INTERVAL_MS);
  try {
    const sourceRunPromises = sources2.slice(0, 5).map(async (source, index) => {
      const sourceRun = await storage.createSourceRun({
        reportRunId: reportRun.id,
        sourceId: source.id,
        status: "running",
        startedAt: /* @__PURE__ */ new Date()
      });
      sourceResults[index].status = "running";
      const requestId = generateUUID();
      const payload = buildAgentPayload(
        requestId,
        report.id,
        reportRun.id,
        sourceRun.id,
        source,
        profile
      );
      const result = await callOpenAIWorkflow(payload);
      if (result.success) {
        sourceResults[index].status = "completed";
        sourceResults[index].agentRunId = result.agentRunId;
        await storage.updateSourceRun(sourceRun.id, {
          status: "completed",
          finishedAt: /* @__PURE__ */ new Date()
        });
      } else {
        sourceResults[index].status = "failed";
        sourceResults[index].error = result.error;
        await storage.updateSourceRun(sourceRun.id, {
          status: "failed",
          errorMessage: result.error,
          finishedAt: /* @__PURE__ */ new Date()
        });
      }
      return result;
    });
    await Promise.all(sourceRunPromises);
    const completedCount = sourceResults.filter((r) => r.status === "completed").length;
    const failedCount = sourceResults.filter((r) => r.status === "failed").length;
    console.log(`[WORKER ${workerId}] Job ${job.id} finished: ${completedCount}/5 sources completed, ${failedCount}/5 failed`);
    if (completedCount >= WORKER_CONFIG.MIN_SOURCES_FOR_SUCCESS) {
      const status = failedCount > 0 ? "completed_with_errors" : "completed";
      await storage.completeJob(job.id, {
        status,
        sourceResults,
        reportId: report.id,
        runId: reportRun.id
      });
      await storage.updateReportRunStatus(reportRun.id, status === "completed" ? "complete" : "complete");
      await storage.updateReportStatus(report.id, status === "completed" ? "complete" : "complete");
    } else {
      const errors = sourceResults.filter((r) => r.error).map((r) => `${r.sourceName}: ${r.error}`).join("; ");
      await storage.failJob(job.id, `Only ${completedCount}/5 sources completed. Errors: ${errors}`, sourceResults);
      await storage.updateReportRunStatus(reportRun.id, "failed");
      await storage.updateReportStatus(report.id, "failed", errors);
    }
  } finally {
    clearInterval(heartbeatInterval);
  }
}
var isRunning = false;
var workerInterval = null;
async function workerTick(workerId) {
  try {
    const stuckCount = await storage.cleanupStuckJobs(WORKER_CONFIG.STUCK_JOB_THRESHOLD_MINUTES);
    if (stuckCount > 0) {
      console.log(`[WORKER ${workerId}] Cleaned up ${stuckCount} stuck jobs`);
    }
    const jobs = await storage.claimJobs(workerId, WORKER_CONFIG.JOBS_PER_TICK);
    if (jobs.length === 0) {
      return;
    }
    console.log(`[WORKER ${workerId}] Claimed ${jobs.length} jobs`);
    for (const job of jobs) {
      try {
        await processJob(job, workerId);
      } catch (error) {
        console.error(`[WORKER ${workerId}] Error processing job ${job.id}:`, error);
        await storage.failJob(job.id, `Unexpected error: ${error.message}`);
      }
    }
  } catch (error) {
    console.error(`[WORKER ${workerId}] Worker tick error:`, error);
  }
}
function startWorker() {
  if (isRunning) {
    console.log("[WORKER] Worker already running");
    return;
  }
  const workerId = `worker-${process.pid}-${Date.now()}`;
  console.log(`[WORKER] Starting job worker: ${workerId}`);
  isRunning = true;
  workerTick(workerId);
  workerInterval = setInterval(() => {
    workerTick(workerId);
  }, WORKER_CONFIG.POLL_INTERVAL_MS);
}
async function enqueueWeeklyJobs() {
  const userIds = await storage.getActiveUsersForWeeklyJobs();
  let enqueuedCount = 0;
  for (const userId of userIds) {
    const job = await storage.enqueueJob(userId, "weekly");
    if (job) {
      enqueuedCount++;
    }
  }
  console.log(`[WEEKLY] Enqueued ${enqueuedCount} weekly jobs for ${userIds.length} active users`);
  return enqueuedCount;
}

// server/routes.ts
async function enqueueJobAsync(userId, triggerType) {
  try {
    const job = await storage.enqueueJob(userId, triggerType);
    if (job) {
      console.log(`[JOB QUEUE] Enqueued ${triggerType} job ${job.id} for user ${userId}`);
    } else {
      console.log(`[JOB QUEUE] Skipped duplicate ${triggerType} job for user ${userId}`);
    }
  } catch (error) {
    console.error(`[JOB QUEUE] Failed to enqueue ${triggerType} job for user ${userId}:`, error);
  }
}
var SALT_ROUNDS = 10;
var mcpTransports = /* @__PURE__ */ new Map();
var mcpServers = /* @__PURE__ */ new Map();
var SESSION_CLEANUP_DELAY = 5e3;
async function registerRoutes(app2) {
  app2.use("/api/tools", tools_router_default);
  app2.get("/api/sse", async (req, res) => {
    const authHeader = req.headers.authorization;
    const toolSecret = process.env.TOOL_SECRET;
    if (!toolSecret) {
      console.error("[MCP] TOOL_SECRET environment variable is not set");
      return res.status(500).json({ error: "server configuration error" });
    }
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[MCP] SSE connection rejected: missing or invalid Authorization header");
      return res.status(401).json({ error: "unauthorized" });
    }
    const token = authHeader.substring(7);
    if (token !== toolSecret) {
      console.log("[MCP] SSE connection rejected: invalid token");
      return res.status(401).json({ error: "unauthorized" });
    }
    console.log("[MCP] SSE connection established from:", req.ip || req.connection.remoteAddress);
    const server = createMcpServer();
    const transport = new SSEServerTransport("/api/messages", res);
    const sessionId = transport.sessionId;
    mcpTransports.set(sessionId, transport);
    mcpServers.set(sessionId, server);
    console.log("[MCP] Session created:", sessionId);
    console.log("[MCP] Active sessions:", Array.from(mcpTransports.keys()));
    await server.connect(transport);
    req.on("close", () => {
      console.log("[MCP] SSE connection closed, sessionId:", sessionId);
      setTimeout(() => {
        if (mcpTransports.has(sessionId)) {
          console.log("[MCP] Cleaning up session after grace period:", sessionId);
          mcpTransports.delete(sessionId);
          mcpServers.delete(sessionId);
        }
      }, SESSION_CLEANUP_DELAY);
    });
  });
  const handleMcpMessage = async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    const authHeader = req.headers.authorization;
    const toolSecret = process.env.TOOL_SECRET;
    console.log("[MCP] Message request received:", req.method, req.url);
    console.log("[MCP] Request headers:", JSON.stringify({
      "content-type": req.headers["content-type"],
      "authorization": authHeader ? "Bearer ***" : "missing"
    }));
    if (!toolSecret || !authHeader || !authHeader.startsWith("Bearer ") || authHeader.substring(7) !== toolSecret) {
      console.log("[MCP] Message request rejected: invalid authorization");
      return res.status(401).json({ error: "unauthorized" });
    }
    const sessionId = req.query.sessionId;
    if (!sessionId) {
      console.log("[MCP] Message request missing sessionId");
      return res.status(400).json({ error: "missing sessionId" });
    }
    console.log("[MCP] Looking up session:", sessionId);
    console.log("[MCP] Active sessions:", Array.from(mcpTransports.keys()));
    const transport = mcpTransports.get(sessionId);
    if (!transport) {
      console.log("[MCP] Session expired or not found:", sessionId);
      return res.status(410).json({ error: "session expired or not found", sessionId });
    }
    console.log("[MCP] Routing message to transport, sessionId:", sessionId);
    try {
      await transport.handlePostMessage(req, res);
      console.log("[MCP] Message handled successfully");
    } catch (error) {
      console.error("[MCP] Error handling message:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "internal server error", details: String(error) });
      }
    }
  };
  app2.post("/api/messages", handleMcpMessage);
  app2.get("/api/messages", handleMcpMessage);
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
        if (updated?.industry) {
          enqueueJobAsync(userId, "preferences_update");
        }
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
      if (updated.industry) {
        enqueueJobAsync(userId, "preferences_update");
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
          const articleSummaryCount = await storage.getArticleSummaryCountByReport(report.id);
          const hasOutputs = !!output?.executiveSummary || (output?.keyTakeaways?.length ?? 0) > 0;
          const hasSummariesOnly = !hasOutputs && articleSummaryCount > 0;
          return {
            id: report.id,
            createdAt: output?.createdAt || report.createdAt,
            executiveSummary: output?.executiveSummary || null,
            keyTakeaways: output?.keyTakeaways || [],
            status: report.status,
            hasOutputs,
            hasSummariesOnly,
            articleSummaryCount
          };
        })
      );
      const filteredReports = reportsWithOutputs.filter((r) => r.hasOutputs || r.hasSummariesOnly);
      filteredReports.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      res.json(filteredReports);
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
  app2.delete("/api/account", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      await storage.deleteUserAccount(userId);
      req.session.destroy((err) => {
        if (err) {
          console.error("Error destroying session after account deletion:", err);
        }
        res.clearCookie("connect.sid");
        res.json({ message: "Account deleted successfully" });
      });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });
  app2.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      const user = await storage.getUserByEmail(email);
      if (user) {
        await storage.invalidateUserPasswordResetTokens(user.id);
        const rawToken = crypto2.randomBytes(32).toString("hex");
        const tokenHash = crypto2.createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + 60 * 60 * 1e3);
        await storage.createPasswordResetToken({
          userId: user.id,
          tokenHash,
          expiresAt
        });
        const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
        const host = req.get("host") || "localhost:5000";
        const baseUrl = `${protocol}://${host}`;
        const emailResult = await sendPasswordResetEmail(email, rawToken, baseUrl);
        if (!emailResult.success) {
          console.error("Failed to send password reset email:", emailResult.error);
        }
      }
      res.json({ message: "If an account exists with that email, you will receive a password reset link." });
    } catch (error) {
      console.error("Error requesting password reset:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });
  app2.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        return res.status(400).json({ message: "Token and new password are required" });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      const tokenHash = crypto2.createHash("sha256").update(token).digest("hex");
      const resetToken = await storage.getPasswordResetTokenByHash(tokenHash);
      if (!resetToken) {
        return res.status(400).json({ message: "Invalid or expired reset link" });
      }
      if (resetToken.usedAt) {
        return res.status(400).json({ message: "This reset link has already been used" });
      }
      if (/* @__PURE__ */ new Date() > resetToken.expiresAt) {
        return res.status(400).json({ message: "This reset link has expired" });
      }
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await storage.updateUserPassword(resetToken.userId, newPasswordHash);
      await storage.markPasswordResetTokenUsed(resetToken.id);
      res.json({ message: "Password has been reset successfully" });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });
  app2.post("/api/onboarding/complete", async (req, res) => {
    try {
      const { email, password, name, industry, industryDefinition, subtopics, roleLevel, geography } = req.body;
      console.log("[ONBOARDING] Received request:", {
        email: email ? `${email.substring(0, 3)}...` : void 0,
        hasPassword: !!password,
        name,
        industry,
        industryDefinition: industryDefinition ? industryDefinition.substring(0, 50) : void 0,
        subtopics,
        roleLevel,
        geography
      });
      if (!email || !password) {
        console.log("[ONBOARDING] Validation failed: Email and password required");
        return res.status(400).json({ message: "Email and password are required" });
      }
      if (!name) {
        console.log("[ONBOARDING] Validation failed: Name required");
        return res.status(400).json({ message: "Name is required" });
      }
      if (!industry) {
        console.log("[ONBOARDING] Validation failed: Industry required");
        return res.status(400).json({ message: "Industry is required" });
      }
      if (!subtopics || subtopics.length === 0) {
        console.log("[ONBOARDING] Validation failed: Subtopics required");
        return res.status(400).json({ message: "At least one topic is required" });
      }
      if (!roleLevel) {
        console.log("[ONBOARDING] Validation failed: Role level required");
        return res.status(400).json({ message: "Role level is required" });
      }
      if (!geography) {
        console.log("[ONBOARDING] Validation failed: Geography required");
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
      enqueueJobAsync(user.id, "onboarding");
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
  app2.post("/api/jobs/schedule-weekly", toolAuth, async (req, res) => {
    try {
      const count = await enqueueWeeklyJobs();
      res.json({ success: true, jobsEnqueued: count });
    } catch (error) {
      console.error("Error scheduling weekly jobs:", error);
      res.status(500).json({ message: "Failed to schedule weekly jobs" });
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
app.set("trust proxy", 1);
app.use(cors({
  origin: true,
  credentials: true
}));
app.use((req, res, next) => {
  if (req.path === "/api/messages") {
    return next();
  }
  express2.json()(req, res, next);
});
app.use(express2.urlencoded({ extended: false }));
var isProduction = process.env.NODE_ENV === "production";
app.use(session({
  secret: process.env.SESSION_SECRET || "newsably-secret-key-change-in-production",
  resave: false,
  saveUninitialized: false,
  proxy: true,
  cookie: {
    secure: isProduction,
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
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
    startWorker();
  });
})();
