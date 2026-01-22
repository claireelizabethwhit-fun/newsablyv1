import { storage } from "./storage";
import type { InsightJob, UserProfile, Report, ReportRun } from "@shared/schema";
import crypto from "crypto";

const DEFAULT_OPENAI_API_URL = "https://api.openai.com/v1/responses";

function getOpenAIApiUrl(): string {
  return process.env.OPENAI_API_URL || DEFAULT_OPENAI_API_URL;
}

function getMCPServerUrl(): string {
  const isProduction = process.env.NODE_ENV === "production";
  // In production, use REPLIT_DOMAINS (production URL)
  // In development, use REPLIT_DEV_DOMAIN (dev URL)
  const domain = isProduction 
    ? process.env.REPLIT_DOMAINS 
    : (process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS);
  return domain ? `https://${domain}/api/sse` : "http://localhost:5000/api/sse";
}

function generateUUID(): string {
  return crypto.randomUUID();
}

const INSIGHT_WORKER_CONFIG = {
  POLL_INTERVAL_MS: 10_000,
  JOBS_PER_TICK: 1,
  HEARTBEAT_INTERVAL_MS: 30_000,
};

interface InsightAgentPayload {
  schema_version: string;
  request_context: {
    request_id: string;
    reportRunId: number;
    run_id: number;
    insight_run_id: number;
  };
  profile: {
    industry: string;
    industry_definition: string;
    subtopics: string[];
    role_level: string;
    exclusions: string[];
  };
  constraints: {
    max_takeaways: number;
    max_changes: number;
    min_articles_required: number;
    max_items_to_consider: number;
  };
  time_window: {
    start_date: string;
    end_date: string;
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

function buildInsightAgentPayload(
  requestId: string,
  insightJob: InsightJob,
  profile: UserProfile
): InsightAgentPayload {
  const timeWindow = getTimeWindow();
  
  return {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      reportRunId: insightJob.reportRunId,
      run_id: insightJob.reportRunId,
      insight_run_id: insightJob.id,
    },
    profile: {
      industry: profile.industry || "",
      industry_definition: profile.industryDefinition || "",
      subtopics: profile.subtopics || [],
      role_level: profile.roleLevel || "individual_contributor",
      exclusions: profile.exclusions || [],
    },
    constraints: {
      max_takeaways: 5,
      max_changes: 4,
      min_articles_required: 5,
      max_items_to_consider: 100,
    },
    time_window: timeWindow,
  };
}

function buildInsightAgentInstructions(payload: InsightAgentPayload): string {
  return `You are an insight agent for Newsably, a news intelligence platform. Your job is to analyze article summaries and generate actionable insights for product managers.

IMPORTANT: You MUST call both tools in sequence:
1. First call fetch_report_article_summaries to get articles
2. Then call upsert_report_output to save your analysis

## Step 1: Fetch Articles
Call fetch_report_article_summaries with:
- report_run_id: ${payload.request_context.reportRunId}

## Step 2: Analyze and Store
After receiving the articles, analyze them considering:
- Industry: ${payload.profile.industry}
- Industry Definition: ${payload.profile.industry_definition}
- Subtopics: ${payload.profile.subtopics.join(", ")}
- Role Level: ${payload.profile.role_level}
- Exclusions: ${payload.profile.exclusions.join(", ") || "None"}

Then call upsert_report_output with:
{
  "schema_version": "v1",
  "request_context": {
    "reportRunId": ${payload.request_context.reportRunId}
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

Focus on insights that are:
- Relevant to the user's industry and subtopics
- Actionable for someone at the ${payload.profile.role_level} level
- Based on patterns across multiple articles

Time window: ${payload.time_window.start_date} to ${payload.time_window.end_date}

CRITICAL: You MUST call upsert_report_output after analyzing the articles. The task is not complete until you save the output.`;
}

async function callInsightAgent(payload: InsightAgentPayload): Promise<{ success: boolean; runId?: string; error?: string }> {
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
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        input: `Analyze the news articles and generate insights for report run ${payload.request_context.reportRunId}. Follow the instructions carefully.`,
        instructions: instructions,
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
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[INSIGHT_WORKER] OpenAI API error: ${response.status} - ${errorText}`);
      return { success: false, error: `OpenAI API error: ${response.status}` };
    }

    const result = await response.json();
    console.log(`[INSIGHT_WORKER] Insight agent call successful, response_id: ${result.id || 'unknown'}`);
    
    // Check if the response includes tool calls
    const output = result.output || [];
    console.log(`[INSIGHT_WORKER] Agent completed with ${output.length} output items`);
    
    // Log output item types for debugging
    const outputTypes = output.map((item: any) => item.type);
    console.log(`[INSIGHT_WORKER] Output types: ${JSON.stringify(outputTypes)}`);
    
    // Check for mcp_call items - these indicate tool calls were made
    const mcpCalls = output.filter((item: any) => item.type === 'mcp_call');
    if (mcpCalls.length > 0) {
      const toolNames = mcpCalls.map((call: any) => call.name || 'unknown');
      console.log(`[INSIGHT_WORKER] MCP tools called: ${JSON.stringify(toolNames)}`);
    }
    
    return { success: true, runId: result.id };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`[INSIGHT_WORKER] Error calling insight agent:`, error);
    return { success: false, error: errorMessage };
  }
}

async function processInsightJob(job: InsightJob, workerId: string): Promise<void> {
  console.log(`[INSIGHT_WORKER ${workerId}] Processing insight job ${job.id} for report ${job.reportId}`);
  
  const heartbeatInterval = setInterval(async () => {
    try {
      await storage.updateInsightJobHeartbeat(job.id);
    } catch (e) {
      console.error(`[INSIGHT_WORKER ${workerId}] Heartbeat error for job ${job.id}:`, e);
    }
  }, INSIGHT_WORKER_CONFIG.HEARTBEAT_INTERVAL_MS);

  try {
    const profile = await storage.getUserProfile(job.userId);
    if (!profile) {
      throw new Error(`User profile not found for user ${job.userId}`);
    }

    const requestId = generateUUID();
    const payload = buildInsightAgentPayload(requestId, job, profile);

    console.log(`[INSIGHT_WORKER ${workerId}] Calling insight agent with request_id: ${requestId}`);
    
    const result = await callInsightAgent(payload);

    if (result.success) {
      // Verify that the agent actually stored the output
      const output = await storage.getReportOutput(job.reportRunId);
      
      if (output) {
        await storage.completeInsightJob(job.id, result.runId);
        console.log(`[INSIGHT_WORKER ${workerId}] Insight job ${job.id} completed successfully with output`);
      } else {
        // Agent completed but didn't store output - mark as failed
        const errorMsg = "Agent completed but did not store report output";
        console.error(`[INSIGHT_WORKER ${workerId}] ${errorMsg}`);
        await storage.failInsightJob(job.id, errorMsg);
      }
    } else {
      await storage.failInsightJob(job.id, result.error || "Unknown error");
      console.error(`[INSIGHT_WORKER ${workerId}] Insight job ${job.id} failed: ${result.error}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`[INSIGHT_WORKER ${workerId}] Error processing insight job ${job.id}:`, error);
    await storage.failInsightJob(job.id, errorMessage);
  } finally {
    clearInterval(heartbeatInterval);
  }
}

let isInsightWorkerRunning = false;
let insightWorkerInterval: ReturnType<typeof setInterval> | null = null;

async function insightWorkerTick(workerId: string): Promise<void> {
  try {
    const jobs = await storage.claimInsightJobs(workerId, INSIGHT_WORKER_CONFIG.JOBS_PER_TICK);
    
    if (jobs.length === 0) {
      return;
    }

    console.log(`[INSIGHT_WORKER ${workerId}] Claimed ${jobs.length} insight jobs`);

    for (const job of jobs) {
      try {
        await processInsightJob(job, workerId);
      } catch (error) {
        console.error(`[INSIGHT_WORKER ${workerId}] Error processing insight job ${job.id}:`, error);
        await storage.failInsightJob(job.id, `Unexpected error: ${(error as Error).message}`);
      }
    }
  } catch (error) {
    console.error(`[INSIGHT_WORKER ${workerId}] Worker tick error:`, error);
  }
}

export function startInsightWorker(): void {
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

export function stopInsightWorker(): void {
  if (!isInsightWorkerRunning) {
    return;
  }

  console.log("[INSIGHT_WORKER] Stopping insight job worker");
  isInsightWorkerRunning = false;
  
  if (insightWorkerInterval) {
    clearInterval(insightWorkerInterval);
    insightWorkerInterval = null;
  }
}
