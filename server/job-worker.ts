import { storage, type JobTriggerType, type SourceResult } from "./storage";
import type { SourceScrollingJob, UserProfile, Source } from "@shared/schema";
import crypto from "crypto";
import { DEFAULTS } from "./tool-utils";

function generateUUID(): string {
  return crypto.randomUUID();
}

const DEFAULT_WORKFLOW_ID = "wf_6968f81ddfe08190944fe4fe4dee1a1d02954009604f5688";
const DEFAULT_OPENAI_API_URL = "https://api.openai.com/v1/responses";

function getWorkflowId(): string {
  return process.env.SOURCE_SCROLLING_WORKFLOW_ID || DEFAULT_WORKFLOW_ID;
}

function getOpenAIApiUrl(): string {
  return process.env.OPENAI_API_URL || DEFAULT_OPENAI_API_URL;
}

const WORKER_CONFIG = {
  POLL_INTERVAL_MS: 10_000,
  JOBS_PER_TICK: 2,
  MAX_CONCURRENT_OPENAI_CALLS: 10,
  STUCK_JOB_THRESHOLD_MINUTES: 5,
  HEARTBEAT_INTERVAL_MS: 30_000,
  MIN_SOURCES_FOR_SUCCESS: 3,
};

class Semaphore {
  private permits: number;
  private waitQueue: (() => void)[] = [];

  constructor(permits: number) {
    this.permits = permits;
  }

  async acquire(): Promise<void> {
    if (this.permits > 0) {
      this.permits--;
      return;
    }
    return new Promise<void>((resolve) => {
      this.waitQueue.push(resolve);
    });
  }

  release(): void {
    if (this.waitQueue.length > 0) {
      const next = this.waitQueue.shift();
      next?.();
    } else {
      this.permits++;
    }
  }
}

const openAISemaphore = new Semaphore(WORKER_CONFIG.MAX_CONCURRENT_OPENAI_CALLS);

interface AgentPayload {
  schema_version: string;
  request_context: {
    request_id: string;
    report_id: number;
    run_id: number;
    source_run_id: number;
  };
  source: {
    name: string;
    homepage_url: string;
    allowed_domains: string[];
    seed_rss_urls: string[];
    seed_sitemap_urls: string[];
  };
  time_window: {
    start_date: string;
    end_date: string;
  };
  profile: {
    subtopics: string[];
    industry_definition: string;
    exclusions: string[];
  };
  constraints: {
    max_discovered_urls: number;
    max_articles_to_fetch: number;
    max_articles_to_summarize: number;
    max_article_chars: number;
  };
}

function formatDateUTC(date: Date): string {
  return date.toISOString().split("T")[0];
}

function getTimeWindow(): { start_date: string; end_date: string } {
  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 7);
  
  return {
    start_date: formatDateUTC(startDate),
    end_date: formatDateUTC(endDate),
  };
}

function buildAgentPayload(
  requestId: string,
  reportId: number,
  runId: number,
  sourceRunId: number,
  source: Source,
  profile: UserProfile
): AgentPayload {
  return {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      report_id: reportId,
      run_id: runId,
      source_run_id: sourceRunId,
    },
    source: {
      name: source.name,
      homepage_url: source.homepageUrl,
      allowed_domains: source.allowedDomains || [],
      seed_rss_urls: source.seedRssUrls || [],
      seed_sitemap_urls: source.seedSitemapUrls || [],
    },
    time_window: getTimeWindow(),
    profile: {
      subtopics: profile.subtopics || [],
      industry_definition: profile.industryDefinition || profile.industry || "",
      exclusions: profile.exclusions || [],
    },
    constraints: {
      max_discovered_urls: DEFAULTS.MAX_DISCOVERED_URLS,
      max_articles_to_fetch: DEFAULTS.MAX_ARTICLES_TO_FETCH,
      max_articles_to_summarize: DEFAULTS.MAX_ARTICLES_TO_SUMMARIZE,
      max_article_chars: DEFAULTS.MAX_CHARS,
    },
  };
}

async function callOpenAIWorkflow(payload: AgentPayload): Promise<{ success: boolean; agentRunId?: string; error?: string }> {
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
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        workflow_id: getWorkflowId(),
        input: payload,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `OpenAI API error: ${response.status} - ${errorText}` };
    }

    const result = await response.json();
    return { 
      success: true, 
      agentRunId: result.id || result.run_id || "unknown",
    };
  } catch (error) {
    return { success: false, error: `Network error: ${(error as Error).message}` };
  } finally {
    openAISemaphore.release();
  }
}

async function processJob(job: SourceScrollingJob, workerId: string): Promise<void> {
  console.log(`[WORKER ${workerId}] Processing job ${job.id} for user ${job.userId} (${job.triggerType})`);
  
  const profile = await storage.getUserProfile(job.userId);
  if (!profile || !profile.industry) {
    await storage.failJob(job.id, "User profile not found or missing industry");
    return;
  }

  const sources = await storage.getSourcesByIndustry(profile.industry);
  if (sources.length === 0) {
    await storage.failJob(job.id, `No sources found for industry: ${profile.industry}`);
    return;
  }

  const timeWindow = getTimeWindow();
  const report = await storage.createReport({
    userId: job.userId,
    industry: profile.industry,
    roleLevel: profile.roleLevel || undefined,
    geography: profile.geography || undefined,
    subtopics: profile.subtopics || [],
    exclusions: profile.exclusions || [],
    preferences: profile.preferences || {},
    timeWindowStart: new Date(timeWindow.start_date),
    timeWindowEnd: new Date(timeWindow.end_date),
    status: "running",
  });

  const reportRun = await storage.createReportRun({
    reportId: report.id,
    appVersion: "1.0.0",
    promptVersionSourceScrolling: "v1",
    status: "running",
  });

  const sourceResults: SourceResult[] = sources.slice(0, 5).map((s) => ({
    sourceId: s.id,
    sourceName: s.name,
    status: "pending" as const,
  }));

  const heartbeatInterval = setInterval(async () => {
    try {
      await storage.updateJobHeartbeat(job.id);
    } catch (e) {
      console.error(`[WORKER ${workerId}] Heartbeat failed for job ${job.id}:`, e);
    }
  }, WORKER_CONFIG.HEARTBEAT_INTERVAL_MS);

  try {
    const sourceRunPromises = sources.slice(0, 5).map(async (source, index) => {
      const sourceRun = await storage.createSourceRun({
        reportRunId: reportRun.id,
        sourceId: source.id,
        status: "running",
        startedAt: new Date(),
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
          finishedAt: new Date(),
        });
      } else {
        sourceResults[index].status = "failed";
        sourceResults[index].error = result.error;
        
        await storage.updateSourceRun(sourceRun.id, {
          status: "failed",
          errorMessage: result.error,
          finishedAt: new Date(),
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
        status: status as "completed" | "completed_with_errors",
        sourceResults,
        reportId: report.id,
        runId: reportRun.id,
      });
      
      await storage.updateReportRunStatus(reportRun.id, status === "completed" ? "complete" : "complete");
      await storage.updateReportStatus(report.id, status === "completed" ? "complete" : "complete");
    } else {
      const errors = sourceResults
        .filter((r) => r.error)
        .map((r) => `${r.sourceName}: ${r.error}`)
        .join("; ");
      await storage.failJob(job.id, `Only ${completedCount}/5 sources completed. Errors: ${errors}`, sourceResults);
      
      await storage.updateReportRunStatus(reportRun.id, "failed");
      await storage.updateReportStatus(report.id, "failed", errors);
    }
  } finally {
    clearInterval(heartbeatInterval);
  }
}

let isRunning = false;
let workerInterval: ReturnType<typeof setInterval> | null = null;

async function workerTick(workerId: string): Promise<void> {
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
        await storage.failJob(job.id, `Unexpected error: ${(error as Error).message}`);
      }
    }
  } catch (error) {
    console.error(`[WORKER ${workerId}] Worker tick error:`, error);
  }
}

export function startWorker(): void {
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

export function stopWorker(): void {
  if (!isRunning) {
    return;
  }

  console.log("[WORKER] Stopping job worker");
  isRunning = false;
  
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }
}

export async function enqueueWeeklyJobs(): Promise<number> {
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
