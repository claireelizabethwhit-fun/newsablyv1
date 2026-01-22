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

// Source-Industry mappings table - maps sources to industries with anchor/specialist status
export const sourceIndustryMappings = pgTable("source_industry_mappings", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => sources.id).notNull(),
  industry: varchar("industry", { length: 100 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(), // 'anchor' or 'specialist'
});

// Reports table - user-requested reports
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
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

// Report runs table - agent orchestration
export const reportRuns = pgTable("report_runs", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  appVersion: varchar("app_version", { length: 50 }),
  promptVersionSourceScrolling: varchar("prompt_version_source_scrolling", { length: 50 }),
  promptVersionInsight: varchar("prompt_version_insight", { length: 50 }),
  status: varchar("status", { length: 50 }).default("running").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Source runs table - per-source scraping runs
export const sourceRuns = pgTable("source_runs", {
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
  finishedAt: timestamp("finished_at"),
});

// Article summaries table - source_scrolling agent output
export const articleSummaries = pgTable("article_summaries", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id"),
  runId: integer("run_id"),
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

// Report outputs table - insight agent final output
export const reportOutputs = pgTable("report_outputs", {
  id: serial("id").primaryKey(),
  reportRunId: integer("report_run_id").references(() => reportRuns.id).notNull().unique(),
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

// Agent calls table - debugging/traceability
export const agentCalls = pgTable("agent_calls", {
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
  finishedAt: timestamp("finished_at"),
});

// Tool calls table - debugging/traceability
export const toolCalls = pgTable("tool_calls", {
  id: serial("id").primaryKey(),
  sourceRunId: integer("source_run_id").references(() => sourceRuns.id).notNull(),
  toolName: varchar("tool_name", { length: 100 }).notNull(),
  inputJson: json("input_json"),
  outputJson: json("output_json"),
  status: varchar("status", { length: 50 }).default("ok").notNull(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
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

// Source scrolling jobs - job queue for triggering source_scrolling agent
export const sourceScrollingJobs = pgTable("source_scrolling_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  triggerType: varchar("trigger_type", { length: 50 }).notNull(), // 'onboarding' | 'preferences_update' | 'weekly'
  priority: integer("priority").notNull(), // 1=onboarding (highest), 2=preferences_update, 3=weekly (lowest)
  scheduledFor: timestamp("scheduled_for").notNull(),
  status: varchar("status", { length: 50 }).default("queued").notNull(), // 'queued' | 'running' | 'completed' | 'completed_with_errors' | 'failed'
  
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
  sourceResults: json("source_results").$type<{
    sourceId: number;
    sourceName: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    agentRunId?: string;
    error?: string;
    articlesSummarized?: number;
  }[]>().default([]),
  reportId: integer("report_id").references(() => reports.id),
  runId: integer("run_id").references(() => reportRuns.id),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
// Note: Idempotency enforced via unique index on (user_id, trigger_type, scheduled_for::date) - see migration

// Insight jobs - job queue for triggering insight agent after source_scrolling completes
export const insightJobs = pgTable("insight_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  sourceScrollingJobId: integer("source_scrolling_job_id").references(() => sourceScrollingJobs.id).notNull(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  reportRunId: integer("report_run_id").references(() => reportRuns.id).notNull(),
  status: varchar("status", { length: 50 }).default("queued").notNull(), // 'queued' | 'running' | 'completed' | 'failed'
  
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
  agentRunId: varchar("agent_run_id", { length: 100 }),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  durationMs: integer("duration_ms"),
  
  // Timestamps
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
  sourceScrollingJobs: many(sourceScrollingJobs),
  insightJobs: many(insightJobs),
}));

export const sourceScrollingJobsRelations = relations(sourceScrollingJobs, ({ one, many }) => ({
  user: one(users, {
    fields: [sourceScrollingJobs.userId],
    references: [users.id],
  }),
  report: one(reports, {
    fields: [sourceScrollingJobs.reportId],
    references: [reports.id],
  }),
  reportRun: one(reportRuns, {
    fields: [sourceScrollingJobs.runId],
    references: [reportRuns.id],
  }),
  insightJobs: many(insightJobs),
}));

export const insightJobsRelations = relations(insightJobs, ({ one }) => ({
  user: one(users, {
    fields: [insightJobs.userId],
    references: [users.id],
  }),
  sourceScrollingJob: one(sourceScrollingJobs, {
    fields: [insightJobs.sourceScrollingJobId],
    references: [sourceScrollingJobs.id],
  }),
  report: one(reports, {
    fields: [insightJobs.reportId],
    references: [reports.id],
  }),
  reportRun: one(reportRuns, {
    fields: [insightJobs.reportRunId],
    references: [reportRuns.id],
  }),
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
  reportRuns: many(reportRuns),
}));

export const reportRunsRelations = relations(reportRuns, ({ one, many }) => ({
  report: one(reports, {
    fields: [reportRuns.reportId],
    references: [reports.id],
  }),
  sourceRuns: many(sourceRuns),
  reportOutputs: many(reportOutputs),
  agentCalls: many(agentCalls),
}));

export const sourceRunsRelations = relations(sourceRuns, ({ one, many }) => ({
  reportRun: one(reportRuns, {
    fields: [sourceRuns.reportRunId],
    references: [reportRuns.id],
  }),
  source: one(sources, {
    fields: [sourceRuns.sourceId],
    references: [sources.id],
  }),
  articleSummaries: many(articleSummaries),
  agentCalls: many(agentCalls),
  toolCalls: many(toolCalls),
}));

export const articleSummariesRelations = relations(articleSummaries, ({ one }) => ({
  sourceRun: one(sourceRuns, {
    fields: [articleSummaries.sourceRunId],
    references: [sourceRuns.id],
  }),
}));

export const reportOutputsRelations = relations(reportOutputs, ({ one }) => ({
  reportRun: one(reportRuns, {
    fields: [reportOutputs.reportRunId],
    references: [reportRuns.id],
  }),
}));

export const agentCallsRelations = relations(agentCalls, ({ one }) => ({
  reportRun: one(reportRuns, {
    fields: [agentCalls.reportRunId],
    references: [reportRuns.id],
  }),
  sourceRun: one(sourceRuns, {
    fields: [agentCalls.sourceRunId],
    references: [sourceRuns.id],
  }),
}));

export const toolCallsRelations = relations(toolCalls, ({ one }) => ({
  sourceRun: one(sourceRuns, {
    fields: [toolCalls.sourceRunId],
    references: [sourceRuns.id],
  }),
}));

export const sourcesRelations = relations(sources, ({ many }) => ({
  industryMappings: many(sourceIndustryMappings),
  sourceRuns: many(sourceRuns),
}));

export const sourceIndustryMappingsRelations = relations(sourceIndustryMappings, ({ one }) => ({
  source: one(sources, {
    fields: [sourceIndustryMappings.sourceId],
    references: [sources.id],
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
export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;
export type ReportRun = typeof reportRuns.$inferSelect;
export type InsertReportRun = typeof reportRuns.$inferInsert;
export type SourceRun = typeof sourceRuns.$inferSelect;
export type InsertSourceRun = typeof sourceRuns.$inferInsert;
export type ArticleSummary = typeof articleSummaries.$inferSelect;
export type InsertArticleSummary = typeof articleSummaries.$inferInsert;
export type ReportOutput = typeof reportOutputs.$inferSelect;
export type InsertReportOutput = typeof reportOutputs.$inferInsert;
export type AgentCall = typeof agentCalls.$inferSelect;
export type InsertAgentCall = typeof agentCalls.$inferInsert;
export type ToolCall = typeof toolCalls.$inferSelect;
export type InsertToolCall = typeof toolCalls.$inferInsert;
export type FeatureInterestClick = typeof featureInterestClicks.$inferSelect;
export type InsertFeatureInterestClick = typeof featureInterestClicks.$inferInsert;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;
export type SourceScrollingJob = typeof sourceScrollingJobs.$inferSelect;
export type InsertSourceScrollingJob = typeof sourceScrollingJobs.$inferInsert;
export type InsightJob = typeof insightJobs.$inferSelect;
export type InsertInsightJob = typeof insightJobs.$inferInsert;
