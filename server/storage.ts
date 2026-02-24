import { 
  users, userProfiles, sources, sourceIndustryMappings, sourceRegionMappings, reports, sourceRuns, 
  articleSummaries, reportOutputs, featureInterestClicks, passwordResetTokens, jobs, industries,
  type User, type InsertUser, 
  type UserProfile, type InsertUserProfile,
  type Source, type InsertSource,
  type SourceIndustryMapping, type InsertSourceIndustryMapping,
  type SourceRegionMapping,
  type Report, type InsertReport,
  type SourceRun, type InsertSourceRun,
  type ArticleSummary, type InsertArticleSummary,
  type ReportOutput, type InsertReportOutput,
  type FeatureInterestClick,
  type PasswordResetToken, type InsertPasswordResetToken,
  type Job, type InsertJob,
  type Industry
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, inArray, lt, gte, isNull, or, sql, asc } from "drizzle-orm";

export type JobTriggerType = 'onboarding' | 'preferences_update' | 'weekly' | 'daily';
export type AgentType = 'source_scrolling' | 'insight' | 'daily_insight' | 'weekly_insight';

const TRIGGER_PRIORITY: Record<JobTriggerType, number> = {
  onboarding: 1,
  preferences_update: 2,
  daily: 3,
  weekly: 3,
};

export type SourceResult = {
  sourceId: number;
  sourceName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  agentRunId?: string;
  error?: string;
  articlesSummarized?: number;
};

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserLastLogin(id: number): Promise<void>;
  updateUserEmail(id: number, email: string): Promise<void>;
  updateUserPassword(id: number, passwordHash: string): Promise<void>;
  deleteUserAccount(userId: number): Promise<void>;
  
  getUserProfile(userId: number): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: number, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;
  
  getSources(): Promise<Source[]>;
  getActiveSources(): Promise<Source[]>;
  getSource(id: number): Promise<Source | undefined>;
  createSource(source: InsertSource): Promise<Source>;
  getSourcesByIndustry(industry: string): Promise<(Source & { status: string })[]>;
  createSourceIndustryMapping(mapping: InsertSourceIndustryMapping): Promise<SourceIndustryMapping>;
  getSourcesByRegion(region: string): Promise<Source[]>;
  getIndustryProfile(industryName: string): Promise<Industry | undefined>;
  
  getReportsByUser(userId: number, reportType?: string): Promise<Report[]>;
  getReport(id: number): Promise<Report | undefined>;
  createReport(report: InsertReport): Promise<Report>;
  updateReportStatus(id: number, status: string, errorMessage?: string): Promise<void>;
  
  getSourceRun(id: number): Promise<SourceRun | undefined>;
  getSourceRunsByReport(reportId: number): Promise<SourceRun[]>;
  createSourceRun(run: InsertSourceRun): Promise<SourceRun>;
  updateSourceRun(id: number, updates: Partial<InsertSourceRun>): Promise<void>;
  
  getArticleSummariesBySourceRun(sourceRunId: number): Promise<ArticleSummary[]>;
  getArticleSummariesByReport(reportId: number, topicFilter?: string, limit?: number): Promise<ArticleSummary[]>;
  getTopicFrequenciesByReport(reportId: number): Promise<{ topic: string; count: number }[]>;
  getArticleSummaryCountByReport(reportId: number): Promise<number>;
  createArticleSummary(summary: InsertArticleSummary): Promise<ArticleSummary>;
  storeArticleSummary(data: {
    reportId: number | null;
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
    sourceRunId: number | null;
    limit: number;
  }): Promise<ArticleSummary[]>;
  getArticleSummariesForInsightAgent(reportId: number, maxItems: number): Promise<ArticleSummary[]>;
  getArticleSummariesForUserTimeWindow(userId: number, startDate: Date, endDate: Date, maxItems: number): Promise<ArticleSummary[]>;
  
  getReportOutput(reportId: number): Promise<ReportOutput | undefined>;
  createReportOutput(output: InsertReportOutput): Promise<ReportOutput>;
  upsertReportOutput(reportId: number, data: Omit<InsertReportOutput, 'reportId'>): Promise<{ id: number; isUpdate: boolean }>;
  
  trackFeatureInterest(userId: number | null, featureName: string): Promise<FeatureInterestClick>;
  
  createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenUsed(id: number): Promise<void>;
  invalidateUserPasswordResetTokens(userId: number): Promise<void>;
  
  enqueueJob(userId: number, agentType: AgentType, triggerType: JobTriggerType, scheduledFor?: Date, reportId?: number, parentJobId?: number): Promise<Job | null>;
  getDailyJobCount(userId: number, triggerType: JobTriggerType): Promise<number>;
  claimJobs(workerId: string, agentType: AgentType, limit?: number): Promise<Job[]>;
  updateJobHeartbeat(jobId: number): Promise<void>;
  completeJob(jobId: number, data: {
    status: 'completed' | 'completed_with_errors';
    sourceResults?: SourceResult[];
    reportId?: number;
  }): Promise<void>;
  failJob(jobId: number, error: string, sourceResults?: SourceResult[]): Promise<void>;
  cleanupStuckJobs(staleMinutes?: number): Promise<number>;
  getActiveUsersForWeeklyJobs(): Promise<number[]>;
  getAllUsersWithProfiles(): Promise<number[]>;
  getJob(jobId: number): Promise<Job | undefined>;
  cleanupOldReports(dailyMaxAgeDays?: number, weeklyMaxAgeDays?: number): Promise<{ dailyDeleted: number; weeklyDeleted: number }>;
}

export class DatabaseStorage implements IStorage {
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

  async getSourcesByRegion(region: string): Promise<Source[]> {
    const mappings = await db
      .select()
      .from(sourceRegionMappings)
      .where(eq(sourceRegionMappings.region, region));
    
    const results: Source[] = [];
    for (const mapping of mappings) {
      const source = await this.getSource(mapping.sourceId);
      if (source && source.isActive) {
        results.push(source);
      }
    }
    return results;
  }

  async getIndustryProfile(industryName: string): Promise<Industry | undefined> {
    const [industry] = await db
      .select()
      .from(industries)
      .where(and(eq(industries.industry, industryName), eq(industries.isActive, true)));
    return industry || undefined;
  }

  async getReportsByUser(userId: number, reportType?: string): Promise<Report[]> {
    const conditions = [eq(reports.userId, userId)];
    if (reportType) {
      conditions.push(eq(reports.reportType, reportType));
    }
    return db.select().from(reports).where(and(...conditions)).orderBy(desc(reports.createdAt));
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

  async getSourceRun(id: number): Promise<SourceRun | undefined> {
    const [run] = await db.select().from(sourceRuns).where(eq(sourceRuns.id, id));
    return run || undefined;
  }

  async getSourceRunsByReport(reportId: number): Promise<SourceRun[]> {
    return db.select().from(sourceRuns).where(eq(sourceRuns.reportId, reportId));
  }

  async createSourceRun(run: InsertSourceRun): Promise<SourceRun> {
    const [created] = await db.insert(sourceRuns).values(run).returning();
    return created;
  }

  async updateSourceRun(id: number, updates: Partial<InsertSourceRun>): Promise<void> {
    await db.update(sourceRuns).set(updates).where(eq(sourceRuns.id, id));
  }

  async getArticleSummariesBySourceRun(sourceRunId: number): Promise<ArticleSummary[]> {
    return db.select().from(articleSummaries).where(eq(articleSummaries.sourceRunId, sourceRunId));
  }

  async createArticleSummary(summary: InsertArticleSummary): Promise<ArticleSummary> {
    const [created] = await db.insert(articleSummaries).values(summary).returning();
    return created;
  }

  async getArticleSummariesByReport(reportId: number, topicFilter?: string, limit?: number): Promise<ArticleSummary[]> {
    let query = db.select().from(articleSummaries)
      .where(eq(articleSummaries.reportId, reportId))
      .orderBy(
        sql`${articleSummaries.relevanceScore} DESC NULLS LAST`,
        sql`${articleSummaries.publishedAt} DESC NULLS LAST`
      );
    
    const results = limit ? await (query as any).limit(limit) : await query;
    
    if (topicFilter) {
      const normalizedFilter = topicFilter.trim().toLowerCase();
      return results.filter((summary: ArticleSummary) => 
        summary.topics && summary.topics.some((topic: string) => topic.trim().toLowerCase() === normalizedFilter)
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
    sourceRunId: number | null;
    limit: number;
  }): Promise<ArticleSummary[]> {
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

    return db.select()
      .from(articleSummaries)
      .where(and(...conditions))
      .orderBy(desc(articleSummaries.relevanceScore), desc(articleSummaries.createdAt))
      .limit(filters.limit);
  }

  async getArticleSummariesForInsightAgent(reportId: number, maxItems: number): Promise<ArticleSummary[]> {
    const results = await db.select()
      .from(articleSummaries)
      .where(eq(articleSummaries.reportId, reportId))
      .orderBy(
        sql`${articleSummaries.relevanceScore} DESC NULLS LAST`,
        sql`${articleSummaries.publishedAt} DESC NULLS LAST`
      )
      .limit(maxItems);
    
    return results;
  }

  async getArticleSummariesForUserTimeWindow(userId: number, startDate: Date, endDate: Date, maxItems: number): Promise<ArticleSummary[]> {
    const userReports = await db.select({ id: reports.id })
      .from(reports)
      .where(
        and(
          eq(reports.userId, userId),
          gte(reports.createdAt, startDate),
          lt(reports.createdAt, endDate)
        )
      );
    
    if (userReports.length === 0) return [];
    
    const reportIds = userReports.map(r => r.id);
    const results = await db.select()
      .from(articleSummaries)
      .where(inArray(articleSummaries.reportId, reportIds))
      .orderBy(
        sql`${articleSummaries.relevanceScore} DESC NULLS LAST`,
        sql`${articleSummaries.publishedAt} DESC NULLS LAST`
      )
      .limit(maxItems);
    
    return results;
  }

  async getReportOutput(reportId: number): Promise<ReportOutput | undefined> {
    const [output] = await db.select().from(reportOutputs).where(eq(reportOutputs.reportId, reportId));
    return output || undefined;
  }

  async createReportOutput(output: InsertReportOutput): Promise<ReportOutput> {
    const [created] = await db.insert(reportOutputs).values(output).returning();
    return created;
  }

  async upsertReportOutput(reportId: number, data: Omit<InsertReportOutput, 'reportId'>): Promise<{ id: number; isUpdate: boolean }> {
    const existing = await this.getReportOutput(reportId);
    const isUpdate = !!existing;
    
    const [result] = await db.insert(reportOutputs)
      .values({ ...data, reportId })
      .onConflictDoUpdate({
        target: reportOutputs.reportId,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning();
    
    return { id: result.id, isUpdate };
  }

  async trackFeatureInterest(userId: number | null, featureName: string): Promise<FeatureInterestClick> {
    const [created] = await db.insert(featureInterestClicks).values({
      userId,
      featureName,
    }).returning();
    return created;
  }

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
      await tx.delete(jobs).where(eq(jobs.userId, userId));
      
      const userReports = await tx.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
      const reportIds = userReports.map(r => r.id);

      if (reportIds.length > 0) {
        await tx.delete(articleSummaries).where(inArray(articleSummaries.reportId, reportIds));
        
        const userSourceRuns = await tx.select({ id: sourceRuns.id }).from(sourceRuns).where(inArray(sourceRuns.reportId, reportIds));
        const sourceRunIds = userSourceRuns.map(sr => sr.id);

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

  async enqueueJob(
    userId: number, 
    agentType: AgentType, 
    triggerType: JobTriggerType, 
    scheduledFor?: Date, 
    reportId?: number,
    parentJobId?: number
  ): Promise<Job | null> {
    const now = new Date();
    const scheduleDate = scheduledFor || now;
    
    if (agentType === 'source_scrolling') {
      const startOfDay = new Date(scheduleDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(scheduleDate);
      endOfDay.setHours(23, 59, 59, 999);
      
      // For preferences_update, allow up to 3 per day
      // For onboarding and weekly, only allow 1 per day
      const existingJobs = await db.select()
        .from(jobs)
        .where(and(
          eq(jobs.userId, userId),
          eq(jobs.agentType, agentType),
          eq(jobs.triggerType, triggerType),
          gte(jobs.scheduledFor, startOfDay),
          lt(jobs.scheduledFor, endOfDay)
        ));
      
      if (triggerType === 'preferences_update') {
        // Allow up to 3 preferences_update jobs per day
        const MAX_DAILY_PREFERENCES_UPDATES = 3;
        if (existingJobs.length >= MAX_DAILY_PREFERENCES_UPDATES) {
          return null;
        }
      } else {
        // For onboarding and weekly, only 1 per day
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
      status: 'queued',
      reportId: reportId || null,
      parentJobId: parentJobId || null,
    }).returning();

    return created;
  }

  async getDailyJobCount(userId: number, triggerType: JobTriggerType): Promise<number> {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    
    const result = await db.select()
      .from(jobs)
      .where(and(
        eq(jobs.userId, userId),
        eq(jobs.agentType, 'source_scrolling'),
        eq(jobs.triggerType, triggerType),
        gte(jobs.scheduledFor, startOfDay),
        lt(jobs.scheduledFor, endOfDay)
      ));
    
    return result.length;
  }

  async claimJobs(workerId: string, agentType: AgentType, limit: number = 2): Promise<Job[]> {
    const now = new Date();
    
    const availableJobs = await db.select()
      .from(jobs)
      .where(and(
        eq(jobs.agentType, agentType),
        eq(jobs.status, 'queued'),
        lt(jobs.scheduledFor, now),
        isNull(jobs.lockedAt),
        or(
          isNull(jobs.nextRetryAt),
          lt(jobs.nextRetryAt, now)
        )
      ))
      .orderBy(asc(jobs.priority), asc(jobs.scheduledFor))
      .limit(limit);

    if (availableJobs.length === 0) {
      return [];
    }

    const claimedJobs: Job[] = [];
    
    for (const job of availableJobs) {
      const [claimed] = await db.update(jobs)
        .set({
          lockedAt: now,
          lockedBy: workerId,
          heartbeatAt: now,
          status: 'running',
          startedAt: job.startedAt || now,
          attempts: job.attempts + 1,
          updatedAt: now,
        })
        .where(and(
          eq(jobs.id, job.id),
          isNull(jobs.lockedAt)
        ))
        .returning();
      
      if (claimed) {
        claimedJobs.push(claimed);
      }
    }

    return claimedJobs;
  }

  async getLatestJobForReport(reportId: number, agentType?: AgentType): Promise<Job | undefined> {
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

  async updateJobHeartbeat(jobId: number): Promise<void> {
    await db.update(jobs)
      .set({ heartbeatAt: new Date(), updatedAt: new Date() })
      .where(eq(jobs.id, jobId));
  }

  async completeJob(jobId: number, data: {
    status: 'completed' | 'completed_with_errors';
    sourceResults?: SourceResult[];
    reportId?: number;
  }): Promise<void> {
    const now = new Date();
    const job = await this.getJob(jobId);
    const durationMs = job?.startedAt ? now.getTime() - job.startedAt.getTime() : null;

    await db.update(jobs)
      .set({
        status: data.status,
        finishedAt: now,
        durationMs,
        lockedAt: null,
        lockedBy: null,
        sourceResults: data.sourceResults || [],
        reportId: data.reportId || job?.reportId,
        updatedAt: now,
      })
      .where(eq(jobs.id, jobId));
  }

  async failJob(jobId: number, error: string, sourceResults?: SourceResult[]): Promise<void> {
    const now = new Date();
    const job = await this.getJob(jobId);
    
    if (!job) return;

    const shouldRetry = job.attempts < job.maxAttempts;
    const retryDelay = Math.pow(2, job.attempts) * 60 * 1000;
    const nextRetryAt = shouldRetry ? new Date(now.getTime() + retryDelay) : null;
    const durationMs = job.startedAt ? now.getTime() - job.startedAt.getTime() : null;

    await db.update(jobs)
      .set({
        status: shouldRetry ? 'queued' : 'failed',
        finishedAt: shouldRetry ? null : now,
        durationMs,
        lockedAt: null,
        lockedBy: null,
        lastError: error,
        nextRetryAt,
        sourceResults: sourceResults || job.sourceResults,
        updatedAt: now,
      })
      .where(eq(jobs.id, jobId));
  }

  async cleanupStuckJobs(staleMinutes: number = 5): Promise<number> {
    const threshold = new Date(Date.now() - staleMinutes * 60 * 1000);
    
    const stuckJobs = await db.select()
      .from(jobs)
      .where(and(
        eq(jobs.status, 'running'),
        lt(jobs.heartbeatAt, threshold)
      ));

    if (stuckJobs.length === 0) {
      return 0;
    }

    const stuckJobIds = stuckJobs.map(j => j.id);
    
    await db.update(jobs)
      .set({
        status: 'queued',
        lockedAt: null,
        lockedBy: null,
        lastError: 'Job timed out (no heartbeat)',
        updatedAt: new Date(),
      })
      .where(inArray(jobs.id, stuckJobIds));

    return stuckJobs.length;
  }

  async getActiveUsersForWeeklyJobs(): Promise<number[]> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const activeUsers = await db
      .select({ userId: userProfiles.userId })
      .from(userProfiles)
      .where(gte(userProfiles.updatedAt, oneWeekAgo));
    
    return activeUsers.map(u => u.userId);
  }

  async getAllUsersWithProfiles(): Promise<number[]> {
    const usersWithProfiles = await db
      .select({ userId: userProfiles.userId })
      .from(userProfiles);
    
    return usersWithProfiles.map(u => u.userId);
  }

  async getJob(jobId: number): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId));
    return job || undefined;
  }

  async cleanupOldReports(dailyMaxAgeDays: number = 10, weeklyMaxAgeDays: number = 90): Promise<{ dailyDeleted: number; weeklyDeleted: number }> {
    const dailyCutoff = new Date();
    dailyCutoff.setDate(dailyCutoff.getDate() - dailyMaxAgeDays);
    
    const weeklyCutoff = new Date();
    weeklyCutoff.setDate(weeklyCutoff.getDate() - weeklyMaxAgeDays);

    const oldDailyReports = await db.select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.reportType, 'daily'), lt(reports.createdAt, dailyCutoff)));
    
    const oldWeeklyReports = await db.select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.reportType, 'weekly'), lt(reports.createdAt, weeklyCutoff)));

    const allOldIds = [...oldDailyReports, ...oldWeeklyReports].map(r => r.id);
    
    if (allOldIds.length > 0) {
      await db.delete(reportOutputs).where(inArray(reportOutputs.reportId, allOldIds));
      await db.delete(articleSummaries).where(inArray(articleSummaries.reportId, allOldIds));
      await db.delete(sourceRuns).where(inArray(sourceRuns.reportId, allOldIds));
      await db.delete(jobs).where(inArray(jobs.reportId, allOldIds));
      await db.delete(reports).where(inArray(reports.id, allOldIds));
    }

    return { dailyDeleted: oldDailyReports.length, weeklyDeleted: oldWeeklyReports.length };
  }
}

export const storage = new DatabaseStorage();
