var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import iconv from "iconv-lite";
import express2 from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg2 from "pg";

// server/routes.ts
import { createServer } from "http";
import bcrypt from "bcryptjs";
import crypto2 from "crypto";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  articleSummaries: () => articleSummaries,
  articleSummariesRelations: () => articleSummariesRelations,
  featureInterestClicks: () => featureInterestClicks,
  industries: () => industries,
  jobs: () => jobs,
  jobsRelations: () => jobsRelations,
  passwordResetTokens: () => passwordResetTokens,
  reportOutputs: () => reportOutputs,
  reportOutputsRelations: () => reportOutputsRelations,
  reports: () => reports,
  reportsRelations: () => reportsRelations,
  sourceIndustryMappings: () => sourceIndustryMappings,
  sourceIndustryMappingsRelations: () => sourceIndustryMappingsRelations,
  sourceRegionMappings: () => sourceRegionMappings,
  sourceRegionMappingsRelations: () => sourceRegionMappingsRelations,
  sourceRuns: () => sourceRuns,
  sourceRunsRelations: () => sourceRunsRelations,
  sources: () => sources,
  sourcesRelations: () => sourcesRelations,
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
var industries = pgTable("industries", {
  id: serial("id").primaryKey(),
  industry: varchar("industry", { length: 100 }).unique().notNull(),
  mustHaveSignals: json("must_have_signals").$type().default([]),
  coreEntities: json("core_entities").$type().default([]),
  adjacentAllowList: json("adjacent_allow_list").$type().default([]),
  excludeSignals: json("exclude_signals").$type().default([]),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var sourceIndustryMappings = pgTable("source_industry_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  industry: varchar("industry", { length: 100 }).notNull(),
  status: varchar("status", { length: 50 }).notNull()
});
var sourceRegionMappings = pgTable("source_region_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  region: varchar("region", { length: 100 }).notNull()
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
var sourceRuns = pgTable("source_runs", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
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
  reportId: integer("report_id").references(() => reports.id),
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
  reportId: integer("report_id").references(() => reports.id).notNull().unique(),
  outputJson: json("output_json").notNull(),
  sourcesScanned: integer("sources_scanned").default(0),
  sourceCoverage: real("source_coverage"),
  executiveSummary: text("executive_summary"),
  keyTakeaways: json("key_takeaways").$type().default([]),
  watchedChanges: json("watched_changes").$type(),
  reportSummaries: text("report_summaries"),
  sourcesUsed: json("sources_used").$type().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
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
var jobs = pgTable("jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  agentType: varchar("agent_type", { length: 50 }).notNull(),
  triggerType: varchar("trigger_type", { length: 50 }).notNull(),
  priority: integer("priority").notNull(),
  scheduledFor: timestamp("scheduled_for").notNull(),
  status: varchar("status", { length: 50 }).default("queued").notNull(),
  lockedAt: timestamp("locked_at"),
  lockedBy: varchar("locked_by", { length: 100 }),
  heartbeatAt: timestamp("heartbeat_at"),
  attempts: integer("attempts").default(0).notNull(),
  maxAttempts: integer("max_attempts").default(3).notNull(),
  nextRetryAt: timestamp("next_retry_at"),
  lastError: text("last_error"),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  durationMs: integer("duration_ms"),
  reportId: integer("report_id").references(() => reports.id),
  sourceResults: json("source_results").$type().default([]),
  parentJobId: integer("parent_job_id"),
  agentRunId: varchar("agent_run_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId]
  }),
  reports: many(reports),
  jobs: many(jobs)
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
  sourceRuns: many(sourceRuns),
  reportOutput: one(reportOutputs, {
    fields: [reports.id],
    references: [reportOutputs.reportId]
  }),
  jobs: many(jobs)
}));
var sourceRunsRelations = relations(sourceRuns, ({ one, many }) => ({
  report: one(reports, {
    fields: [sourceRuns.reportId],
    references: [reports.id]
  }),
  source: one(sources, {
    fields: [sourceRuns.sourceId],
    references: [sources.id]
  }),
  articleSummaries: many(articleSummaries)
}));
var articleSummariesRelations = relations(articleSummaries, ({ one }) => ({
  report: one(reports, {
    fields: [articleSummaries.reportId],
    references: [reports.id]
  }),
  sourceRun: one(sourceRuns, {
    fields: [articleSummaries.sourceRunId],
    references: [sourceRuns.id]
  })
}));
var reportOutputsRelations = relations(reportOutputs, ({ one }) => ({
  report: one(reports, {
    fields: [reportOutputs.reportId],
    references: [reports.id]
  })
}));
var sourcesRelations = relations(sources, ({ many }) => ({
  industryMappings: many(sourceIndustryMappings),
  regionMappings: many(sourceRegionMappings),
  sourceRuns: many(sourceRuns)
}));
var sourceIndustryMappingsRelations = relations(sourceIndustryMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceIndustryMappings.sourceId],
    references: [sources.id]
  })
}));
var sourceRegionMappingsRelations = relations(sourceRegionMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceRegionMappings.sourceId],
    references: [sources.id]
  })
}));
var jobsRelations = relations(jobs, ({ one }) => ({
  user: one(users, {
    fields: [jobs.userId],
    references: [users.id]
  }),
  report: one(reports, {
    fields: [jobs.reportId],
    references: [reports.id]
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
import { eq, desc, and, inArray, lt, gte, isNull, or, sql, asc } from "drizzle-orm";
var TRIGGER_PRIORITY = {
  onboarding: 1,
  preferences_update: 2,
  weekly: 3
};
var DatabaseStorage = class {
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
  async getSourcesByRegion(region) {
    const mappings = await db.select().from(sourceRegionMappings).where(eq(sourceRegionMappings.region, region));
    const results = [];
    for (const mapping of mappings) {
      const source = await this.getSource(mapping.sourceId);
      if (source && source.isActive) {
        results.push(source);
      }
    }
    return results;
  }
  async getIndustryProfile(industryName) {
    const [industry] = await db.select().from(industries).where(and(eq(industries.industry, industryName), eq(industries.isActive, true)));
    return industry || void 0;
  }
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
  async getSourceRun(id) {
    const [run] = await db.select().from(sourceRuns).where(eq(sourceRuns.id, id));
    return run || void 0;
  }
  async getSourceRunsByReport(reportId) {
    return db.select().from(sourceRuns).where(eq(sourceRuns.reportId, reportId));
  }
  async createSourceRun(run) {
    const [created] = await db.insert(sourceRuns).values(run).returning();
    return created;
  }
  async updateSourceRun(id, updates) {
    await db.update(sourceRuns).set(updates).where(eq(sourceRuns.id, id));
  }
  async getArticleSummariesBySourceRun(sourceRunId) {
    return db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, sourceRunId));
  }
  async createArticleSummary(summary) {
    const [created] = await db.insert(articleSummaries).values(summary).returning();
    return created;
  }
  async getArticleSummariesByReport(reportId, topicFilter) {
    const results = await db.select().from(articleSummaries).where(eq(articleSummaries.reportId, reportId));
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
    if (filters.sourceRunId != null) {
      conditions.push(eq(articleSummaries.sourceRunId, filters.sourceRunId));
    }
    if (conditions.length === 0) {
      return [];
    }
    return db.select().from(articleSummaries).where(and(...conditions)).orderBy(desc(articleSummaries.relevanceScore), desc(articleSummaries.createdAt)).limit(filters.limit);
  }
  async getArticleSummariesForInsightAgent(reportId, maxItems) {
    const results = await db.select().from(articleSummaries).where(eq(articleSummaries.reportId, reportId)).orderBy(
      sql`${articleSummaries.relevanceScore} DESC NULLS LAST`,
      sql`${articleSummaries.publishedAt} DESC NULLS LAST`
    ).limit(maxItems);
    return results;
  }
  async getReportOutput(reportId) {
    const [output] = await db.select().from(reportOutputs).where(eq(reportOutputs.reportId, reportId));
    return output || void 0;
  }
  async createReportOutput(output) {
    const [created] = await db.insert(reportOutputs).values(output).returning();
    return created;
  }
  async upsertReportOutput(reportId, data) {
    const existing = await this.getReportOutput(reportId);
    const isUpdate = !!existing;
    const [result] = await db.insert(reportOutputs).values({ ...data, reportId }).onConflictDoUpdate({
      target: reportOutputs.reportId,
      set: {
        ...data,
        updatedAt: /* @__PURE__ */ new Date()
      }
    }).returning();
    return { id: result.id, isUpdate };
  }
  async trackFeatureInterest(userId, featureName) {
    const [created] = await db.insert(featureInterestClicks).values({
      userId,
      featureName
    }).returning();
    return created;
  }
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
      await tx.delete(jobs).where(eq(jobs.userId, userId));
      const userReports = await tx.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
      const reportIds = userReports.map((r) => r.id);
      if (reportIds.length > 0) {
        await tx.delete(articleSummaries).where(inArray(articleSummaries.reportId, reportIds));
        const userSourceRuns = await tx.select({ id: sourceRuns.id }).from(sourceRuns).where(inArray(sourceRuns.reportId, reportIds));
        const sourceRunIds = userSourceRuns.map((sr) => sr.id);
        if (sourceRunIds.length > 0) {
          await tx.delete(articleSummaries).where(inArray(articleSummaries.sourceRunId, sourceRunIds));
        }
        await tx.delete(reportOutputs).where(inArray(reportOutputs.reportId, reportIds));
        await tx.delete(sourceRuns).where(inArray(sourceRuns.reportId, reportIds));
        await tx.delete(reports).where(inArray(reports.id, reportIds));
      }
      await tx.delete(featureInterestClicks).where(eq(featureInterestClicks.userId, userId));
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
      await tx.delete(userProfiles).where(eq(userProfiles.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));
    });
  }
  async enqueueJob(userId, agentType, triggerType, scheduledFor, reportId, parentJobId) {
    const now = /* @__PURE__ */ new Date();
    const scheduleDate = scheduledFor || now;
    if (agentType === "source_scrolling") {
      const startOfDay = new Date(scheduleDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(scheduleDate);
      endOfDay.setHours(23, 59, 59, 999);
      const existingJobs = await db.select().from(jobs).where(and(
        eq(jobs.userId, userId),
        eq(jobs.agentType, agentType),
        eq(jobs.triggerType, triggerType),
        gte(jobs.scheduledFor, startOfDay),
        lt(jobs.scheduledFor, endOfDay)
      ));
      if (triggerType === "preferences_update") {
        const MAX_DAILY_PREFERENCES_UPDATES = 3;
        if (existingJobs.length >= MAX_DAILY_PREFERENCES_UPDATES) {
          return null;
        }
      } else {
        if (existingJobs.length > 0) {
          return null;
        }
      }
    }
    const [created] = await db.insert(jobs).values({
      userId,
      agentType,
      triggerType,
      priority: TRIGGER_PRIORITY[triggerType],
      scheduledFor: scheduleDate,
      status: "queued",
      reportId: reportId || null,
      parentJobId: parentJobId || null
    }).returning();
    return created;
  }
  async getDailyJobCount(userId, triggerType) {
    const now = /* @__PURE__ */ new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    const result = await db.select().from(jobs).where(and(
      eq(jobs.userId, userId),
      eq(jobs.agentType, "source_scrolling"),
      eq(jobs.triggerType, triggerType),
      gte(jobs.scheduledFor, startOfDay),
      lt(jobs.scheduledFor, endOfDay)
    ));
    return result.length;
  }
  async claimJobs(workerId, agentType, limit = 2) {
    const now = /* @__PURE__ */ new Date();
    const availableJobs = await db.select().from(jobs).where(and(
      eq(jobs.agentType, agentType),
      eq(jobs.status, "queued"),
      lt(jobs.scheduledFor, now),
      isNull(jobs.lockedAt),
      or(
        isNull(jobs.nextRetryAt),
        lt(jobs.nextRetryAt, now)
      )
    )).orderBy(asc(jobs.priority), asc(jobs.scheduledFor)).limit(limit);
    if (availableJobs.length === 0) {
      return [];
    }
    const claimedJobs = [];
    for (const job of availableJobs) {
      const [claimed] = await db.update(jobs).set({
        lockedAt: now,
        lockedBy: workerId,
        heartbeatAt: now,
        status: "running",
        startedAt: job.startedAt || now,
        attempts: job.attempts + 1,
        updatedAt: now
      }).where(and(
        eq(jobs.id, job.id),
        isNull(jobs.lockedAt)
      )).returning();
      if (claimed) {
        claimedJobs.push(claimed);
      }
    }
    return claimedJobs;
  }
  async getLatestJobForReport(reportId, agentType) {
    let query = db.select().from(jobs).where(eq(jobs.reportId, reportId));
    if (agentType) {
      query = db.select().from(jobs).where(and(
        eq(jobs.reportId, reportId),
        eq(jobs.agentType, agentType)
      ));
    }
    const result = await query.orderBy(desc(jobs.createdAt)).limit(1);
    return result[0];
  }
  async updateJobHeartbeat(jobId) {
    await db.update(jobs).set({ heartbeatAt: /* @__PURE__ */ new Date(), updatedAt: /* @__PURE__ */ new Date() }).where(eq(jobs.id, jobId));
  }
  async completeJob(jobId, data) {
    const now = /* @__PURE__ */ new Date();
    const job = await this.getJob(jobId);
    const durationMs = job?.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    await db.update(jobs).set({
      status: data.status,
      finishedAt: now,
      durationMs,
      lockedAt: null,
      lockedBy: null,
      sourceResults: data.sourceResults || [],
      reportId: data.reportId || job?.reportId,
      updatedAt: now
    }).where(eq(jobs.id, jobId));
  }
  async failJob(jobId, error, sourceResults) {
    const now = /* @__PURE__ */ new Date();
    const job = await this.getJob(jobId);
    if (!job) return;
    const shouldRetry = job.attempts < job.maxAttempts;
    const retryDelay = Math.pow(2, job.attempts) * 60 * 1e3;
    const nextRetryAt = shouldRetry ? new Date(now.getTime() + retryDelay) : null;
    const durationMs = job.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    await db.update(jobs).set({
      status: shouldRetry ? "queued" : "failed",
      finishedAt: shouldRetry ? null : now,
      durationMs,
      lockedAt: null,
      lockedBy: null,
      lastError: error,
      nextRetryAt,
      sourceResults: sourceResults || job.sourceResults,
      updatedAt: now
    }).where(eq(jobs.id, jobId));
  }
  async cleanupStuckJobs(staleMinutes = 5) {
    const threshold = new Date(Date.now() - staleMinutes * 60 * 1e3);
    const stuckJobs = await db.select().from(jobs).where(and(
      eq(jobs.status, "running"),
      lt(jobs.heartbeatAt, threshold)
    ));
    if (stuckJobs.length === 0) {
      return 0;
    }
    const stuckJobIds = stuckJobs.map((j) => j.id);
    await db.update(jobs).set({
      status: "queued",
      lockedAt: null,
      lockedBy: null,
      lastError: "Job timed out (no heartbeat)",
      updatedAt: /* @__PURE__ */ new Date()
    }).where(inArray(jobs.id, stuckJobIds));
    return stuckJobs.length;
  }
  async getActiveUsersForWeeklyJobs() {
    const oneWeekAgo = /* @__PURE__ */ new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const activeUsers = await db.select({ userId: userProfiles.userId }).from(userProfiles).where(gte(userProfiles.updatedAt, oneWeekAgo));
    return activeUsers.map((u) => u.userId);
  }
  async getJob(jobId) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId));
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
  const normalizedAllowed = allowedDomains.map((d) => {
    const extracted = extractDomain(d);
    if (extracted) return extracted.toLowerCase();
    return d.replace(/^www\./, "").toLowerCase();
  });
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
    source_run_id: z.string().optional().describe("Source run ID (optional)")
  }).describe("Context for the request"),
  source: z.object({
    name: z.string().describe("Source name (required, e.g., TechCrunch)")
  }).describe("Source information"),
  article: z.object({
    url: z.string().describe("Article URL (required)"),
    title: z.string().describe("Article title (required)"),
    published_at: z.string().optional().describe("Published date YYYY-MM-DD (optional, server defaults to null)"),
    topics: z.array(z.string().min(2).max(50)).min(1).max(6).describe("Topics/tags (REQUIRED, 1-6 topics, each 2-50 chars). Must identify key themes."),
    relevance_score: z.number().min(0.4).max(1).describe("Relevance score 0.4-1.0 (REQUIRED). Only store articles with score >= 0.4. Score based on alignment with user's industry profile, subtopics, and must_have_signals."),
    selection_reason: z.string().min(20).max(200).describe("Why this article was selected (REQUIRED, 20-200 chars). Explain relevance to user's industry and interests."),
    summary: z.string().describe("Article summary (required)"),
    evidence_urls: z.array(z.string()).max(1).optional().describe("Evidence URLs (optional, server auto-fills with [article.url])")
  }).describe("Article data to store - IMPORTANT: Only store articles with relevance_score >= 0.4")
});
var listArticleSummariesInputSchema = z.object({
  schema_version: schemaVersionSchema,
  request_context: z.object({
    report_id: z.string().describe("Report ID (required)"),
    source_run_id: z.string().optional().describe("Filter to specific source run (optional)")
  }).describe("Context for the query"),
  limit: z.number().min(1).max(500).optional().describe("Max items to return (optional, default: 200, max: 500)")
});
var fetchReportArticleSummariesInputSchema = z.object({
  schema_version: schemaVersionSchema,
  report_id: z.number().describe("Report ID to fetch summaries for (required)"),
  max_items: z.number().min(1).max(500).optional().describe("Max items to return (optional, default: 250, max: 500)")
});
var bulletStringSchema = z.string().min(12).max(160).describe("Bullet point text (12-160 chars)");
var watchedChangeItemSchema = z.object({
  whatChanged: z.array(bulletStringSchema).min(3).max(6).describe("What changed bullets (3-6 items, each 12-160 chars)"),
  whyItMatters: z.array(bulletStringSchema).min(3).max(6).describe("Why it matters bullets (3-6 items, each 12-160 chars)"),
  recommendedActions: z.array(bulletStringSchema).min(3).max(6).describe("Recommended actions bullets (3-6 items, each 12-160 chars)")
}).strict().describe("Single watched change item - strict mode rejects unknown properties");
var upsertReportOutputInputSchema = z.object({
  schema_version: z.literal("v1").describe("Schema version (must be 'v1')"),
  request_context: z.object({
    request_id: z.string().optional().describe("Request ID for tracing (optional)"),
    reportId: z.number().int().positive().describe("Report ID (required, positive integer)"),
    insight_run_id: z.string().optional().describe("Insight run ID (optional)")
  }).describe("Context for the request"),
  output: z.object({
    schemaVersion: z.literal("v1").describe("Output schema version (must be 'v1')"),
    executiveSummary: z.string().min(20).max(650).describe("Executive summary (20-650 chars)"),
    keyTakeaways: z.array(z.string().min(12).max(160)).min(3).max(7).describe("Key takeaways (3-7 items, each 12-160 chars)"),
    watchedChanges: z.array(watchedChangeItemSchema).min(2).max(6).describe("Watched changes (2-6 items)"),
    sourcesUsed: z.array(z.string().max(120)).max(60).describe("Sources used (max 60 items, each max 120 chars)"),
    sourcesScanned: z.number().int().min(0).max(200).describe("Number of sources scanned (0-200)"),
    sourceCoverage: z.number().min(0).max(1).describe("Source coverage ratio (0-1)")
  }).describe("Insight agent output data")
}).strict().describe("Upsert report output input - strict mode rejects unknown properties");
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
function validateRequiredArticleFields(article) {
  const errors = [];
  if (!article.topics || article.topics.length === 0) {
    errors.push("topics is required (at least 1 topic)");
  } else if (article.topics.some((t) => !t || t.length < 2)) {
    errors.push("each topic must be at least 2 characters");
  }
  if (article.relevance_score === void 0 || article.relevance_score === null) {
    errors.push("relevance_score is required");
  } else if (article.relevance_score < 0.4) {
    errors.push(`relevance_score must be >= 0.4 (received ${article.relevance_score}). Only store relevant articles.`);
  } else if (article.relevance_score > 1) {
    errors.push(`relevance_score must be <= 1.0 (received ${article.relevance_score})`);
  }
  if (!article.selection_reason || article.selection_reason.trim().length < 20) {
    errors.push("selection_reason is required (at least 20 characters explaining why this article is relevant)");
  }
  return {
    isValid: errors.length === 0,
    errors
  };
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
  let topics = article.topics;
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
    selection_reason: article.selection_reason.trim(),
    evidence_urls
  };
  return { article: normalized, warnings };
}
function normalizeRequestContext(context) {
  return {
    request_id: ensureRequestId(context.request_id),
    report_id: context.report_id,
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
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const sitemap_url = params.sitemap_url;
    const allowed_domains = params.allowed_domains || [];
    const time_window = params.time_window;
    const max_urls = params.max_urls || 50;
    const timeout_ms = params.timeout_ms || DEFAULTS.TIMEOUT_MS;
    if (!sitemap_url) {
      errors.push("sitemap_url is required");
      return createResponse(400, { urls: [], count: 0 }, warnings, errors, notes);
    }
    notes.push(`Fetching sitemap: ${sitemap_url}`);
    const result = await safeFetch(sitemap_url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains.length > 0 ? allowed_domains : void 0
    });
    if (!result.ok) {
      errors.push(result.error || `HTTP ${result.status}`);
      logToolCall("fetch_sitemap_urls", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime });
      return createResponse(result.status || 500, { urls: [], count: 0 }, warnings, errors, notes);
    }
    const text2 = result.text || "";
    const urls = [];
    const isSitemapIndex = text2.includes("<sitemapindex");
    const decodeXmlEntities = (str) => {
      return str.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    };
    if (isSitemapIndex) {
      const sitemapMatches = text2.matchAll(/<sitemap>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/sitemap>/gi);
      for (const match of sitemapMatches) {
        const loc = decodeXmlEntities(match[1].trim());
        if (loc.includes("news") || loc.includes("article")) {
          urls.push({ url: loc });
        }
      }
      if (urls.length === 0) {
        const allSitemaps = text2.matchAll(/<loc>([^<]+)<\/loc>/gi);
        for (const match of allSitemaps) {
          urls.push({ url: decodeXmlEntities(match[1].trim()) });
        }
      }
      notes.push(`Found sitemap index with ${urls.length} sub-sitemaps`);
    } else {
      const urlMatches = text2.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?(?:<lastmod>([^<]+)<\/lastmod>)?[\s\S]*?(?:<news:title>([^<]+)<\/news:title>)?[\s\S]*?<\/url>/gi);
      for (const match of urlMatches) {
        const loc = decodeXmlEntities(match[1].trim());
        const lastmod = match[2]?.trim();
        const title = match[3] ? decodeXmlEntities(match[3].trim()) : void 0;
        if (time_window?.start_date && time_window?.end_date && lastmod) {
          const dateStr = lastmod.split("T")[0];
          if (dateStr < time_window.start_date || dateStr > time_window.end_date) {
            continue;
          }
        }
        if (allowed_domains.length > 0 && !isDomainAllowed(loc, allowed_domains)) {
          continue;
        }
        urls.push({ url: loc, lastmod, title });
      }
      notes.push(`Parsed ${urls.length} URLs from sitemap`);
    }
    const cappedUrls = urls.slice(0, max_urls);
    if (urls.length > max_urls) {
      notes.push(`Capped URLs from ${urls.length} to ${max_urls}`);
    }
    logToolCall("fetch_sitemap_urls", params, { status_code: 200, duration_ms: Date.now() - startTime, itemCount: cappedUrls.length });
    return createResponse(200, {
      sitemap_url,
      is_index: isSitemapIndex,
      urls: cappedUrls,
      count: cappedUrls.length,
      total_found: urls.length
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in fetchSitemapUrls:", error);
    errors.push(error.message);
    logToolCall("fetch_sitemap_urls", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { urls: [], count: 0 }, warnings, errors, notes);
  }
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
  console.log("[STORE_ARTICLE_SUMMARY] === INCOMING PAYLOAD ===");
  console.log("[STORE_ARTICLE_SUMMARY] Full params:", JSON.stringify(params, null, 2));
  console.log("[STORE_ARTICLE_SUMMARY] schema_version:", params.schema_version);
  console.log("[STORE_ARTICLE_SUMMARY] request_context:", JSON.stringify(params.request_context));
  console.log("[STORE_ARTICLE_SUMMARY] source:", JSON.stringify(params.source));
  console.log("[STORE_ARTICLE_SUMMARY] article keys:", params.article ? Object.keys(params.article) : "undefined");
  if (params.article) {
    console.log("[STORE_ARTICLE_SUMMARY] article.topics:", params.article.topics);
    console.log("[STORE_ARTICLE_SUMMARY] article.relevance_score:", params.article.relevance_score);
    console.log("[STORE_ARTICLE_SUMMARY] article.selection_reason:", params.article.selection_reason?.substring(0, 50));
  }
  try {
    const { request_context, source, article } = params;
    console.log("[STORE_ARTICLE_SUMMARY] Step 1: Validating required fields...");
    if (!request_context?.report_id) {
      errors.push("request_context.report_id is required");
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
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 1 - Required fields missing:", errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 1 - Required fields present");
    console.log("[STORE_ARTICLE_SUMMARY] Step 2: Validating URL format...");
    try {
      new URL(article.url);
      console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 2 - URL is valid");
    } catch {
      errors.push("article.url is not a valid URL");
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 2 - Invalid URL:", article.url);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_url" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] Step 3: Validating relevance fields...");
    console.log("[STORE_ARTICLE_SUMMARY] - topics:", article.topics);
    console.log("[STORE_ARTICLE_SUMMARY] - relevance_score:", article.relevance_score);
    console.log("[STORE_ARTICLE_SUMMARY] - selection_reason length:", article.selection_reason?.length);
    const relevanceValidation = validateRequiredArticleFields({
      topics: article.topics,
      relevance_score: article.relevance_score,
      selection_reason: article.selection_reason
    });
    if (!relevanceValidation.isValid) {
      errors.push(...relevanceValidation.errors);
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 3 - Relevance validation errors:", relevanceValidation.errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_relevance_fields" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 3 - Relevance fields valid");
    const normalizedContext = normalizeRequestContext({
      request_id: request_context.request_id,
      report_id: request_context.report_id,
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
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 4 - Article normalized");
    console.log("[STORE_ARTICLE_SUMMARY] Step 5: Validating ID formats...");
    console.log("[STORE_ARTICLE_SUMMARY] - report_id:", normalizedContext.report_id);
    console.log("[STORE_ARTICLE_SUMMARY] - source_run_id:", normalizedContext.source_run_id);
    const reportIdResult = parseIntId(normalizedContext.report_id, "request_context.report_id");
    const sourceRunIdResult = parseOptionalIntId(normalizedContext.source_run_id, "request_context.source_run_id");
    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
    }
    if (sourceRunIdResult.error) {
      errors.push(sourceRunIdResult.error);
    }
    if (errors.length > 0) {
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 5 - ID format errors:", errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_id_format" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 5 - IDs valid (reportId:", reportIdResult.value, ", sourceRunId:", sourceRunIdResult.value, ")");
    const reportId = reportIdResult.value;
    let sourceRunId = sourceRunIdResult.value;
    console.log("[STORE_ARTICLE_SUMMARY] Step 6: Storing to database...");
    let result;
    try {
      result = await storage.storeArticleSummary({
        reportId,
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
    console.log("[STORE_ARTICLE_SUMMARY] SUCCESS - Stored with ID:", result.id, "isDuplicate:", result.isDuplicate);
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
    if (errors.length > 0) {
      logToolCall("list_article_summaries", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { items: [] }, warnings, errors, notes);
    }
    const reportIdResult = parseIntId(request_context.report_id, "request_context.report_id");
    const sourceRunIdResult = parseOptionalIntId(request_context?.source_run_id, "request_context.source_run_id");
    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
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
    const sourceRunId = sourceRunIdResult.value;
    const items = await storage.listArticleSummaries({
      reportId,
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
async function fetchReportArticleSummaries(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const { report_id, max_items } = params;
    if (report_id === void 0 || report_id === null) {
      errors.push("report_id is required");
      logToolCall("fetch_report_article_summaries", params, {
        status_code: 400,
        duration_ms: Date.now() - startTime,
        error_code: "missing_report_id"
      });
      return createResponse(400, { report_id: null, items: [] }, warnings, errors, notes);
    }
    if (typeof report_id !== "number" || !Number.isInteger(report_id) || report_id <= 0) {
      errors.push("report_id must be a positive integer");
      logToolCall("fetch_report_article_summaries", params, {
        status_code: 400,
        duration_ms: Date.now() - startTime,
        error_code: "invalid_report_id"
      });
      return createResponse(400, { report_id: null, items: [] }, warnings, errors, notes);
    }
    const maxItems = clamp(max_items ?? 18, 1, 500);
    const summaries = await storage.getArticleSummariesForInsightAgent(report_id, maxItems);
    const items = summaries.map((s) => ({
      id: `summary_${s.id}`,
      source_name: s.sourceName ?? "",
      summary: s.summary ?? "",
      published_at: s.publishedAt ?? ""
    }));
    notes.push(`Retrieved ${items.length} article summaries for report_id ${report_id}`);
    logToolCall("fetch_report_article_summaries", { report_id }, {
      status_code: 200,
      duration_ms: Date.now() - startTime,
      itemCount: items.length
    });
    return createResponse(200, {
      report_id,
      items
    }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in fetchReportArticleSummaries:", error);
    errors.push(error.message);
    logToolCall("fetch_report_article_summaries", params, {
      status_code: 500,
      duration_ms: Date.now() - startTime,
      error_code: "internal_error"
    });
    return createResponse(500, { report_id: null, items: [] }, warnings, errors, notes);
  }
}
async function upsertReportOutput(params) {
  const startTime = Date.now();
  const warnings = [];
  const errors = [];
  const notes = [];
  try {
    const parseResult = upsertReportOutputInputSchema.safeParse(params);
    if (!parseResult.success) {
      const zodErrors = parseResult.error.issues.map(
        (e) => `${String(e.path.join("."))}: ${e.message}`
      );
      errors.push(...zodErrors);
      logToolCall("upsert_report_output", params, {
        status_code: 400,
        duration_ms: Date.now() - startTime,
        error_code: "validation_failed"
      });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    const input = parseResult.data;
    const { request_context, output } = input;
    const reportId = request_context.reportId;
    const sanitizedOutput = {
      ...output,
      executiveSummary: output.executiveSummary ?? "",
      keyTakeaways: output.keyTakeaways.map((t) => t ?? ""),
      watchedChanges: output.watchedChanges.map((wc) => ({
        whatChanged: wc.whatChanged.map((s) => s ?? ""),
        whyItMatters: wc.whyItMatters.map((s) => s ?? ""),
        recommendedActions: wc.recommendedActions.map((s) => s ?? "")
      })),
      sourcesUsed: output.sourcesUsed.map((s) => s ?? "")
    };
    const result = await storage.upsertReportOutput(reportId, {
      outputJson: sanitizedOutput,
      executiveSummary: sanitizedOutput.executiveSummary,
      keyTakeaways: sanitizedOutput.keyTakeaways,
      watchedChanges: sanitizedOutput.watchedChanges,
      sourcesUsed: sanitizedOutput.sourcesUsed,
      sourcesScanned: sanitizedOutput.sourcesScanned,
      sourceCoverage: sanitizedOutput.sourceCoverage
    });
    const action = result.isUpdate ? "updated" : "inserted";
    notes.push(`Successfully ${action} report output for reportId ${reportId}`);
    logToolCall("upsert_report_output", { reportId, action, outputId: result.id }, {
      status_code: 200,
      duration_ms: Date.now() - startTime
    });
    return createResponse(200, { id: result.id }, warnings, errors, notes);
  } catch (error) {
    console.error("Error in upsertReportOutput:", error);
    errors.push(error.message);
    logToolCall("upsert_report_output", params, {
      status_code: 500,
      duration_ms: Date.now() - startTime,
      error_code: "internal_error"
    });
    return createResponse(500, { id: null }, warnings, errors, notes);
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
  list_article_summaries: listArticleSummaries,
  fetch_report_article_summaries: fetchReportArticleSummaries,
  upsert_report_output: upsertReportOutput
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
  const result = await toolHandlers.discover_source_endpoints(req.body);
  res.json(result);
});
router.post("/fetch_feed_items", async (req, res) => {
  const result = await toolHandlers.fetch_feed_items(req.body);
  res.json(result);
});
router.post("/fetch_sitemap_urls", async (req, res) => {
  const result = await toolHandlers.fetch_sitemap_urls(req.body);
  res.json(result);
});
router.post("/discover_homepage_articles", async (req, res) => {
  const result = await toolHandlers.discover_homepage_articles(req.body);
  res.json(result);
});
router.post("/fetch_article", async (req, res) => {
  const result = await toolHandlers.fetch_article(req.body);
  res.json(result);
});
router.post("/fetch_articles_batch", async (req, res) => {
  const result = await toolHandlers.fetch_articles_batch(req.body);
  res.json(result);
});
router.post("/store_article_summary", async (req, res) => {
  const result = await toolHandlers.store_article_summary(req.body);
  res.json(result);
});
router.post("/list_article_summaries", async (req, res) => {
  const result = await toolHandlers.list_article_summaries(req.body);
  res.json(result);
});
router.post("/fetch_report_article_summaries", async (req, res) => {
  const result = await toolHandlers.fetch_report_article_summaries(req.body);
  res.json(result);
});
router.post("/upsert_report_output", async (req, res) => {
  const result = await toolHandlers.upsert_report_output(req.body);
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
        reportId: sourceRun.reportId,
        title: `Breaking: Major Development in ${sourceName} Coverage`,
        summary: "This is a stub summary for testing the end-to-end flow. In production, this would contain an AI-generated summary of the article content.",
        url: `https://example.com/article-${sourceRunId}-1`,
        publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
        topics: ["Technology", "Business"],
        relevanceScore: 0.85,
        selectionReason: "High relevance to user's industry and interests"
      },
      {
        sourceRunId,
        sourceName,
        reportId: sourceRun.reportId,
        title: `Analysis: Industry Trends from ${sourceName}`,
        summary: "Another stub summary demonstrating the article summarization pipeline. Real summaries would highlight key insights and actionable information.",
        url: `https://example.com/article-${sourceRunId}-2`,
        publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
        topics: ["Market Trends", "Strategy"],
        relevanceScore: 0.78,
        selectionReason: "Matches user's selected subtopics"
      },
      {
        sourceRunId,
        sourceName,
        reportId: sourceRun.reportId,
        title: `Report: Key Metrics and Insights`,
        summary: "Third stub article summary. The source scrolling agent would analyze multiple articles and select the most relevant ones for the user's profile.",
        url: `https://example.com/article-${sourceRunId}-3`,
        publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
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
async function runInsightAgentForReport(reportId) {
  try {
    const report = await storage.getReport(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }
    await delay(STUB_DELAY_MS);
    const summaries = await storage.getArticleSummariesByReport(reportId);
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
      watchedChanges: [
        {
          whatChanged: ["Funding environment stabilizing after Q3 volatility"],
          whyItMatters: ["May signal increased investment opportunities"],
          recommendedActions: ["Review funding pipeline priorities"]
        },
        {
          whatChanged: ["Enterprise adoption rates exceeding analyst projections"],
          whyItMatters: ["Market timing advantage for enterprise-focused products"],
          recommendedActions: ["Accelerate enterprise feature development"]
        }
      ],
      articleCount: summaries.length,
      sourcesUsed
    };
    await storage.createReportOutput({
      reportId,
      outputJson: dummyOutput,
      sourcesScanned: sourcesUsed.length,
      sourceCoverage: 1,
      executiveSummary: dummyOutput.executiveSummary,
      keyTakeaways: dummyOutput.keyTakeaways,
      watchedChanges: dummyOutput.watchedChanges,
      sourcesUsed
    });
    await storage.updateReportStatus(reportId, "complete");
  } catch (error) {
    console.error(`Error in insight agent for report ${reportId}:`, error);
    await storage.updateReportStatus(
      reportId,
      "failed",
      error instanceof Error ? error.message : "Unknown error"
    );
    throw error;
  }
}
async function runReportOrchestration(reportId) {
  try {
    const sourceRuns2 = await storage.getSourceRunsByReport(reportId);
    for (const sourceRun of sourceRuns2) {
      await runSourceScrollingAgentForSource(sourceRun.id);
    }
    await runInsightAgentForReport(reportId);
    console.log(`Report ${reportId} completed successfully`);
  } catch (error) {
    console.error(`Report orchestration failed for report ${reportId}:`, error);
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
    "Store ONE article summary into the database. IMPORTANT: Only store articles with relevance_score >= 0.4. REQUIRED FIELDS for relevance filtering: topics (1-6 themes), relevance_score (0.4-1.0 based on alignment with user's industry profile), selection_reason (20-200 chars explaining why article is relevant). Articles missing these fields or with low relevance will be REJECTED. Returns the stored article ID.",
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
  server.tool(
    "fetch_report_article_summaries",
    "Fetch stored article summaries for a report run (used by Insight Agent). Returns items ordered by published_at DESC (most recent first), then relevance_score DESC. Does NOT scrape the web - reads from database only.",
    fetchReportArticleSummariesInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_report_article_summaries");
      const result = await toolHandlers.fetch_report_article_summaries(params);
      console.log("[MCP] fetch_report_article_summaries completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  server.tool(
    "upsert_report_output",
    "Upsert (insert or update) a single report_outputs row for a given reportId, storing the Insight Agent's final output. Validates all fields strictly with string length and array sizes. Returns { data: { id } } on success.",
    upsertReportOutputInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: upsert_report_output");
      const result = await toolHandlers.upsert_report_output(params);
      console.log("[MCP] upsert_report_output completed:", result.errors.length > 0 ? "with errors" : "success");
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
var WORKER_CONFIG = {
  POLL_INTERVAL_MS: 1e4,
  JOBS_PER_TICK: 2,
  MAX_CONCURRENT_OPENAI_CALLS: 10,
  STUCK_JOB_THRESHOLD_MINUTES: 5,
  HEARTBEAT_INTERVAL_MS: 3e4,
  MIN_SOURCES_FOR_SUCCESS: 4,
  MAX_SOURCES_PER_JOB: 11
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
function buildAgentPayload(requestId, reportId, sourceRunId, source, profile, industryProfile) {
  const payload = {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      report_id: reportId,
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
  if (industryProfile) {
    payload.profile.industry_profile = {
      must_have_signals: industryProfile.mustHaveSignals || [],
      core_entities: industryProfile.coreEntities || [],
      adjacent_allow_list: industryProfile.adjacentAllowList || [],
      exclude_signals: industryProfile.excludeSignals || []
    };
  }
  return payload;
}
async function summarizeArticle(articleText, title, profile) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured");
  }
  console.log(`[OPENAI] Calling API for article: ${title.slice(0, 50)}...`);
  let industryContext = "";
  const mustHaveSignals = profile.industry_profile?.must_have_signals || [];
  if (profile.industry_profile) {
    const { must_have_signals, core_entities, adjacent_allow_list, exclude_signals } = profile.industry_profile;
    const contextParts = [];
    if (must_have_signals?.length) {
      contextParts.push(`Key signals to highlight: ${must_have_signals.join(", ")}`);
    }
    if (core_entities?.length) {
      contextParts.push(`Important entities: ${core_entities.join(", ")}`);
    }
    if (adjacent_allow_list?.length) {
      contextParts.push(`Related topics of interest: ${adjacent_allow_list.join(", ")}`);
    }
    if (exclude_signals?.length) {
      contextParts.push(`Topics to de-emphasize: ${exclude_signals.join(", ")}`);
    }
    if (contextParts.length > 0) {
      industryContext = `

Industry Context:
${contextParts.join("\n")}`;
    }
  }
  await openAISemaphore.acquire();
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are a news analyst helping product managers stay informed. Analyze articles for relevance to the ${profile.industry_definition} industry.${industryContext}

You must respond with valid JSON in this exact format:
{
  "summary": "2-3 sentence summary highlighting key insights",
  "topics": ["topic1", "topic2", "topic3"],
  "relevance_score": 0.7,
  "selection_reason": "Brief explanation of why this article is relevant"
}

Rules:
- summary: 2-3 sentences, focus on implications for product managers
- topics: 1-6 topic tags (2-50 chars each) that describe the article themes
- relevance_score: 0.0-1.0 based on alignment with the user's industry (${profile.industry_definition}), subtopics (${profile.subtopics.join(", ")}), and key signals${mustHaveSignals.length > 0 ? ` (${mustHaveSignals.slice(0, 5).join(", ")})` : ""}
- selection_reason: 20-200 chars explaining why this article matters to a ${profile.industry_definition} product manager`
          },
          {
            role: "user",
            content: `Analyze and summarize this article:

Title: ${title}

Article:
${articleText.slice(0, 4e3)}`
          }
        ],
        max_tokens: 500,
        temperature: 0.3,
        response_format: { type: "json_object" }
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[OPENAI] API error: ${response.status} - ${errorText}`);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }
    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || "{}";
    try {
      const parsed = JSON.parse(content);
      const summary = parsed.summary || "Summary unavailable";
      const topics = Array.isArray(parsed.topics) && parsed.topics.length > 0 ? parsed.topics.slice(0, 6).map((t) => String(t).slice(0, 50)) : [profile.industry_definition || "General"];
      const relevance_score = typeof parsed.relevance_score === "number" ? Math.max(0.4, Math.min(1, parsed.relevance_score)) : 0.5;
      const selection_reason = parsed.selection_reason && parsed.selection_reason.length >= 20 ? parsed.selection_reason.slice(0, 200) : `Relevant to ${profile.industry_definition} industry trends and insights.`;
      console.log(`[OPENAI] Success: ${summary.slice(0, 100)}... (score: ${relevance_score})`);
      return { summary, topics, relevance_score, selection_reason };
    } catch (parseError) {
      console.error(`[OPENAI] JSON parse error, using fallback:`, parseError);
      return {
        summary: content.slice(0, 600),
        topics: [profile.industry_definition || "General"],
        relevance_score: 0.5,
        selection_reason: `Relevant to ${profile.industry_definition} industry trends.`
      };
    }
  } finally {
    openAISemaphore.release();
  }
}
async function processSourceDirectly(payload) {
  try {
    const { source, time_window, profile, constraints, request_context } = payload;
    let articlesFound = 0;
    let articlesFetched = 0;
    let articlesSummarized = 0;
    let feedUrls = source.seed_rss_urls || [];
    let sitemapUrls = source.seed_sitemap_urls || [];
    if (feedUrls.length === 0 && sitemapUrls.length === 0 && source.homepage_url) {
      const discoverResult = await discoverSourceEndpoints({
        homepage_url: source.homepage_url,
        allowed_domains: source.allowed_domains,
        max_candidates_per_type: 10
      });
      if (discoverResult.status_code === 200 && discoverResult.data) {
        const discovered = discoverResult.data;
        feedUrls = discovered.homepage_discovery?.discovered_feeds?.slice(0, 5) || [];
        sitemapUrls = discovered.homepage_discovery?.discovered_sitemaps?.slice(0, 3) || [];
      }
    }
    const allArticles = [];
    for (const feedUrl of feedUrls.slice(0, 3)) {
      const feedResult = await fetchFeedItems({
        feed_url: feedUrl,
        allowed_domains: source.allowed_domains,
        time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
        max_items_in_window: 10
      });
      if (feedResult.status_code === 200 && feedResult.data) {
        const feedData = feedResult.data;
        allArticles.push(...feedData.items || []);
      }
    }
    if (allArticles.length === 0 && sitemapUrls.length > 0) {
      console.log(`[SITEMAP] RSS failed for ${source.name}, trying ${sitemapUrls.length} sitemaps`);
      for (const sitemapUrl of sitemapUrls.slice(0, 2)) {
        const sitemapResult = await fetchSitemapUrls({
          sitemap_url: sitemapUrl,
          allowed_domains: source.allowed_domains,
          time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
          max_urls: 20
        });
        if (sitemapResult.status_code === 200 && sitemapResult.data) {
          const sitemapData = sitemapResult.data;
          if (sitemapData.is_index && sitemapData.urls && sitemapData.urls.length > 0) {
            const newsSitemap = sitemapData.urls[0];
            console.log(`[SITEMAP] Following sitemap index to: ${newsSitemap.url}`);
            const nestedResult = await fetchSitemapUrls({
              sitemap_url: newsSitemap.url,
              allowed_domains: source.allowed_domains,
              time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
              max_urls: 20
            });
            if (nestedResult.status_code === 200 && nestedResult.data) {
              const nestedData = nestedResult.data;
              for (const item of nestedData.urls || []) {
                allArticles.push({
                  url: item.url,
                  title: item.title || "",
                  published_date: item.lastmod?.split("T")[0]
                });
              }
            }
          } else {
            for (const item of sitemapData.urls || []) {
              allArticles.push({
                url: item.url,
                title: item.title || "",
                published_date: item.lastmod?.split("T")[0]
              });
            }
          }
        }
      }
      if (allArticles.length > 0) {
        console.log(`[SITEMAP] Found ${allArticles.length} articles from sitemaps for ${source.name}`);
      }
    }
    articlesFound = allArticles.length;
    if (allArticles.length === 0) {
      const errorMsg = feedUrls.length === 0 && sitemapUrls.length === 0 ? "No RSS feeds or sitemaps configured" : "No articles found in feeds or sitemaps";
      return { success: false, articlesFound: 0, articlesFetched: 0, articlesSummarized: 0, error: errorMsg };
    }
    const articlesToProcess = allArticles.slice(0, constraints.max_articles_to_summarize);
    console.log(`[SUMMARIZE] Processing ${articlesToProcess.length} of ${articlesFound} articles from ${source.name}`);
    for (const article of articlesToProcess) {
      try {
        let text2 = "";
        let fetchedTitle = "";
        let contentSource = "page";
        const articleResult = await fetchArticle({
          url: article.url,
          allowed_domains: source.allowed_domains,
          max_chars: constraints.max_article_chars
        });
        if (articleResult.status_code === 200 && articleResult.data) {
          const articleData = articleResult.data;
          text2 = articleData.text || "";
          fetchedTitle = articleData.title || "";
          articlesFetched++;
        }
        if (text2.length < 100 && article.description && article.description.length >= 50) {
          text2 = article.description;
          contentSource = "rss";
          console.log(`[SUMMARIZE] Using RSS description for ${article.title} (${text2.length} chars)`);
        }
        if (text2.length < 50) {
          console.log(`[SUMMARIZE] Skipping ${article.url}: insufficient content (${text2.length} chars)`);
          continue;
        }
        const titleToUse = article.title || fetchedTitle || "Untitled";
        console.log(`[SUMMARIZE] Generating summary for: ${titleToUse} (${text2.length} chars from ${contentSource})`);
        const summaryResult = await summarizeArticle(text2, titleToUse, profile);
        console.log(`[SUMMARIZE] Got summary (${summaryResult.summary.length} chars, score: ${summaryResult.relevance_score}), storing...`);
        const storeResult = await storeArticleSummary({
          request_context: {
            report_id: String(request_context.report_id),
            source_run_id: String(request_context.source_run_id)
          },
          source: { name: source.name },
          article: {
            url: article.url,
            title: titleToUse,
            summary: summaryResult.summary,
            topics: summaryResult.topics,
            relevance_score: summaryResult.relevance_score,
            selection_reason: summaryResult.selection_reason,
            published_at: article.published_date
          }
        });
        console.log(`[SUMMARIZE] Store result:`, storeResult.status_code);
        articlesSummarized++;
      } catch (articleError) {
        console.error(`[SUMMARIZE] Error processing article ${article.url}:`, articleError);
      }
    }
    console.log(`[SUMMARIZE] Completed ${source.name}: ${articlesSummarized} articles summarized (found: ${articlesFound}, fetched: ${articlesFetched})`);
    return { success: true, articlesFound, articlesFetched, articlesSummarized };
  } catch (error) {
    return { success: false, articlesFound: 0, articlesFetched: 0, articlesSummarized: 0, error: error.message };
  }
}
async function processJob(job, workerId) {
  console.log(`[WORKER ${workerId}] Processing job ${job.id} for user ${job.userId} (${job.triggerType})`);
  const profile = await storage.getUserProfile(job.userId);
  if (!profile || !profile.industry) {
    await storage.failJob(job.id, "User profile not found or missing industry");
    return;
  }
  const industryProfile = await storage.getIndustryProfile(profile.industry);
  if (industryProfile) {
    console.log(`[WORKER ${workerId}] Loaded industry profile for ${profile.industry} with ${industryProfile.mustHaveSignals?.length || 0} signals`);
  } else {
    console.log(`[WORKER ${workerId}] No industry profile found for ${profile.industry}, using basic profile`);
  }
  const industrySources = await storage.getSourcesByIndustry(profile.industry);
  if (industrySources.length === 0) {
    await storage.failJob(job.id, `No sources found for industry: ${profile.industry}`);
    return;
  }
  let sources2 = [...industrySources];
  if (profile.geography) {
    const regionSources = await storage.getSourcesByRegion(profile.geography);
    console.log(`[WORKER ${workerId}] Found ${regionSources.length} regional sources for ${profile.geography}`);
    const sourceMap = /* @__PURE__ */ new Map();
    for (const s of industrySources) {
      sourceMap.set(s.id, s);
    }
    for (const s of regionSources) {
      if (!sourceMap.has(s.id)) {
        sourceMap.set(s.id, { ...s, status: "regional" });
      }
    }
    sources2 = Array.from(sourceMap.values());
    console.log(`[WORKER ${workerId}] Combined sources: ${industrySources.length} industry + ${regionSources.length} regional = ${sources2.length} unique`);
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
  const sourceResults = sources2.slice(0, WORKER_CONFIG.MAX_SOURCES_PER_JOB).map((s) => ({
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
    const sourceRunPromises = sources2.slice(0, WORKER_CONFIG.MAX_SOURCES_PER_JOB).map(async (source, index) => {
      const sourceRun = await storage.createSourceRun({
        reportId: report.id,
        sourceId: source.id,
        status: "running",
        startedAt: /* @__PURE__ */ new Date()
      });
      sourceResults[index].status = "running";
      const requestId = generateUUID();
      const payload = buildAgentPayload(
        requestId,
        report.id,
        sourceRun.id,
        source,
        profile,
        industryProfile
      );
      const result = await processSourceDirectly(payload);
      if (result.success) {
        sourceResults[index].status = "completed";
        sourceResults[index].articlesSummarized = result.articlesSummarized;
        await storage.updateSourceRun(sourceRun.id, {
          status: "completed",
          articlesFound: result.articlesFound,
          articlesFetched: result.articlesFetched,
          articlesSummarized: result.articlesSummarized,
          finishedAt: /* @__PURE__ */ new Date()
        });
      } else {
        sourceResults[index].status = "failed";
        sourceResults[index].error = result.error;
        await storage.updateSourceRun(sourceRun.id, {
          status: "failed",
          articlesFound: result.articlesFound,
          articlesFetched: result.articlesFetched,
          articlesSummarized: result.articlesSummarized,
          errorMessage: result.error,
          finishedAt: /* @__PURE__ */ new Date()
        });
      }
      return result;
    });
    await Promise.all(sourceRunPromises);
    const completedCount = sourceResults.filter((r) => r.status === "completed").length;
    const failedCount = sourceResults.filter((r) => r.status === "failed").length;
    console.log(`[WORKER ${workerId}] Job ${job.id} finished: ${completedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB} sources completed, ${failedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB} failed`);
    if (completedCount >= WORKER_CONFIG.MIN_SOURCES_FOR_SUCCESS) {
      const status = failedCount > 0 ? "completed_with_errors" : "completed";
      await storage.completeJob(job.id, {
        status,
        sourceResults,
        reportId: report.id
      });
      await storage.updateReportStatus(report.id, status === "completed" ? "complete" : "complete");
      console.log(`[WORKER ${workerId}] Source scrolling ${status} (${completedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB}) - enqueueing insight job for report ${report.id} after 45s delay`);
      await new Promise((resolve) => setTimeout(resolve, 45e3));
      try {
        const insightJob = await storage.enqueueJob(
          job.userId,
          "insight",
          job.triggerType,
          /* @__PURE__ */ new Date(),
          report.id,
          job.id
        );
        if (insightJob) {
          console.log(`[WORKER ${workerId}] Enqueued insight job ${insightJob.id} for report ${report.id}`);
        }
      } catch (insightError) {
        console.error(`[WORKER ${workerId}] Failed to enqueue insight job:`, insightError);
      }
    } else {
      const errors = sourceResults.filter((r) => r.error).map((r) => `${r.sourceName}: ${r.error}`).join("; ");
      await storage.failJob(job.id, `Only ${completedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB} sources completed. Errors: ${errors}`, sourceResults);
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
    console.log(`[WORKER ${workerId}] Polling for jobs...`);
    const stuckCount = await storage.cleanupStuckJobs(WORKER_CONFIG.STUCK_JOB_THRESHOLD_MINUTES);
    if (stuckCount > 0) {
      console.log(`[WORKER ${workerId}] Cleaned up ${stuckCount} stuck jobs`);
    }
    let jobs2 = [];
    try {
      jobs2 = await storage.claimJobs(workerId, "source_scrolling", WORKER_CONFIG.JOBS_PER_TICK);
      console.log(`[WORKER ${workerId}] claimJobs returned ${jobs2.length} jobs`);
    } catch (claimError) {
      console.error(`[WORKER ${workerId}] claimJobs error:`, claimError);
      return;
    }
    if (jobs2.length === 0) {
      return;
    }
    console.log(`[WORKER ${workerId}] Claimed ${jobs2.length} jobs`);
    for (const job of jobs2) {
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
    const job = await storage.enqueueJob(userId, "source_scrolling", "weekly");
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
    const job = await storage.enqueueJob(userId, "source_scrolling", triggerType);
    if (job) {
      console.log(`[JOB QUEUE] Enqueued ${triggerType} job ${job.id} for user ${userId}`);
    } else {
      console.log(`[JOB QUEUE] Skipped ${triggerType} job for user ${userId} (daily limit reached or duplicate)`);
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
          const output = await storage.getReportOutput(report.id);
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
  app2.get("/api/onboarding/article-count", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reports2 = await storage.getReportsByUser(userId);
      if (reports2.length === 0) {
        return res.json({ count: 0, reportId: null });
      }
      const latestReport = reports2[0];
      const count = await storage.getArticleSummaryCountByReport(latestReport.id);
      res.json({ count, reportId: latestReport.id });
    } catch (error) {
      console.error("Error fetching article count:", error);
      res.status(500).json({ message: "Failed to fetch article count" });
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
  app2.get("/api/report-output/:reportId", async (req, res) => {
    try {
      const reportId = parseInt(req.params.reportId);
      const output = await storage.getReportOutput(reportId);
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
      const reportId = parseInt(String(req.params.reportId));
      const topicFilter = req.query.topic;
      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const topicFilterStr = typeof topicFilter === "string" ? topicFilter : void 0;
      const summaries = await storage.getArticleSummariesByReport(reportId, topicFilterStr);
      const sourceRuns2 = await storage.getSourceRunsByReport(reportId);
      const completedSources = sourceRuns2.filter((sr) => sr.status === "ok" || sr.status === "completed" || sr.status === "failed");
      const sourceProgress = {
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
  app2.get("/api/summaries/:reportId", async (req, res) => {
    try {
      const reportId = parseInt(req.params.reportId);
      const summaries = await storage.getArticleSummariesByReport(reportId);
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
      const output = await storage.getReportOutput(reportId);
      if (!output) {
        return res.status(404).json({ message: "No insights available for this report" });
      }
      res.json(output);
    } catch (error) {
      console.error("Error fetching report insights:", error);
      res.status(500).json({ message: "Failed to fetch report insights" });
    }
  });
  app2.get("/api/reports/:reportId/insight-status", isAuthenticated, async (req, res) => {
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
      const insightJob = await storage.getLatestJobForReport(reportId, "insight");
      if (!insightJob) {
        return res.json({
          status: "not_started",
          message: "Insight generation has not started yet"
        });
      }
      const output = insightJob.status === "completed" ? await storage.getReportOutput(reportId) : null;
      res.json({
        status: insightJob.status,
        jobId: insightJob.id,
        startedAt: insightJob.startedAt,
        finishedAt: insightJob.finishedAt,
        error: insightJob.lastError,
        hasOutput: !!output
      });
    } catch (error) {
      console.error("Error fetching insight status:", error);
      res.status(500).json({ message: "Failed to fetch insight status" });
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
    const requestId = crypto2.randomBytes(4).toString("hex");
    try {
      const userId = getCurrentUserId(req);
      console.log(`[DELETE-ACCOUNT ${requestId}] Delete request received`, {
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        userId,
        ip: req.ip || req.headers["x-forwarded-for"] || "unknown",
        userAgent: req.headers["user-agent"]?.substring(0, 100) || "none"
      });
      if (!userId) {
        console.log(`[DELETE-ACCOUNT ${requestId}] No userId found - not authenticated`);
        return res.status(401).json({ message: "Not authenticated" });
      }
      console.log(`[DELETE-ACCOUNT ${requestId}] Starting account deletion for userId: ${userId}`);
      await storage.deleteUserAccount(userId);
      console.log(`[DELETE-ACCOUNT ${requestId}] Account data deleted successfully`);
      req.session.destroy((err) => {
        if (err) {
          console.error(`[DELETE-ACCOUNT ${requestId}] Error destroying session:`, err);
        } else {
          console.log(`[DELETE-ACCOUNT ${requestId}] Session destroyed`);
        }
        res.clearCookie("connect.sid");
        console.log(`[DELETE-ACCOUNT ${requestId}] Cookie cleared, sending response`);
        res.json({ message: "Account deleted successfully" });
      });
    } catch (error) {
      console.error(`[DELETE-ACCOUNT ${requestId}] Error deleting account:`, error);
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
  app2.get("/api/auth/validate-reset-token", async (req, res) => {
    try {
      const token = req.query.token;
      const requestId = crypto2.randomBytes(4).toString("hex");
      console.log(`[RESET-VALIDATE ${requestId}] Token validation request`, {
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        hasToken: !!token,
        tokenPrefix: token ? token.substring(0, 8) + "..." : "none",
        ip: req.ip || req.headers["x-forwarded-for"] || "unknown",
        userAgent: req.headers["user-agent"]?.substring(0, 100) || "none"
      });
      if (!token) {
        console.log(`[RESET-VALIDATE ${requestId}] No token provided`);
        return res.status(400).json({ valid: false, reason: "no_token" });
      }
      const tokenHash = crypto2.createHash("sha256").update(token).digest("hex");
      const resetToken = await storage.getPasswordResetTokenByHash(tokenHash);
      if (!resetToken) {
        console.log(`[RESET-VALIDATE ${requestId}] Token not found in database`);
        return res.status(400).json({ valid: false, reason: "invalid" });
      }
      console.log(`[RESET-VALIDATE ${requestId}] Token found`, {
        tokenId: resetToken.id,
        userId: resetToken.userId,
        createdAt: resetToken.createdAt?.toISOString(),
        expiresAt: resetToken.expiresAt?.toISOString(),
        usedAt: resetToken.usedAt?.toISOString() || "never"
      });
      if (resetToken.usedAt) {
        console.log(`[RESET-VALIDATE ${requestId}] Token already used at ${resetToken.usedAt.toISOString()}`);
        return res.status(400).json({ valid: false, reason: "used" });
      }
      if (/* @__PURE__ */ new Date() > resetToken.expiresAt) {
        console.log(`[RESET-VALIDATE ${requestId}] Token expired at ${resetToken.expiresAt.toISOString()}`);
        return res.status(400).json({ valid: false, reason: "expired" });
      }
      console.log(`[RESET-VALIDATE ${requestId}] Token is valid`);
      res.json({ valid: true });
    } catch (error) {
      console.error("[RESET-VALIDATE] Error:", error);
      res.status(500).json({ valid: false, reason: "error" });
    }
  });
  app2.post("/api/auth/reset-password", async (req, res) => {
    const requestId = crypto2.randomBytes(4).toString("hex");
    try {
      const { token, newPassword } = req.body;
      console.log(`[RESET-PASSWORD ${requestId}] Password reset attempt`, {
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        hasToken: !!token,
        tokenPrefix: token ? token.substring(0, 8) + "..." : "none",
        hasPassword: !!newPassword,
        passwordLength: newPassword?.length || 0,
        ip: req.ip || req.headers["x-forwarded-for"] || "unknown",
        userAgent: req.headers["user-agent"]?.substring(0, 100) || "none",
        origin: req.headers["origin"] || "none",
        referer: req.headers["referer"] || "none"
      });
      if (!token || !newPassword) {
        console.log(`[RESET-PASSWORD ${requestId}] Missing required fields`);
        return res.status(400).json({ message: "Token and new password are required" });
      }
      if (newPassword.length < 6) {
        console.log(`[RESET-PASSWORD ${requestId}] Password too short`);
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      const tokenHash = crypto2.createHash("sha256").update(token).digest("hex");
      const resetToken = await storage.getPasswordResetTokenByHash(tokenHash);
      if (!resetToken) {
        console.log(`[RESET-PASSWORD ${requestId}] Token not found in database`);
        return res.status(400).json({ message: "Invalid or expired reset link" });
      }
      console.log(`[RESET-PASSWORD ${requestId}] Token found`, {
        tokenId: resetToken.id,
        userId: resetToken.userId,
        createdAt: resetToken.createdAt?.toISOString(),
        expiresAt: resetToken.expiresAt?.toISOString(),
        usedAt: resetToken.usedAt?.toISOString() || "never"
      });
      if (resetToken.usedAt) {
        console.log(`[RESET-PASSWORD ${requestId}] TOKEN ALREADY USED - usedAt: ${resetToken.usedAt.toISOString()}`);
        return res.status(400).json({ message: "This reset link has already been used" });
      }
      if (/* @__PURE__ */ new Date() > resetToken.expiresAt) {
        console.log(`[RESET-PASSWORD ${requestId}] Token expired at ${resetToken.expiresAt.toISOString()}`);
        return res.status(400).json({ message: "This reset link has expired" });
      }
      console.log(`[RESET-PASSWORD ${requestId}] Token valid, updating password...`);
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await storage.updateUserPassword(resetToken.userId, newPasswordHash);
      console.log(`[RESET-PASSWORD ${requestId}] Password updated, marking token as used...`);
      await storage.markPasswordResetTokenUsed(resetToken.id);
      console.log(`[RESET-PASSWORD ${requestId}] SUCCESS - Password reset complete`);
      res.json({ message: "Password has been reset successfully" });
    } catch (error) {
      console.error(`[RESET-PASSWORD ${requestId}] Error:`, error);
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
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: "Failed to create account", error: errorMessage });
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
  app2.get("/api/jobs/daily-runs-count", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.id;
      const count = await storage.getDailyJobCount(userId, "preferences_update");
      const maxDaily = 3;
      res.json({
        count,
        maxDaily,
        remaining: Math.max(0, maxDaily - count),
        canRun: count < maxDaily
      });
    } catch (error) {
      console.error("Error getting daily runs count:", error);
      res.status(500).json({ message: "Failed to get daily runs count" });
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
      const sourcesToUse = industrySources.slice(0, 7);
      for (const source of sourcesToUse) {
        await storage.createSourceRun({
          reportId: report.id,
          sourceId: source.id,
          status: "queued"
        });
      }
      res.json({
        report_id: report.id,
        status: "running"
      });
      runReportOrchestration(report.id).catch((err) => {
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
      const output = await storage.getReportOutput(reportId);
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

// server/insight-worker.ts
import crypto3 from "crypto";
var DEFAULT_OPENAI_API_URL = "https://api.openai.com/v1/responses";
function getOpenAIApiUrl() {
  return process.env.OPENAI_API_URL || DEFAULT_OPENAI_API_URL;
}
function getMCPServerUrl() {
  const isProduction2 = process.env.NODE_ENV === "production";
  const domain = isProduction2 ? process.env.REPLIT_DOMAINS : process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;
  return domain ? `https://${domain}/api/sse` : "http://localhost:5000/api/sse";
}
function generateUUID2() {
  return crypto3.randomUUID();
}
var INSIGHT_WORKER_CONFIG = {
  POLL_INTERVAL_MS: 1e4,
  JOBS_PER_TICK: 1,
  HEARTBEAT_INTERVAL_MS: 3e4,
  BACKOFF_BASE_MS: 2e3,
  BACKOFF_MAX_MS: 3e4,
  BACKOFF_JITTER_MS: 1e3,
  MAX_RETRIES: 5
};
function calculateBackoffDelay(attempt) {
  const exponentialDelay = INSIGHT_WORKER_CONFIG.BACKOFF_BASE_MS * Math.pow(2, attempt);
  const jitter = Math.random() * INSIGHT_WORKER_CONFIG.BACKOFF_JITTER_MS;
  return Math.min(exponentialDelay + jitter, INSIGHT_WORKER_CONFIG.BACKOFF_MAX_MS);
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function formatDateUTC2(date) {
  return date.toISOString().split("T")[0];
}
function getTimeWindow2() {
  const now = /* @__PURE__ */ new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 7);
  return {
    start_date: formatDateUTC2(startDate),
    end_date: formatDateUTC2(endDate)
  };
}
function buildInsightAgentPayload(requestId, insightJob, profile) {
  const timeWindow = getTimeWindow2();
  return {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      reportId: insightJob.reportId,
      insight_job_id: insightJob.id
    },
    profile: {
      industry: profile.industry || "",
      industry_definition: profile.industryDefinition || "",
      subtopics: profile.subtopics || [],
      role_level: profile.roleLevel || "individual_contributor",
      exclusions: profile.exclusions || []
    },
    constraints: {
      max_takeaways: 5,
      max_changes: 4,
      min_articles_required: 5,
      max_items_to_consider: 100
    },
    time_window: timeWindow
  };
}
function buildInsightAgentInstructions(payload) {
  return `You are an insight agent for Newsably, a news intelligence platform. Your job is to analyze article summaries and generate actionable insights for product managers.

## MANDATORY: You MUST call BOTH tools

Your task is NOT complete until you have called BOTH of these tools:
1. fetch_report_article_summaries - to get the articles
2. upsert_report_output - to save your analysis

If you do not call upsert_report_output, the user will see NO insights and the job will FAIL. You MUST call it even if you only have a few articles.

## Step 1: Fetch Articles
Call fetch_report_article_summaries with:
- report_id: ${payload.request_context.reportId}

## Step 2: Analyze and Store (REQUIRED - DO NOT SKIP)
After receiving the articles, analyze them and IMMEDIATELY call upsert_report_output.

Even if you receive only 1-2 articles, you MUST still call upsert_report_output with whatever insights you can generate.

Context for analysis:
- Industry: ${payload.profile.industry}
- Industry Definition: ${payload.profile.industry_definition}
- Subtopics: ${payload.profile.subtopics.join(", ")}
- Role Level: ${payload.profile.role_level}
- Exclusions: ${payload.profile.exclusions.join(", ") || "None"}
- Time window: ${payload.time_window.start_date} to ${payload.time_window.end_date}

Call upsert_report_output with this EXACT structure:
{
  "schema_version": "v1",
  "request_context": {
    "reportId": ${payload.request_context.reportId}
  },
  "output": {
    "executiveSummary": "2-3 sentence summary of key developments",
    "keyTakeaways": ["insight 1", "insight 2", ...up to ${payload.constraints.max_takeaways}],
    "watchedChanges": [
      {
        "whatChanged": ["bullet 1", "bullet 2"],
        "whyItMatters": ["bullet 1", "bullet 2"],
        "recommendedActions": ["action 1", "action 2"]
      }
    ],
    "sourcesUsed": ["Source 1", "Source 2", ...]
  }
}

CRITICAL REMINDERS:
- You MUST call upsert_report_output. This is NON-NEGOTIABLE.
- Even with few articles, generate whatever insights you can.
- The sourcesUsed array should contain the source_name values from the articles.
- Focus on insights actionable for someone at the ${payload.profile.role_level} level.`;
}
async function callInsightAgent(payload) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { success: false, error: "OPENAI_API_KEY not configured" };
  }
  const toolSecret = process.env.TOOL_SECRET;
  if (!toolSecret) {
    return { success: false, error: "TOOL_SECRET not configured for MCP authentication" };
  }
  const apiUrl = getOpenAIApiUrl();
  const mcpServerUrl = getMCPServerUrl();
  const instructions = buildInsightAgentInstructions(payload);
  console.log(`[INSIGHT_WORKER] Calling Responses API with MCP server: ${mcpServerUrl}`);
  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o",
        input: `Analyze the news articles and generate insights for report ${payload.request_context.reportId}. Follow the instructions carefully.`,
        instructions,
        tools: [
          {
            type: "mcp",
            server_label: "newsably",
            server_url: mcpServerUrl,
            headers: {
              "Authorization": `Bearer ${toolSecret}`
            },
            require_approval: "never"
          }
        ],
        tool_choice: "auto",
        parallel_tool_calls: false
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      const isRateLimited = response.status === 429;
      console.error(`[INSIGHT_WORKER] OpenAI API error: ${response.status} - ${errorText}`);
      return {
        success: false,
        error: `OpenAI API error: ${response.status}`,
        isRateLimited
      };
    }
    const result = await response.json();
    console.log(`[INSIGHT_WORKER] Insight agent call successful, response_id: ${result.id || "unknown"}, status: ${result.status || "unknown"}`);
    const output = result.output || [];
    console.log(`[INSIGHT_WORKER] Agent completed with ${output.length} output items`);
    const outputTypes = output.map((item) => item.type);
    console.log(`[INSIGHT_WORKER] Output types: ${JSON.stringify(outputTypes)}`);
    const mcpCalls = output.filter((item) => item.type === "mcp_call");
    let foundUpsertCall = false;
    if (mcpCalls.length > 0) {
      const toolNames = mcpCalls.map((call) => call.name || call.tool_name || "unknown");
      console.log(`[INSIGHT_WORKER] MCP tools called: ${JSON.stringify(toolNames)}`);
      foundUpsertCall = toolNames.some((name) => name.includes("upsert_report_output"));
      for (const call of mcpCalls) {
        const callName = call.name || call.tool_name || "unknown";
        const callId = call.id || call.call_id || "unknown";
        console.log(`[INSIGHT_WORKER] MCP call: ${callName} (id: ${callId})`);
        if (call.arguments) {
          const argsStr = typeof call.arguments === "string" ? call.arguments : JSON.stringify(call.arguments);
          console.log(`[INSIGHT_WORKER] MCP call ${callName} arguments: ${argsStr.substring(0, 300)}${argsStr.length > 300 ? "...[truncated]" : ""}`);
        }
        const callOutput = output.find(
          (item) => item.type === "mcp_call_output" && (item.call_id === callId || item.id === callId)
        );
        if (callOutput) {
          const outputContent = callOutput.output || callOutput.content || "no output";
          const truncatedOutput = typeof outputContent === "string" && outputContent.length > 500 ? outputContent.substring(0, 500) + "...[truncated]" : JSON.stringify(outputContent).substring(0, 500);
          console.log(`[INSIGHT_WORKER] MCP call ${callName} output: ${truncatedOutput}`);
        } else {
          console.log(`[INSIGHT_WORKER] MCP call ${callName} has no matching output in response`);
        }
      }
    } else {
      console.warn(`[INSIGHT_WORKER] No MCP calls were made by the agent`);
      for (let i = 0; i < Math.min(output.length, 3); i++) {
        console.log(`[INSIGHT_WORKER] Output item ${i}: ${JSON.stringify(output[i]).substring(0, 300)}`);
      }
    }
    console.log(`[INSIGHT_WORKER] upsert_report_output called: ${foundUpsertCall}`);
    const messages = output.filter((item) => item.type === "message");
    for (const msg of messages) {
      const content = msg.content || [];
      for (const c of content) {
        if (c.type === "output_text" || c.type === "text") {
          const text2 = c.text || c.output_text || "";
          console.log(`[INSIGHT_WORKER] Agent message: ${text2.substring(0, 300)}${text2.length > 300 ? "...[truncated]" : ""}`);
        }
      }
    }
    return { success: true, runId: result.id };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`[INSIGHT_WORKER] Error calling insight agent:`, error);
    return { success: false, error: errorMessage };
  }
}
async function processInsightJob(job, workerId) {
  console.log(`[INSIGHT_WORKER ${workerId}] Processing insight job ${job.id} for report ${job.reportId}`);
  const heartbeatInterval = setInterval(async () => {
    try {
      await storage.updateJobHeartbeat(job.id);
    } catch (e) {
      console.error(`[INSIGHT_WORKER ${workerId}] Heartbeat error for job ${job.id}:`, e);
    }
  }, INSIGHT_WORKER_CONFIG.HEARTBEAT_INTERVAL_MS);
  try {
    const profile = await storage.getUserProfile(job.userId);
    if (!profile) {
      throw new Error(`User profile not found for user ${job.userId}`);
    }
    let attempt = 0;
    let lastError;
    while (attempt < INSIGHT_WORKER_CONFIG.MAX_RETRIES) {
      const requestId = generateUUID2();
      const payload = buildInsightAgentPayload(requestId, job, profile);
      console.log(`[INSIGHT_WORKER ${workerId}] Calling insight agent (attempt ${attempt + 1}/${INSIGHT_WORKER_CONFIG.MAX_RETRIES}) with request_id: ${requestId}`);
      const result = await callInsightAgent(payload);
      if (result.success) {
        const output = await storage.getReportOutput(job.reportId);
        if (output) {
          await storage.completeJob(job.id, { status: "completed", reportId: job.reportId });
          console.log(`[INSIGHT_WORKER ${workerId}] Insight job ${job.id} completed successfully with output`);
          return;
        } else {
          const errorMsg = "Agent completed but did not store report output";
          console.error(`[INSIGHT_WORKER ${workerId}] ${errorMsg}`);
          await storage.failJob(job.id, errorMsg);
          return;
        }
      }
      if (result.isRateLimited && attempt < INSIGHT_WORKER_CONFIG.MAX_RETRIES - 1) {
        const backoffMs = calculateBackoffDelay(attempt);
        console.log(`[INSIGHT_WORKER ${workerId}] Rate limited (429). Backing off ${Math.round(backoffMs / 1e3)}s before retry ${attempt + 2}/${INSIGHT_WORKER_CONFIG.MAX_RETRIES}`);
        await sleep(backoffMs);
        attempt++;
        lastError = result.error;
        continue;
      }
      lastError = result.error;
      break;
    }
    await storage.failJob(job.id, lastError || "Unknown error after retries");
    console.error(`[INSIGHT_WORKER ${workerId}] Insight job ${job.id} failed after ${attempt + 1} attempts: ${lastError}`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`[INSIGHT_WORKER ${workerId}] Error processing insight job ${job.id}:`, error);
    await storage.failJob(job.id, errorMessage);
  } finally {
    clearInterval(heartbeatInterval);
  }
}
var isInsightWorkerRunning = false;
var insightWorkerInterval = null;
async function insightWorkerTick(workerId) {
  try {
    const cleanedUp = await storage.cleanupStuckJobs(5);
    if (cleanedUp > 0) {
      console.log(`[INSIGHT_WORKER ${workerId}] Cleaned up ${cleanedUp} stuck jobs`);
    }
    const jobs2 = await storage.claimJobs(workerId, "insight", INSIGHT_WORKER_CONFIG.JOBS_PER_TICK);
    if (jobs2.length === 0) {
      return;
    }
    console.log(`[INSIGHT_WORKER ${workerId}] Claimed ${jobs2.length} insight jobs`);
    for (const job of jobs2) {
      try {
        await processInsightJob(job, workerId);
      } catch (error) {
        console.error(`[INSIGHT_WORKER ${workerId}] Error processing insight job ${job.id}:`, error);
        await storage.failJob(job.id, `Unexpected error: ${error.message}`);
      }
    }
  } catch (error) {
    console.error(`[INSIGHT_WORKER ${workerId}] Worker tick error:`, error);
  }
}
function startInsightWorker() {
  if (isInsightWorkerRunning) {
    console.log("[INSIGHT_WORKER] Worker already running");
    return;
  }
  const workerId = `insight-worker-${process.pid}-${Date.now()}`;
  console.log(`[INSIGHT_WORKER] Starting insight job worker: ${workerId}`);
  isInsightWorkerRunning = true;
  insightWorkerTick(workerId);
  insightWorkerInterval = setInterval(() => {
    insightWorkerTick(workerId);
  }, INSIGHT_WORKER_CONFIG.POLL_INTERVAL_MS);
}

// server/index.ts
iconv.encodingExists("utf8");
var app = express2();
var PgSession = connectPgSimple(session);
var pgPool = new pg2.Pool({
  connectionString: process.env.DATABASE_URL
});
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
  store: new PgSession({
    pool: pgPool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),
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
    startInsightWorker();
  });
})();
