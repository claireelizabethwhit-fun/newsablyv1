import { 
  users, userProfiles, sources, sourceIndustryMappings, reports, reportRuns, sourceRuns, 
  articleSummaries, reportOutputs, agentCalls, toolCalls, featureInterestClicks, passwordResetTokens,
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
  type PasswordResetToken, type InsertPasswordResetToken
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, inArray } from "drizzle-orm";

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
  
  // Report Outputs
  getReportOutput(reportRunId: number): Promise<ReportOutput | undefined>;
  getReportOutputByReport(reportId: number): Promise<ReportOutput | undefined>;
  createReportOutput(output: InsertReportOutput): Promise<ReportOutput>;
  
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
    const runs = await this.getReportRunsByReport(reportId);
    if (runs.length === 0) return [];
    
    const results: ArticleSummary[] = [];
    for (const run of runs) {
      const summaries = await this.getArticleSummariesByReportRun(run.id);
      results.push(...summaries);
    }
    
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
      // Get all reports for this user
      const userReports = await tx.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
      const reportIds = userReports.map(r => r.id);

      if (reportIds.length > 0) {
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
            // Delete article summaries (depends on source runs)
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
}

export const storage = new DatabaseStorage();
