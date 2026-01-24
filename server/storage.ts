import { 
  users, userProfiles, sources, sourceIndustryMappings, reports, reportRuns, sourceRuns, 
  articleSummaries, reportOutputs, agentCalls, toolCalls, featureInterestClicks, passwordResetTokens,
  sourceScrollingJobs, insightJobs,
  type User, type InsertUser, 
  type UserProfile, type InsertUserProfile,
  type Source, type InsertSource,
  type SourceIndustryMapping, type InsertSourceIndustryMapping,
  type Report, type InsertReport,
  type ReportRun, type InsertReportRun,
  type SourceRun, type InsertSourceRun,
  type ArticleSummary, type InsertArticleSummary,
  type ReportOutput, type InsertReportOutput,
  type AgentCall, type InsertAgentCall,
  type ToolCall, type InsertToolCall,
  type FeatureInterestClick,
  type PasswordResetToken, type InsertPasswordResetToken,
  type SourceScrollingJob, type InsertSourceScrollingJob,
  type InsightJob, type InsertInsightJob
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, inArray, lt, gte, isNull, or, sql, asc } from "drizzle-orm";

// Job trigger types with priority
export type JobTriggerType = 'onboarding' | 'preferences_update' | 'weekly';
const TRIGGER_PRIORITY: Record<JobTriggerType, number> = {
  onboarding: 1,
  preferences_update: 2,
  weekly: 3,
};

// Source result type for job tracking
export type SourceResult = {
  sourceId: number;
  sourceName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  agentRunId?: string;
  error?: string;
  articlesSummarized?: number;
};

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserLastLogin(id: number): Promise<void>;
  updateUserEmail(id: number, email: string): Promise<void>;
  updateUserPassword(id: number, passwordHash: string): Promise<void>;
  deleteUserAccount(userId: number): Promise<void>;
  
  // User Profiles
  getUserProfile(userId: number): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: number, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;
  
  // Sources
  getSources(): Promise<Source[]>;
  getActiveSources(): Promise<Source[]>;
  getSource(id: number): Promise<Source | undefined>;
  createSource(source: InsertSource): Promise<Source>;
  getSourcesByIndustry(industry: string): Promise<(Source & { status: string })[]>;
  createSourceIndustryMapping(mapping: InsertSourceIndustryMapping): Promise<SourceIndustryMapping>;
  
  // Reports
  getReportsByUser(userId: number): Promise<Report[]>;
  getReport(id: number): Promise<Report | undefined>;
  createReport(report: InsertReport): Promise<Report>;
  updateReportStatus(id: number, status: string, errorMessage?: string): Promise<void>;
  
  // Report Runs
  getReportRun(id: number): Promise<ReportRun | undefined>;
  getReportRunsByReport(reportId: number): Promise<ReportRun[]>;
  createReportRun(run: InsertReportRun): Promise<ReportRun>;
  updateReportRunStatus(id: number, status: string): Promise<void>;
  
  // Source Runs
  getSourceRun(id: number): Promise<SourceRun | undefined>;
  getSourceRunsByReportRun(reportRunId: number): Promise<SourceRun[]>;
  createSourceRun(run: InsertSourceRun): Promise<SourceRun>;
  updateSourceRun(id: number, updates: Partial<InsertSourceRun>): Promise<void>;
  
  // Article Summaries
  getArticleSummariesBySourceRun(sourceRunId: number): Promise<ArticleSummary[]>;
  getArticleSummariesByReportRun(reportRunId: number): Promise<ArticleSummary[]>;
  getArticleSummariesByReport(reportId: number, topicFilter?: string): Promise<ArticleSummary[]>;
  getTopicFrequenciesByReport(reportId: number): Promise<{ topic: string; count: number }[]>;
  getArticleSummaryCountByReport(reportId: number): Promise<number>;
  createArticleSummary(summary: InsertArticleSummary): Promise<ArticleSummary>;
  storeArticleSummary(data: {
    reportId: number | null;
    runId: number | null;
    sourceRunId: number | null;
    requestId: string | null;
    sourceName: string | null;
    url: string;
    title: string;
    summary: string;
    publishedAt: string | null;
    topics: string[];
    relevanceScore: number | null;
    selectionReason: string | null;
    evidenceUrls: string[];
  }): Promise<{ id: number; isDuplicate: boolean }>;
  listArticleSummaries(filters: {
    reportId: number | null;
    runId: number | null;
    sourceRunId: number | null;
    limit: number;
  }): Promise<ArticleSummary[]>;
  
  // For Insight Agent: Get article summaries for a report run, ordered by date and relevance
  getArticleSummariesForInsightAgent(reportRunId: number, maxItems: number): Promise<ArticleSummary[]>;
  
  // Report Outputs
  getReportOutput(reportRunId: number): Promise<ReportOutput | undefined>;
  getReportOutputByReport(reportId: number): Promise<ReportOutput | undefined>;
  createReportOutput(output: InsertReportOutput): Promise<ReportOutput>;
  upsertReportOutput(reportRunId: number, data: Omit<InsertReportOutput, 'reportRunId'>): Promise<{ id: number; isUpdate: boolean }>;
  
  // Agent Calls (debugging)
  createAgentCall(call: InsertAgentCall): Promise<AgentCall>;
  getAgentCallsByReportRun(reportRunId: number): Promise<AgentCall[]>;
  updateAgentCall(id: number, updates: Partial<InsertAgentCall>): Promise<void>;
  
  // Tool Calls (debugging)
  createToolCall(call: InsertToolCall): Promise<ToolCall>;
  getToolCallsBySourceRun(sourceRunId: number): Promise<ToolCall[]>;
  
  // Feature Interest Tracking
  trackFeatureInterest(userId: number | null, featureName: string): Promise<FeatureInterestClick>;
  
  // Password Reset Tokens
  createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenUsed(id: number): Promise<void>;
  invalidateUserPasswordResetTokens(userId: number): Promise<void>;
  
  // Source Scrolling Jobs (Job Queue)
  enqueueJob(userId: number, triggerType: JobTriggerType, scheduledFor?: Date): Promise<SourceScrollingJob | null>;
  getDailyJobCount(userId: number, triggerType: JobTriggerType): Promise<number>;
  claimJobs(workerId: string, limit?: number): Promise<SourceScrollingJob[]>;
  updateJobHeartbeat(jobId: number): Promise<void>;
  completeJob(jobId: number, data: {
    status: 'completed' | 'completed_with_errors';
    sourceResults: SourceResult[];
    reportId: number;
    runId: number;
  }): Promise<void>;
  failJob(jobId: number, error: string, sourceResults?: SourceResult[]): Promise<void>;
  cleanupStuckJobs(staleMinutes?: number): Promise<number>;
  getActiveUsersForWeeklyJobs(): Promise<number[]>;
  getJob(jobId: number): Promise<SourceScrollingJob | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserLastLogin(id: number): Promise<void> {
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, id));
  }

  async updateUserEmail(id: number, email: string): Promise<void> {
    await db.update(users).set({ email }).where(eq(users.id, id));
  }

  async updateUserPassword(id: number, passwordHash: string): Promise<void> {
    await db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }

  // User Profiles
  async getUserProfile(userId: number): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile || undefined;
  }

  async createUserProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [created] = await db.insert(userProfiles).values(profile).returning();
    return created;
  }

  async updateUserProfile(userId: number, updates: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const [updated] = await db
      .update(userProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated || undefined;
  }

  // Sources
  async getSources(): Promise<Source[]> {
    return db.select().from(sources);
  }

  async getActiveSources(): Promise<Source[]> {
    return db.select().from(sources).where(eq(sources.isActive, true));
  }

  async getSource(id: number): Promise<Source | undefined> {
    const [source] = await db.select().from(sources).where(eq(sources.id, id));
    return source || undefined;
  }

  async createSource(source: InsertSource): Promise<Source> {
    const [created] = await db.insert(sources).values(source).returning();
    return created;
  }

  async getSourcesByIndustry(industry: string): Promise<(Source & { status: string })[]> {
    const mappings = await db
      .select()
      .from(sourceIndustryMappings)
      .where(eq(sourceIndustryMappings.industry, industry));
    
    const results: (Source & { status: string })[] = [];
    for (const mapping of mappings) {
      const source = await this.getSource(mapping.sourceId);
      if (source && source.isActive) {
        results.push({ ...source, status: mapping.status });
      }
    }
    return results;
  }

  async createSourceIndustryMapping(mapping: InsertSourceIndustryMapping): Promise<SourceIndustryMapping> {
    const [created] = await db.insert(sourceIndustryMappings).values(mapping).returning();
    return created;
  }

  // Reports
  async getReportsByUser(userId: number): Promise<Report[]> {
    return db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt));
  }

  async getReport(id: number): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report || undefined;
  }

  async createReport(report: InsertReport): Promise<Report> {
    const [created] = await db.insert(reports).values(report).returning();
    return created;
  }

  async updateReportStatus(id: number, status: string, errorMessage?: string): Promise<void> {
    await db.update(reports).set({ 
      status, 
      errorMessage,
      completedAt: status === 'complete' || status === 'failed' ? new Date() : undefined 
    }).where(eq(reports.id, id));
  }

  // Report Runs
  async getReportRun(id: number): Promise<ReportRun | undefined> {
    const [run] = await db.select().from(reportRuns).where(eq(reportRuns.id, id));
    return run || undefined;
  }

  async getReportRunsByReport(reportId: number): Promise<ReportRun[]> {
    return db.select().from(reportRuns).where(eq(reportRuns.reportId, reportId)).orderBy(desc(reportRuns.id));
  }

  async createReportRun(run: InsertReportRun): Promise<ReportRun> {
    const [created] = await db.insert(reportRuns).values(run).returning();
    return created;
  }

  async updateReportRunStatus(id: number, status: string): Promise<void> {
    await db.update(reportRuns).set({ 
      status,
      completedAt: status === 'complete' || status === 'failed' ? new Date() : undefined 
    }).where(eq(reportRuns.id, id));
  }

  // Source Runs
  async getSourceRun(id: number): Promise<SourceRun | undefined> {
    const [run] = await db.select().from(sourceRuns).where(eq(sourceRuns.id, id));
    return run || undefined;
  }

  async getSourceRunsByReportRun(reportRunId: number): Promise<SourceRun[]> {
    return db.select().from(sourceRuns).where(eq(sourceRuns.reportRunId, reportRunId));
  }

  async createSourceRun(run: InsertSourceRun): Promise<SourceRun> {
    const [created] = await db.insert(sourceRuns).values(run).returning();
    return created;
  }

  async updateSourceRun(id: number, updates: Partial<InsertSourceRun>): Promise<void> {
    await db.update(sourceRuns).set(updates).where(eq(sourceRuns.id, id));
  }

  // Article Summaries
  async getArticleSummariesBySourceRun(sourceRunId: number): Promise<ArticleSummary[]> {
    return db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, sourceRunId));
  }

  async getArticleSummariesByReportRun(reportRunId: number): Promise<ArticleSummary[]> {
    const runs = await this.getSourceRunsByReportRun(reportRunId);
    const runIds = runs.map(r => r.id);
    if (runIds.length === 0) return [];
    
    const results: ArticleSummary[] = [];
    for (const runId of runIds) {
      const summaries = await db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, runId));
      results.push(...summaries);
    }
    return results;
  }

  async createArticleSummary(summary: InsertArticleSummary): Promise<ArticleSummary> {
    const [created] = await db.insert(articleSummaries).values(summary).returning();
    return created;
  }

  async getArticleSummariesByReport(reportId: number, topicFilter?: string): Promise<ArticleSummary[]> {
    // Query directly by report_id instead of traversing through source_runs
    // This handles both cases: summaries with source_run_id set and those without
    const results = await db.select().from(articleSummaries).where(eq(articleSummaries.reportId, reportId));
    
    if (topicFilter) {
      const normalizedFilter = topicFilter.trim().toLowerCase();
      return results.filter(summary => 
        summary.topics && summary.topics.some(topic => topic.trim().toLowerCase() === normalizedFilter)
      );
    }
    
    return results;
  }

  async getTopicFrequenciesByReport(reportId: number): Promise<{ topic: string; count: number }[]> {
    const summaries = await this.getArticleSummariesByReport(reportId);
    const topicCounts: Record<string, number> = {};
    
    for (const summary of summaries) {
      if (summary.topics) {
        for (const topic of summary.topics) {
          const normalizedTopic = topic.trim();
          topicCounts[normalizedTopic] = (topicCounts[normalizedTopic] || 0) + 1;
        }
      }
    }
    
    return Object.entries(topicCounts)
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count);
  }

  async getArticleSummaryCountByReport(reportId: number): Promise<number> {
    const summaries = await this.getArticleSummariesByReport(reportId);
    return summaries.length;
  }

  async storeArticleSummary(data: {
    reportId: number | null;
    runId: number | null;
    sourceRunId: number | null;
    requestId: string | null;
    sourceName: string | null;
    url: string;
    title: string;
    summary: string;
    publishedAt: string | null;
    topics: string[];
    relevanceScore: number | null;
    selectionReason: string | null;
    evidenceUrls: string[];
  }): Promise<{ id: number; isDuplicate: boolean }> {
    if (data.sourceRunId != null) {
      const existing = await db.select()
        .from(articleSummaries)
        .where(and(
          eq(articleSummaries.sourceRunId, data.sourceRunId),
          eq(articleSummaries.url, data.url)
        ))
        .limit(1);
      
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
      evidenceUrls: data.evidenceUrls,
    }).returning();

    return { id: created.id, isDuplicate: false };
  }

  async listArticleSummaries(filters: {
    reportId: number | null;
    runId: number | null;
    sourceRunId: number | null;
    limit: number;
  }): Promise<ArticleSummary[]> {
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

    return db.select()
      .from(articleSummaries)
      .where(and(...conditions))
      .orderBy(desc(articleSummaries.relevanceScore), desc(articleSummaries.createdAt))
      .limit(filters.limit);
  }

  async getArticleSummariesForInsightAgent(reportRunId: number, maxItems: number): Promise<ArticleSummary[]> {
    // Query summaries directly by runId, ordered by relevance_score DESC (nulls last), then published_at DESC
    // Note: runId in article_summaries corresponds to the report run ID
    const results = await db.select()
      .from(articleSummaries)
      .where(eq(articleSummaries.runId, reportRunId))
      .orderBy(
        sql`${articleSummaries.relevanceScore} DESC NULLS LAST`,
        sql`${articleSummaries.publishedAt} DESC NULLS LAST`
      )
      .limit(maxItems);
    
    return results;
  }

  // Report Outputs
  async getReportOutput(reportRunId: number): Promise<ReportOutput | undefined> {
    const [output] = await db.select().from(reportOutputs).where(eq(reportOutputs.reportRunId, reportRunId));
    return output || undefined;
  }

  async getReportOutputByReport(reportId: number): Promise<ReportOutput | undefined> {
    const runs = await this.getReportRunsByReport(reportId);
    if (runs.length === 0) return undefined;
    
    const latestRun = runs[0];
    return this.getReportOutput(latestRun.id);
  }

  async createReportOutput(output: InsertReportOutput): Promise<ReportOutput> {
    const [created] = await db.insert(reportOutputs).values(output).returning();
    return created;
  }

  async upsertReportOutput(reportRunId: number, data: Omit<InsertReportOutput, 'reportRunId'>): Promise<{ id: number; isUpdate: boolean }> {
    const existing = await this.getReportOutput(reportRunId);
    const isUpdate = !!existing;
    
    const [result] = await db.insert(reportOutputs)
      .values({ ...data, reportRunId })
      .onConflictDoUpdate({
        target: reportOutputs.reportRunId,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning();
    
    return { id: result.id, isUpdate };
  }

  // Agent Calls
  async createAgentCall(call: InsertAgentCall): Promise<AgentCall> {
    const [created] = await db.insert(agentCalls).values(call).returning();
    return created;
  }

  async getAgentCallsByReportRun(reportRunId: number): Promise<AgentCall[]> {
    return db.select().from(agentCalls).where(eq(agentCalls.reportRunId, reportRunId));
  }

  async updateAgentCall(id: number, updates: Partial<InsertAgentCall>): Promise<void> {
    await db.update(agentCalls).set(updates).where(eq(agentCalls.id, id));
  }

  // Tool Calls
  async createToolCall(call: InsertToolCall): Promise<ToolCall> {
    const [created] = await db.insert(toolCalls).values(call).returning();
    return created;
  }

  async getToolCallsBySourceRun(sourceRunId: number): Promise<ToolCall[]> {
    return db.select().from(toolCalls).where(eq(toolCalls.sourceRunId, sourceRunId));
  }

  // Feature Interest Tracking
  async trackFeatureInterest(userId: number | null, featureName: string): Promise<FeatureInterestClick> {
    const [created] = await db.insert(featureInterestClicks).values({
      userId,
      featureName,
    }).returning();
    return created;
  }

  // Password Reset Tokens
  async createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [created] = await db.insert(passwordResetTokens).values(token).returning();
    return created;
  }

  async getPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetToken | undefined> {
    const [token] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash));
    return token || undefined;
  }

  async markPasswordResetTokenUsed(id: number): Promise<void> {
    await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, id));
  }

  async invalidateUserPasswordResetTokens(userId: number): Promise<void> {
    await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.userId, userId));
  }

  async deleteUserAccount(userId: number): Promise<void> {
    await db.transaction(async (tx) => {
      // Delete insight jobs FIRST (has FK to source_scrolling_jobs)
      await tx.delete(insightJobs).where(eq(insightJobs.userId, userId));
      // Delete source scrolling jobs (has FK to reports and report_runs)
      await tx.delete(sourceScrollingJobs).where(eq(sourceScrollingJobs.userId, userId));
      
      // Get all reports for this user
      const userReports = await tx.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
      const reportIds = userReports.map(r => r.id);

      if (reportIds.length > 0) {
        // Delete article summaries by reportId first (these may have NULL sourceRunId)
        await tx.delete(articleSummaries).where(inArray(articleSummaries.reportId, reportIds));
        
        // Get all report runs for these reports
        const userReportRuns = await tx.select({ id: reportRuns.id }).from(reportRuns).where(inArray(reportRuns.reportId, reportIds));
        const reportRunIds = userReportRuns.map(rr => rr.id);

        if (reportRunIds.length > 0) {
          // Get all source runs for these report runs
          const userSourceRuns = await tx.select({ id: sourceRuns.id }).from(sourceRuns).where(inArray(sourceRuns.reportRunId, reportRunIds));
          const sourceRunIds = userSourceRuns.map(sr => sr.id);

          if (sourceRunIds.length > 0) {
            // Delete tool calls (depends on source runs)
            await tx.delete(toolCalls).where(inArray(toolCalls.sourceRunId, sourceRunIds));
            // Delete any remaining article summaries by sourceRunId (legacy data)
            await tx.delete(articleSummaries).where(inArray(articleSummaries.sourceRunId, sourceRunIds));
          }

          // Delete agent calls (depends on report runs)
          await tx.delete(agentCalls).where(inArray(agentCalls.reportRunId, reportRunIds));
          // Delete report outputs (depends on report runs)
          await tx.delete(reportOutputs).where(inArray(reportOutputs.reportRunId, reportRunIds));
          // Delete source runs (depends on report runs)
          await tx.delete(sourceRuns).where(inArray(sourceRuns.reportRunId, reportRunIds));
        }

        // Delete report runs (depends on reports)
        await tx.delete(reportRuns).where(inArray(reportRuns.reportId, reportIds));
      }

      // Delete reports (depends on user)
      await tx.delete(reports).where(eq(reports.userId, userId));
      // Delete feature interest clicks (depends on user)
      await tx.delete(featureInterestClicks).where(eq(featureInterestClicks.userId, userId));
      // Delete password reset tokens (depends on user)
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
      // Delete user profile (depends on user)
      await tx.delete(userProfiles).where(eq(userProfiles.userId, userId));
      // Finally delete the user
      await tx.delete(users).where(eq(users.id, userId));
    });
  }

  // Source Scrolling Jobs (Job Queue)
  
  async getDailyJobCount(userId: number, triggerType: JobTriggerType): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const result = await db.select({ count: sql<number>`count(*)::int` })
      .from(sourceScrollingJobs)
      .where(and(
        eq(sourceScrollingJobs.userId, userId),
        eq(sourceScrollingJobs.triggerType, triggerType),
        gte(sourceScrollingJobs.scheduledFor, today),
        lt(sourceScrollingJobs.scheduledFor, tomorrow)
      ));
    
    return result[0]?.count ?? 0;
  }
  
  async enqueueJob(userId: number, triggerType: JobTriggerType, scheduledFor: Date = new Date()): Promise<SourceScrollingJob | null> {
    const priority = TRIGGER_PRIORITY[triggerType];
    const MAX_DAILY_JOBS = 3;
    
    // Check daily limit for preferences_update jobs
    if (triggerType === 'preferences_update') {
      const dailyCount = await this.getDailyJobCount(userId, triggerType);
      if (dailyCount >= MAX_DAILY_JOBS) {
        console.log(`[JOB QUEUE] User ${userId} reached daily limit of ${MAX_DAILY_JOBS} ${triggerType} jobs`);
        return null;
      }
    }
    
    try {
      const [job] = await db.insert(sourceScrollingJobs)
        .values({
          userId,
          triggerType,
          priority,
          scheduledFor,
          status: 'queued',
        })
        .returning();
      
      return job || null;
    } catch (error) {
      // Handle unique constraint violation (idempotency) - still needed for edge cases
      const errorMsg = (error as Error).message || '';
      if (errorMsg.includes('duplicate') || errorMsg.includes('unique')) {
        return null;
      }
      throw error;
    }
  }

  async claimJobs(workerId: string, limit: number = 2): Promise<SourceScrollingJob[]> {
    const now = new Date();
    
    // Use raw SQL for FOR UPDATE SKIP LOCKED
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
    
    // Map snake_case columns from raw SQL to camelCase for TypeScript
    return (result.rows || []).map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      triggerType: row.trigger_type,
      priority: row.priority,
      status: row.status,
      scheduledFor: row.scheduled_for ? new Date(row.scheduled_for) : null,
      lockedAt: row.locked_at ? new Date(row.locked_at) : null,
      lockedBy: row.locked_by,
      startedAt: row.started_at ? new Date(row.started_at) : null,
      finishedAt: row.finished_at ? new Date(row.finished_at) : null,
      heartbeatAt: row.heartbeat_at ? new Date(row.heartbeat_at) : null,
      attempts: row.attempts,
      maxAttempts: row.max_attempts,
      nextRetryAt: row.next_retry_at ? new Date(row.next_retry_at) : null,
      lastError: row.last_error,
      sourceResults: row.source_results || [],
      reportId: row.report_id,
      runId: row.run_id,
      durationMs: row.duration_ms,
      createdAt: row.created_at ? new Date(row.created_at) : null,
      updatedAt: row.updated_at ? new Date(row.updated_at) : null,
    })) as SourceScrollingJob[];
  }

  async updateJobHeartbeat(jobId: number): Promise<void> {
    await db.update(sourceScrollingJobs)
      .set({ 
        heartbeatAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(sourceScrollingJobs.id, jobId));
  }

  async completeJob(jobId: number, data: {
    status: 'completed' | 'completed_with_errors';
    sourceResults: SourceResult[];
    reportId: number;
    runId: number;
  }): Promise<void> {
    const job = await this.getJob(jobId);
    const now = new Date();
    const durationMs = job?.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    
    await db.update(sourceScrollingJobs)
      .set({
        status: data.status,
        sourceResults: data.sourceResults,
        reportId: data.reportId,
        runId: data.runId,
        finishedAt: now,
        durationMs,
        lockedAt: null,
        lockedBy: null,
        updatedAt: now,
      })
      .where(eq(sourceScrollingJobs.id, jobId));
  }

  async failJob(jobId: number, error: string, sourceResults?: SourceResult[]): Promise<void> {
    const job = await this.getJob(jobId);
    if (!job) return;
    
    const now = new Date();
    const durationMs = job.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    const attempts = job.attempts;
    const maxAttempts = job.maxAttempts;
    
    if (attempts < maxAttempts) {
      // Retry with exponential backoff: 1min, 4min, 16min...
      const backoffMinutes = Math.pow(4, attempts - 1);
      const nextRetryAt = new Date(now.getTime() + backoffMinutes * 60 * 1000);
      
      await db.update(sourceScrollingJobs)
        .set({
          status: 'queued',
          lastError: error,
          sourceResults: sourceResults || job.sourceResults,
          nextRetryAt,
          lockedAt: null,
          lockedBy: null,
          finishedAt: now,
          durationMs,
          updatedAt: now,
        })
        .where(eq(sourceScrollingJobs.id, jobId));
    } else {
      // Max attempts reached, mark as failed
      await db.update(sourceScrollingJobs)
        .set({
          status: 'failed',
          lastError: error,
          sourceResults: sourceResults || job.sourceResults,
          finishedAt: now,
          durationMs,
          lockedAt: null,
          lockedBy: null,
          updatedAt: now,
        })
        .where(eq(sourceScrollingJobs.id, jobId));
    }
  }

  async cleanupStuckJobs(staleMinutes: number = 5): Promise<number> {
    const staleThreshold = new Date(Date.now() - staleMinutes * 60 * 1000);
    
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

  async getActiveUsersForWeeklyJobs(): Promise<number[]> {
    // Get users who have completed profiles (have industry set)
    const usersWithProfiles = await db.select({ userId: userProfiles.userId })
      .from(userProfiles)
      .where(sql`${userProfiles.industry} IS NOT NULL`);
    
    return usersWithProfiles.map(u => u.userId);
  }

  async getJob(jobId: number): Promise<SourceScrollingJob | undefined> {
    const [job] = await db.select()
      .from(sourceScrollingJobs)
      .where(eq(sourceScrollingJobs.id, jobId));
    return job || undefined;
  }

  // Insight Jobs
  async enqueueInsightJob(data: {
    userId: number;
    sourceScrollingJobId: number;
    reportId: number;
    reportRunId: number;
  }): Promise<InsightJob> {
    const [job] = await db.insert(insightJobs)
      .values({
        userId: data.userId,
        sourceScrollingJobId: data.sourceScrollingJobId,
        reportId: data.reportId,
        reportRunId: data.reportRunId,
        status: 'queued',
      })
      .returning();
    return job;
  }

  async claimInsightJobs(workerId: string, limit: number = 1): Promise<InsightJob[]> {
    const now = new Date();
    
    const result = await db.execute(sql`
      UPDATE insight_jobs
      SET 
        status = 'running',
        locked_at = ${now},
        locked_by = ${workerId},
        started_at = ${now},
        heartbeat_at = ${now},
        attempts = attempts + 1,
        updated_at = ${now}
      WHERE id IN (
        SELECT id FROM insight_jobs
        WHERE status = 'queued'
          AND (next_retry_at IS NULL OR next_retry_at <= ${now})
          AND locked_at IS NULL
        ORDER BY created_at ASC
        FOR UPDATE SKIP LOCKED
        LIMIT ${limit}
      )
      RETURNING *
    `);
    
    return (result.rows || []).map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      sourceScrollingJobId: row.source_scrolling_job_id,
      reportId: row.report_id,
      reportRunId: row.report_run_id,
      status: row.status,
      lockedAt: row.locked_at ? new Date(row.locked_at) : null,
      lockedBy: row.locked_by,
      heartbeatAt: row.heartbeat_at ? new Date(row.heartbeat_at) : null,
      attempts: row.attempts,
      maxAttempts: row.max_attempts,
      nextRetryAt: row.next_retry_at ? new Date(row.next_retry_at) : null,
      lastError: row.last_error,
      agentRunId: row.agent_run_id,
      startedAt: row.started_at ? new Date(row.started_at) : null,
      finishedAt: row.finished_at ? new Date(row.finished_at) : null,
      durationMs: row.duration_ms,
      createdAt: row.created_at ? new Date(row.created_at) : null,
      updatedAt: row.updated_at ? new Date(row.updated_at) : null,
    })) as InsightJob[];
  }

  async updateInsightJobHeartbeat(jobId: number): Promise<void> {
    await db.update(insightJobs)
      .set({ 
        heartbeatAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(insightJobs.id, jobId));
  }

  async completeInsightJob(jobId: number, agentRunId?: string): Promise<void> {
    const job = await this.getInsightJob(jobId);
    const now = new Date();
    const durationMs = job?.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    
    await db.update(insightJobs)
      .set({
        status: 'completed',
        agentRunId,
        finishedAt: now,
        durationMs,
        lockedAt: null,
        lockedBy: null,
        updatedAt: now,
      })
      .where(eq(insightJobs.id, jobId));
  }

  async failInsightJob(jobId: number, error: string): Promise<void> {
    const job = await this.getInsightJob(jobId);
    if (!job) return;
    
    const now = new Date();
    const durationMs = job.startedAt ? now.getTime() - job.startedAt.getTime() : null;
    const attempts = job.attempts;
    const maxAttempts = job.maxAttempts;
    
    if (attempts < maxAttempts) {
      const backoffMinutes = Math.pow(4, attempts - 1);
      const nextRetryAt = new Date(now.getTime() + backoffMinutes * 60 * 1000);
      
      await db.update(insightJobs)
        .set({
          status: 'queued',
          lastError: error,
          nextRetryAt,
          lockedAt: null,
          lockedBy: null,
          finishedAt: now,
          durationMs,
          updatedAt: now,
        })
        .where(eq(insightJobs.id, jobId));
    } else {
      await db.update(insightJobs)
        .set({
          status: 'failed',
          lastError: error,
          finishedAt: now,
          durationMs,
          lockedAt: null,
          lockedBy: null,
          updatedAt: now,
        })
        .where(eq(insightJobs.id, jobId));
    }
  }

  async getInsightJob(jobId: number): Promise<InsightJob | undefined> {
    const [job] = await db.select()
      .from(insightJobs)
      .where(eq(insightJobs.id, jobId));
    return job || undefined;
  }

  async getInsightJobByReportRunId(reportRunId: number): Promise<InsightJob | undefined> {
    const [job] = await db.select()
      .from(insightJobs)
      .where(eq(insightJobs.reportRunId, reportRunId))
      .orderBy(desc(insightJobs.createdAt))
      .limit(1);
    return job || undefined;
  }

  async getLatestInsightJobForReport(reportId: number): Promise<InsightJob | undefined> {
    const [job] = await db.select()
      .from(insightJobs)
      .where(eq(insightJobs.reportId, reportId))
      .orderBy(desc(insightJobs.createdAt))
      .limit(1);
    return job || undefined;
  }

  async cleanupStuckInsightJobs(staleMinutes: number = 5): Promise<number> {
    const staleThreshold = new Date(Date.now() - staleMinutes * 60 * 1000);
    
    const result = await db.execute(sql`
      UPDATE insight_jobs
      SET 
        status = 'queued',
        locked_at = NULL,
        locked_by = NULL,
        next_retry_at = NOW() + INTERVAL '1 minute',
        last_error = 'Job timed out (worker likely crashed or server redeployed)',
        updated_at = NOW()
      WHERE status = 'running'
        AND locked_at < ${staleThreshold}
      RETURNING id
    `);
    
    return (result.rows || []).length;
  }
}

export const storage = new DatabaseStorage();
