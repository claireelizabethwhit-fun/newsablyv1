import { pgTable, serial, varchar, text, timestamp, boolean, integer, real, json, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Users table - authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at"),
});

// User profiles table - onboarding preferences
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  name: varchar("name", { length: 255 }),
  industry: varchar("industry", { length: 100 }),
  industryDefinition: text("industry_definition"),
  roleLevel: varchar("role_level", { length: 100 }),
  geography: varchar("geography", { length: 100 }),
  timezone: varchar("timezone", { length: 100 }).default("Europe/London"),
  subtopics: json("subtopics").$type<string[]>().default([]),
  exclusions: json("exclusions").$type<string[]>().default([]),
  preferences: json("preferences").$type<{ tone?: string; depth?: string; maxItems?: number }>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Sources table - news source configuration
export const sources = pgTable("sources", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  homepageUrl: varchar("homepage_url", { length: 500 }).notNull(),
  allowedDomains: json("allowed_domains").$type<string[]>().default([]),
  seedRssUrls: json("seed_rss_urls").$type<string[]>().default([]),
  seedSitemapUrls: json("seed_sitemap_urls").$type<string[]>().default([]),
  isActive: boolean("is_active").default(true).notNull(),
});

// Industries table - industry profile data for agent context
export const industries = pgTable("industries", {
  id: serial("id").primaryKey(),
  industry: varchar("industry", { length: 100 }).unique().notNull(),
  mustHaveSignals: json("must_have_signals").$type<string[]>().default([]),
  coreEntities: json("core_entities").$type<string[]>().default([]),
  adjacentAllowList: json("adjacent_allow_list").$type<string[]>().default([]),
  excludeSignals: json("exclude_signals").$type<string[]>().default([]),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Source-Industry mappings table - maps sources to industries with anchor/specialist status
export const sourceIndustryMappings = pgTable("source_industry_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  industry: varchar("industry", { length: 100 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(),
});

// Source-Region mappings table - maps sources to geographic regions
export const sourceRegionMappings = pgTable("source_region_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  region: varchar("region", { length: 100 }).notNull(),
});

// Reports table - main tracking table for user-requested reports
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  reportType: varchar("report_type", { length: 20 }).default("daily").notNull(),
  industry: varchar("industry", { length: 100 }),
  roleLevel: varchar("role_level", { length: 100 }),
  geography: varchar("geography", { length: 100 }),
  subtopics: json("subtopics").$type<string[]>().default([]),
  exclusions: json("exclusions").$type<string[]>().default([]),
  preferences: json("preferences").$type<{ tone?: string; depth?: string; maxItems?: number }>().default({}),
  timeWindowStart: timestamp("time_window_start"),
  timeWindowEnd: timestamp("time_window_end"),
  status: varchar("status", { length: 50 }).default("running").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
});

// Source runs table - per-source scraping runs (now references reports directly)
export const sourceRuns = pgTable("source_runs", {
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
  finishedAt: timestamp("finished_at"),
});

// Article summaries table - source_scrolling agent output
export const articleSummaries = pgTable("article_summaries", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id),
  requestId: varchar("request_id", { length: 100 }),
  sourceName: varchar("source_name", { length: 255 }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  url: varchar("url", { length: 1000 }).notNull(),
  publishedAt: varchar("published_at", { length: 20 }),
  topics: json("topics").$type<string[]>().default([]),
  relevanceScore: real("relevance_score"),
  selectionReason: text("selection_reason"),
  evidenceUrls: json("evidence_urls").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueSourceRunUrl: unique().on(table.sourceRunId, table.url),
}));

// Watched change item type for insight agent output
export type WatchedChangeItem = {
  whatChanged: string[];
  whyItMatters: string[];
  recommendedActions: string[];
};

// Report outputs table - insight agent final output (now references reports directly)
export const reportOutputs = pgTable("report_outputs", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id).notNull().unique(),
  outputJson: json("output_json").notNull(),
  sourcesScanned: integer("sources_scanned").default(0),
  sourceCoverage: real("source_coverage"),
  executiveSummary: text("executive_summary"),
  keyTakeaways: json("key_takeaways").$type<string[]>().default([]),
  watchedChanges: json("watched_changes").$type<WatchedChangeItem[]>(),
  reportSummaries: text("report_summaries"),
  sourcesUsed: json("sources_used").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Feature interest tracking - tracks user interest in upcoming features
export const featureInterestClicks = pgTable("feature_interest_clicks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  featureName: varchar("feature_name", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Password reset tokens - for email-based password recovery
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tokenHash: varchar("token_hash", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Unified jobs table - job queue for all agent types
export const jobs = pgTable("jobs", {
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
  sourceResults: json("source_results").$type<{
    sourceId: number;
    sourceName: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    agentRunId?: string;
    error?: string;
    articlesSummarized?: number;
  }[]>().default([]),
  
  parentJobId: integer("parent_job_id"),
  agentRunId: varchar("agent_run_id", { length: 100 }),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
  reports: many(reports),
  jobs: many(jobs),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one, many }) => ({
  user: one(users, {
    fields: [reports.userId],
    references: [users.id],
  }),
  sourceRuns: many(sourceRuns),
  reportOutput: one(reportOutputs, {
    fields: [reports.id],
    references: [reportOutputs.reportId],
  }),
  jobs: many(jobs),
}));

export const sourceRunsRelations = relations(sourceRuns, ({ one, many }) => ({
  report: one(reports, {
    fields: [sourceRuns.reportId],
    references: [reports.id],
  }),
  source: one(sources, {
    fields: [sourceRuns.sourceId],
    references: [sources.id],
  }),
  articleSummaries: many(articleSummaries),
}));

export const articleSummariesRelations = relations(articleSummaries, ({ one }) => ({
  report: one(reports, {
    fields: [articleSummaries.reportId],
    references: [reports.id],
  }),
  sourceRun: one(sourceRuns, {
    fields: [articleSummaries.sourceRunId],
    references: [sourceRuns.id],
  }),
}));

export const reportOutputsRelations = relations(reportOutputs, ({ one }) => ({
  report: one(reports, {
    fields: [reportOutputs.reportId],
    references: [reports.id],
  }),
}));

export const sourcesRelations = relations(sources, ({ many }) => ({
  industryMappings: many(sourceIndustryMappings),
  regionMappings: many(sourceRegionMappings),
  sourceRuns: many(sourceRuns),
}));

export const sourceIndustryMappingsRelations = relations(sourceIndustryMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceIndustryMappings.sourceId],
    references: [sources.id],
  }),
}));

export const sourceRegionMappingsRelations = relations(sourceRegionMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceRegionMappings.sourceId],
    references: [sources.id],
  }),
}));

export const jobsRelations = relations(jobs, ({ one }) => ({
  user: one(users, {
    fields: [jobs.userId],
    references: [users.id],
  }),
  report: one(reports, {
    fields: [jobs.reportId],
    references: [reports.id],
  }),
}));

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;
export type Source = typeof sources.$inferSelect;
export type InsertSource = typeof sources.$inferInsert;
export type SourceIndustryMapping = typeof sourceIndustryMappings.$inferSelect;
export type InsertSourceIndustryMapping = typeof sourceIndustryMappings.$inferInsert;
export type SourceRegionMapping = typeof sourceRegionMappings.$inferSelect;
export type InsertSourceRegionMapping = typeof sourceRegionMappings.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;
export type SourceRun = typeof sourceRuns.$inferSelect;
export type InsertSourceRun = typeof sourceRuns.$inferInsert;
export type ArticleSummary = typeof articleSummaries.$inferSelect;
export type InsertArticleSummary = typeof articleSummaries.$inferInsert;
export type ReportOutput = typeof reportOutputs.$inferSelect;
export type InsertReportOutput = typeof reportOutputs.$inferInsert;
export type FeatureInterestClick = typeof featureInterestClicks.$inferSelect;
export type InsertFeatureInterestClick = typeof featureInterestClicks.$inferInsert;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;
export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;
export type Industry = typeof industries.$inferSelect;
export type InsertIndustry = typeof industries.$inferInsert;
