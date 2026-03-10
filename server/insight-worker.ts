import { storage } from "./storage";
import type { Job, UserProfile } from "@shared/schema";
import crypto from "crypto";

const DEFAULT_OPENAI_API_URL = "https://api.openai.com/v1/responses";

function getOpenAIApiUrl(): string {
  return process.env.OPENAI_API_URL || DEFAULT_OPENAI_API_URL;
}

function getMCPServerUrl(): string {
  const isProduction = process.env.NODE_ENV === "production";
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
  BACKOFF_BASE_MS: 2_000,
  BACKOFF_MAX_MS: 30_000,
  BACKOFF_JITTER_MS: 1_000,
  MAX_RETRIES: 5,
};

function calculateBackoffDelay(attempt: number): number {
  const exponentialDelay = INSIGHT_WORKER_CONFIG.BACKOFF_BASE_MS * Math.pow(2, attempt);
  const jitter = Math.random() * INSIGHT_WORKER_CONFIG.BACKOFF_JITTER_MS;
  return Math.min(exponentialDelay + jitter, INSIGHT_WORKER_CONFIG.BACKOFF_MAX_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

interface InsightAgentPayload {
  schema_version: string;
  request_context: {
    request_id: string;
    reportId: number;
    insight_job_id: number;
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

function getTimeWindow(agentType: string = 'weekly_insight'): { start_date: string; end_date: string } {
  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startDate = new Date(endDate);
  const daysBack = agentType === 'daily_insight' ? 1 : 7;
  startDate.setUTCDate(startDate.getUTCDate() - daysBack);
  
  return {
    start_date: formatDateUTC(startDate),
    end_date: formatDateUTC(endDate),
  };
}

function buildInsightAgentPayload(
  requestId: string,
  insightJob: Job,
  profile: UserProfile
): InsightAgentPayload {
  const timeWindow = getTimeWindow(insightJob.agentType);
  
  return {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      reportId: insightJob.reportId!,
      insight_job_id: insightJob.id,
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

function buildInsightAgentInstructions(payload: InsightAgentPayload, agentType: string = 'weekly_insight'): string {
  const isDaily = agentType === 'daily_insight';
  
  const outputStructure = isDaily
    ? `{
  "schema_version": "v1",
  "request_context": {
    "reportId": ${payload.request_context.reportId}
  },
  "output": {
    "executiveSummary": "2-3 sentence summary of key developments",
    "keyTakeaways": ["insight 1", "insight 2", ...up to ${payload.constraints.max_takeaways}],
    "watchedChanges": [],
    "sourcesUsed": ["Source 1", "Source 2", ...]
  }
}`
    : `{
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
}`;

  const reportTypeLabel = isDaily ? "daily" : "weekly";
  const watchedChangesNote = isDaily 
    ? "- For daily reports, set watchedChanges to an empty array []."
    : "- Include watchedChanges with detailed analysis of what changed, why it matters, and recommended actions.";

  return `You are an insight agent for Newsably, a news intelligence platform. Your job is to analyze article summaries and generate actionable ${reportTypeLabel} insights for product managers.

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
- Report type: ${reportTypeLabel}
- Industry: ${payload.profile.industry}
- Industry Definition: ${payload.profile.industry_definition}
- Subtopics: ${payload.profile.subtopics.join(", ")}
- Role Level: ${payload.profile.role_level}
- Exclusions: ${payload.profile.exclusions.join(", ") || "None"}
- Time window: ${payload.time_window.start_date} to ${payload.time_window.end_date}

Call upsert_report_output with this EXACT structure:
${outputStructure}

CRITICAL REMINDERS:
- You MUST call upsert_report_output. This is NON-NEGOTIABLE.
- Even with few articles, generate whatever insights you can.
- The sourcesUsed array should contain the source_name values from the articles.
- Focus on insights actionable for someone at the ${payload.profile.role_level} level.
${watchedChangesNote}`;
}

interface InsightAgentResult {
  success: boolean;
  runId?: string;
  error?: string;
  isRateLimited?: boolean;
}

async function callInsightAgent(payload: InsightAgentPayload, agentType: string = 'weekly_insight'): Promise<InsightAgentResult> {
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
  const instructions = buildInsightAgentInstructions(payload, agentType);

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
        input: `Analyze the news articles and generate insights for report ${payload.request_context.reportId}. Follow the instructions carefully.`,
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
      const isRateLimited = response.status === 429;
      console.error(`[INSIGHT_WORKER] OpenAI API error: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `OpenAI API error: ${response.status}`,
        isRateLimited
      };
    }

    const result = await response.json();
    console.log(`[INSIGHT_WORKER] Insight agent call successful, response_id: ${result.id || 'unknown'}, status: ${result.status || 'unknown'}`);
    
    const output = result.output || [];
    console.log(`[INSIGHT_WORKER] Agent completed with ${output.length} output items`);
    
    const outputTypes = output.map((item: any) => item.type);
    console.log(`[INSIGHT_WORKER] Output types: ${JSON.stringify(outputTypes)}`);
    
    const mcpCalls = output.filter((item: any) => item.type === 'mcp_call');
    let foundUpsertCall = false;
    
    if (mcpCalls.length > 0) {
      const toolNames = mcpCalls.map((call: any) => call.name || call.tool_name || 'unknown');
      console.log(`[INSIGHT_WORKER] MCP tools called: ${JSON.stringify(toolNames)}`);
      
      foundUpsertCall = toolNames.some((name: string) => name.includes('upsert_report_output'));
      
      for (const call of mcpCalls) {
        const callName = call.name || call.tool_name || 'unknown';
        const callId = call.id || call.call_id || 'unknown';
        console.log(`[INSIGHT_WORKER] MCP call: ${callName} (id: ${callId})`);
        
        if (call.arguments) {
          const argsStr = typeof call.arguments === 'string' ? call.arguments : JSON.stringify(call.arguments);
          console.log(`[INSIGHT_WORKER] MCP call ${callName} arguments: ${argsStr.substring(0, 300)}${argsStr.length > 300 ? '...[truncated]' : ''}`);
        }
        
        const callOutput = output.find((item: any) => 
          item.type === 'mcp_call_output' && (item.call_id === callId || item.id === callId)
        );
        if (callOutput) {
          const outputContent = callOutput.output || callOutput.content || 'no output';
          const truncatedOutput = typeof outputContent === 'string' && outputContent.length > 500 
            ? outputContent.substring(0, 500) + '...[truncated]' 
            : JSON.stringify(outputContent).substring(0, 500);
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
    
    const messages = output.filter((item: any) => item.type === 'message');
    for (const msg of messages) {
      const content = msg.content || [];
      for (const c of content) {
        if (c.type === 'output_text' || c.type === 'text') {
          const text = c.text || c.output_text || '';
          console.log(`[INSIGHT_WORKER] Agent message: ${text.substring(0, 300)}${text.length > 300 ? '...[truncated]' : ''}`);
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

async function processInsightJob(job: Job, workerId: string): Promise<void> {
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
    let lastError: string | undefined;
    
    while (attempt < INSIGHT_WORKER_CONFIG.MAX_RETRIES) {
      const requestId = generateUUID();
      const payload = buildInsightAgentPayload(requestId, job, profile);

      console.log(`[INSIGHT_WORKER ${workerId}] Calling ${job.agentType} agent (attempt ${attempt + 1}/${INSIGHT_WORKER_CONFIG.MAX_RETRIES}) with request_id: ${requestId}`);
      
      const result = await callInsightAgent(payload, job.agentType);

      if (result.success) {
        const output = await storage.getReportOutput(job.reportId!);
        
        if (output) {
          await storage.completeJob(job.id, { status: 'completed', reportId: job.reportId! });
          await storage.updateReportStatus(job.reportId!, 'complete');
          console.log(`[INSIGHT_WORKER ${workerId}] Insight job ${job.id} completed successfully with output, report ${job.reportId} marked complete`);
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
        console.log(`[INSIGHT_WORKER ${workerId}] Rate limited (429). Backing off ${Math.round(backoffMs / 1000)}s before retry ${attempt + 2}/${INSIGHT_WORKER_CONFIG.MAX_RETRIES}`);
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

let isInsightWorkerRunning = false;
let insightWorkerInterval: ReturnType<typeof setInterval> | null = null;

async function insightWorkerTick(workerId: string): Promise<void> {
  try {
    const cleanedUp = await storage.cleanupStuckJobs(5);
    if (cleanedUp > 0) {
      console.log(`[INSIGHT_WORKER ${workerId}] Cleaned up ${cleanedUp} stuck jobs`);
    }
    
    const dailyJobs = await storage.claimJobs(workerId, 'daily_insight', INSIGHT_WORKER_CONFIG.JOBS_PER_TICK);
    const weeklyJobs = await storage.claimJobs(workerId, 'weekly_insight', INSIGHT_WORKER_CONFIG.JOBS_PER_TICK);
    const legacyJobs = await storage.claimJobs(workerId, 'insight', INSIGHT_WORKER_CONFIG.JOBS_PER_TICK);
    const jobs = [...dailyJobs, ...weeklyJobs, ...legacyJobs];
    
    if (jobs.length === 0) {
      return;
    }

    console.log(`[INSIGHT_WORKER ${workerId}] Claimed ${jobs.length} insight jobs (${dailyJobs.length} daily, ${weeklyJobs.length} weekly, ${legacyJobs.length} legacy)`);

    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      try {
        if (i > 0) {
          console.log(`[INSIGHT_WORKER ${workerId}] Waiting 15s between insight jobs to avoid rate limits`);
          await sleep(15_000);
        }
        await processInsightJob(job, workerId);
      } catch (error) {
        console.error(`[INSIGHT_WORKER ${workerId}] Error processing insight job ${job.id}:`, error);
        await storage.failJob(job.id, `Unexpected error: ${(error as Error).message}`);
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
