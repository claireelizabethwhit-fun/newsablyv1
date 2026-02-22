import { storage, type JobTriggerType, type SourceResult, type AgentType } from "./storage";
import type { Job, UserProfile, Source, Industry } from "@shared/schema";
import crypto from "crypto";
import { DEFAULTS } from "./tool-utils";
import { 
  discoverSourceEndpoints, 
  fetchFeedItems, 
  fetchArticle, 
  storeArticleSummary,
  fetchSitemapUrls
} from "./tool-handlers";

function generateUUID(): string {
  return crypto.randomUUID();
}

const WORKER_CONFIG = {
  POLL_INTERVAL_MS: 10_000,
  JOBS_PER_TICK: 2,
  MAX_CONCURRENT_OPENAI_CALLS: 10,
  STUCK_JOB_THRESHOLD_MINUTES: 5,
  HEARTBEAT_INTERVAL_MS: 30_000,
  MIN_SOURCES_FOR_SUCCESS: 4,
  MAX_SOURCES_PER_JOB: 11,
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

interface IndustryProfile {
  must_have_signals: string[];
  core_entities: string[];
  adjacent_allow_list: string[];
  exclude_signals: string[];
}

interface AgentPayload {
  schema_version: string;
  request_context: {
    request_id: string;
    report_id: number;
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
    industry_profile?: IndustryProfile;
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
  startDate.setUTCDate(startDate.getUTCDate() - 1);
  
  return {
    start_date: formatDateUTC(startDate),
    end_date: formatDateUTC(endDate),
  };
}

function getWeeklyTimeWindow(): { start_date: string; end_date: string } {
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
  sourceRunId: number,
  source: Source,
  profile: UserProfile,
  industryProfile?: Industry
): AgentPayload {
  const payload: AgentPayload = {
    schema_version: "v1",
    request_context: {
      request_id: requestId,
      report_id: reportId,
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

  if (industryProfile) {
    payload.profile.industry_profile = {
      must_have_signals: industryProfile.mustHaveSignals || [],
      core_entities: industryProfile.coreEntities || [],
      adjacent_allow_list: industryProfile.adjacentAllowList || [],
      exclude_signals: industryProfile.excludeSignals || [],
    };
  }

  return payload;
}

interface SummarizeProfile {
  subtopics: string[];
  industry_definition: string;
  industry_profile?: IndustryProfile;
}

interface ArticleSummaryResult {
  summary: string;
  topics: string[];
  relevance_score: number;
  selection_reason: string;
}

async function summarizeArticle(
  articleText: string, 
  title: string, 
  profile: SummarizeProfile
): Promise<ArticleSummaryResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured");
  }

  console.log(`[OPENAI] Calling API for article: ${title.slice(0, 50)}...`);
  
  // Build industry context from profile signals
  let industryContext = "";
  const mustHaveSignals = profile.industry_profile?.must_have_signals || [];
  if (profile.industry_profile) {
    const { must_have_signals, core_entities, adjacent_allow_list, exclude_signals } = profile.industry_profile;
    
    const contextParts: string[] = [];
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
      industryContext = `\n\nIndustry Context:\n${contextParts.join("\n")}`;
    }
  }
  
  await openAISemaphore.acquire();
  
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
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
${articleText.slice(0, 4000)}`
          }
        ],
        max_tokens: 500,
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[OPENAI] API error: ${response.status} - ${errorText}`);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || "{}";
    
    try {
      const parsed = JSON.parse(content) as {
        summary?: string;
        topics?: string[];
        relevance_score?: number;
        selection_reason?: string;
      };
      
      // Validate and provide defaults
      const summary = parsed.summary || "Summary unavailable";
      const topics = Array.isArray(parsed.topics) && parsed.topics.length > 0 
        ? parsed.topics.slice(0, 6).map(t => String(t).slice(0, 50))
        : [profile.industry_definition || "General"];
      const relevance_score = typeof parsed.relevance_score === "number" 
        ? Math.max(0.45, Math.min(1.0, parsed.relevance_score))
        : 0.5;
      const selection_reason = parsed.selection_reason && parsed.selection_reason.length >= 20
        ? parsed.selection_reason.slice(0, 200)
        : `Relevant to ${profile.industry_definition} industry trends and insights.`;
      
      console.log(`[OPENAI] Success: ${summary.slice(0, 100)}... (score: ${relevance_score})`);
      
      return { summary, topics, relevance_score, selection_reason };
    } catch (parseError) {
      console.error(`[OPENAI] JSON parse error, using fallback:`, parseError);
      return {
        summary: content.slice(0, 600),
        topics: [profile.industry_definition || "General"],
        relevance_score: 0.5,
        selection_reason: `Relevant to ${profile.industry_definition} industry trends.`,
      };
    }
  } finally {
    openAISemaphore.release();
  }
}

async function processSourceDirectly(payload: AgentPayload): Promise<{ success: boolean; articlesFound: number; articlesFetched: number; articlesSummarized: number; error?: string }> {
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
        max_candidates_per_type: 10,
      });
      
      if (discoverResult.status_code === 200 && discoverResult.data) {
        const discovered = discoverResult.data as { 
          homepage_discovery?: { 
            discovered_feeds?: string[];
            discovered_sitemaps?: string[];
          } 
        };
        feedUrls = discovered.homepage_discovery?.discovered_feeds?.slice(0, 5) || [];
        sitemapUrls = discovered.homepage_discovery?.discovered_sitemaps?.slice(0, 3) || [];
      }
    }
    
    const allArticles: Array<{ url: string; title: string; published_date?: string; description?: string }> = [];
    
    for (const feedUrl of feedUrls.slice(0, 3)) {
      const feedResult = await fetchFeedItems({
        feed_url: feedUrl,
        allowed_domains: source.allowed_domains,
        time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
        max_items_in_window: 10,
      });
      
      if (feedResult.status_code === 200 && feedResult.data) {
        const feedData = feedResult.data as { items?: Array<{ url: string; title: string; published_date?: string; description?: string }> };
        allArticles.push(...(feedData.items || []));
      }
    }
    
    if (allArticles.length === 0 && sitemapUrls.length > 0) {
      console.log(`[SITEMAP] RSS failed for ${source.name}, trying ${sitemapUrls.length} sitemaps`);
      
      for (const sitemapUrl of sitemapUrls.slice(0, 2)) {
        const sitemapResult = await fetchSitemapUrls({
          sitemap_url: sitemapUrl,
          allowed_domains: source.allowed_domains,
          time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
          max_urls: 20,
        });
        
        if (sitemapResult.status_code === 200 && sitemapResult.data) {
          const sitemapData = sitemapResult.data as { 
            urls?: Array<{ url: string; title?: string; lastmod?: string }>;
            is_index?: boolean;
          };
          
          if (sitemapData.is_index && sitemapData.urls && sitemapData.urls.length > 0) {
            const newsSitemap = sitemapData.urls[0];
            console.log(`[SITEMAP] Following sitemap index to: ${newsSitemap.url}`);
            
            const nestedResult = await fetchSitemapUrls({
              sitemap_url: newsSitemap.url,
              allowed_domains: source.allowed_domains,
              time_window: { start_date: time_window.start_date, end_date: time_window.end_date },
              max_urls: 20,
            });
            
            if (nestedResult.status_code === 200 && nestedResult.data) {
              const nestedData = nestedResult.data as { urls?: Array<{ url: string; title?: string; lastmod?: string }> };
              for (const item of nestedData.urls || []) {
                allArticles.push({
                  url: item.url,
                  title: item.title || "",
                  published_date: item.lastmod?.split("T")[0],
                });
              }
            }
          } else {
            for (const item of sitemapData.urls || []) {
              allArticles.push({
                url: item.url,
                title: item.title || "",
                published_date: item.lastmod?.split("T")[0],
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
      const errorMsg = feedUrls.length === 0 && sitemapUrls.length === 0 
        ? "No RSS feeds or sitemaps configured" 
        : "No articles found in feeds or sitemaps";
      return { success: false, articlesFound: 0, articlesFetched: 0, articlesSummarized: 0, error: errorMsg };
    }
    
    const articlesToProcess = allArticles.slice(0, constraints.max_articles_to_summarize);
    console.log(`[SUMMARIZE] Processing ${articlesToProcess.length} of ${articlesFound} articles from ${source.name}`);
    
    for (const article of articlesToProcess) {
      try {
        let text = "";
        let fetchedTitle = "";
        let contentSource = "page";
        
        const articleResult = await fetchArticle({
          url: article.url,
          allowed_domains: source.allowed_domains,
          max_chars: constraints.max_article_chars,
        });
        
        if (articleResult.status_code === 200 && articleResult.data) {
          const articleData = articleResult.data as { text?: string; title?: string; published_date?: string };
          text = articleData.text || "";
          fetchedTitle = articleData.title || "";
          articlesFetched++;
        }
        
        if (text.length < 100 && article.description && article.description.length >= 50) {
          text = article.description;
          contentSource = "rss";
          console.log(`[SUMMARIZE] Using RSS description for ${article.title} (${text.length} chars)`);
        }
        
        if (text.length < 50) {
          console.log(`[SUMMARIZE] Skipping ${article.url}: insufficient content (${text.length} chars)`);
          continue;
        }
        
        const titleToUse = article.title || fetchedTitle || "Untitled";
        console.log(`[SUMMARIZE] Generating summary for: ${titleToUse} (${text.length} chars from ${contentSource})`);
        
        const summaryResult = await summarizeArticle(text, titleToUse, profile);
        
        console.log(`[SUMMARIZE] Got summary (${summaryResult.summary.length} chars, score: ${summaryResult.relevance_score}), storing...`);
        
        const storeResult = await storeArticleSummary({
          request_context: {
            report_id: String(request_context.report_id),
            source_run_id: String(request_context.source_run_id),
          },
          source: { name: source.name },
          article: {
            url: article.url,
            title: titleToUse,
            summary: summaryResult.summary,
            topics: summaryResult.topics,
            relevance_score: summaryResult.relevance_score,
            selection_reason: summaryResult.selection_reason,
            published_at: article.published_date,
          },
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
    return { success: false, articlesFound: 0, articlesFetched: 0, articlesSummarized: 0, error: (error as Error).message };
  }
}

async function processJob(job: Job, workerId: string): Promise<void> {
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

  // Get industry sources
  const industrySources = await storage.getSourcesByIndustry(profile.industry);
  if (industrySources.length === 0) {
    await storage.failJob(job.id, `No sources found for industry: ${profile.industry}`);
    return;
  }

  // Get region sources and combine with industry sources (deduplicated)
  let sources = [...industrySources];
  if (profile.geography) {
    const regionSources = await storage.getSourcesByRegion(profile.geography);
    console.log(`[WORKER ${workerId}] Found ${regionSources.length} regional sources for ${profile.geography}`);
    
    // Deduplicate by source ID - use a Map keyed by source.id
    const sourceMap = new Map<number, typeof sources[0]>();
    for (const s of industrySources) {
      sourceMap.set(s.id, s);
    }
    for (const s of regionSources) {
      if (!sourceMap.has(s.id)) {
        sourceMap.set(s.id, { ...s, status: 'regional' });
      }
    }
    sources = Array.from(sourceMap.values());
    console.log(`[WORKER ${workerId}] Combined sources: ${industrySources.length} industry + ${regionSources.length} regional = ${sources.length} unique`);
  }

  const timeWindow = getTimeWindow();
  const report = await storage.createReport({
    userId: job.userId,
    reportType: 'daily',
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

  const sourceResults: SourceResult[] = sources.slice(0, WORKER_CONFIG.MAX_SOURCES_PER_JOB).map((s) => ({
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
    const sourceRunPromises = sources.slice(0, WORKER_CONFIG.MAX_SOURCES_PER_JOB).map(async (source, index) => {
      const sourceRun = await storage.createSourceRun({
        reportId: report.id,
        sourceId: source.id,
        status: "running",
        startedAt: new Date(),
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
          finishedAt: new Date(),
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
          finishedAt: new Date(),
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
        status: status as "completed" | "completed_with_errors",
        sourceResults,
        reportId: report.id,
      });
      
      await storage.updateReportStatus(report.id, status === "completed" ? "complete" : "complete");
      
      // Always enqueue daily insight
      console.log(`[WORKER ${workerId}] Source scrolling ${status} (${completedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB}) - enqueueing daily_insight job for report ${report.id} after 45s delay`);
      await new Promise(resolve => setTimeout(resolve, 45000));
      try {
        const dailyInsightJob = await storage.enqueueJob(
          job.userId,
          'daily_insight',
          job.triggerType as JobTriggerType,
          new Date(),
          report.id,
          job.id
        );
        if (dailyInsightJob) {
          console.log(`[WORKER ${workerId}] Enqueued daily_insight job ${dailyInsightJob.id} for report ${report.id}`);
        }
      } catch (insightError) {
        console.error(`[WORKER ${workerId}] Failed to enqueue daily_insight job:`, insightError);
      }

      // On Mondays, also create weekly report and enqueue weekly_insight
      const dayOfWeek = new Date().getUTCDay();
      if (dayOfWeek === 1) {
        try {
          const weeklyTimeWindow = getWeeklyTimeWindow();
          const weeklyReport = await storage.createReport({
            userId: job.userId,
            reportType: 'weekly',
            industry: profile.industry,
            roleLevel: profile.roleLevel || undefined,
            geography: profile.geography || undefined,
            subtopics: profile.subtopics || [],
            exclusions: profile.exclusions || [],
            preferences: profile.preferences || {},
            timeWindowStart: new Date(weeklyTimeWindow.start_date),
            timeWindowEnd: new Date(weeklyTimeWindow.end_date),
            status: "running",
          });
          
          const weeklyInsightJob = await storage.enqueueJob(
            job.userId,
            'weekly_insight',
            job.triggerType as JobTriggerType,
            new Date(),
            weeklyReport.id,
            job.id
          );
          if (weeklyInsightJob) {
            console.log(`[WORKER ${workerId}] Enqueued weekly_insight job ${weeklyInsightJob.id} for weekly report ${weeklyReport.id}`);
          }
        } catch (weeklyError) {
          console.error(`[WORKER ${workerId}] Failed to create weekly report/job:`, weeklyError);
        }
      }
    } else {
      const errors = sourceResults
        .filter((r) => r.error)
        .map((r) => `${r.sourceName}: ${r.error}`)
        .join("; ");
      await storage.failJob(job.id, `Only ${completedCount}/${WORKER_CONFIG.MAX_SOURCES_PER_JOB} sources completed. Errors: ${errors}`, sourceResults);
      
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
    console.log(`[WORKER ${workerId}] Polling for jobs...`);
    
    const stuckCount = await storage.cleanupStuckJobs(WORKER_CONFIG.STUCK_JOB_THRESHOLD_MINUTES);
    if (stuckCount > 0) {
      console.log(`[WORKER ${workerId}] Cleaned up ${stuckCount} stuck jobs`);
    }

    let jobs: Job[] = [];
    try {
      jobs = await storage.claimJobs(workerId, 'source_scrolling', WORKER_CONFIG.JOBS_PER_TICK);
      console.log(`[WORKER ${workerId}] claimJobs returned ${jobs.length} jobs`);
    } catch (claimError) {
      console.error(`[WORKER ${workerId}] claimJobs error:`, claimError);
      return;
    }
    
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

export async function enqueueDailyJobs(): Promise<number> {
  const userIds = await storage.getAllUsersWithProfiles();
  let enqueuedCount = 0;

  for (const userId of userIds) {
    const job = await storage.enqueueJob(userId, 'source_scrolling', 'daily');
    if (job) {
      enqueuedCount++;
    }
  }

  if (enqueuedCount > 0) {
    console.log(`[DAILY] Enqueued ${enqueuedCount} daily jobs for ${userIds.length} users with profiles`);
  }
  return enqueuedCount;
}
