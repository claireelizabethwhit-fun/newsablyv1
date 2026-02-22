/**
 * Shared Zod schemas for all MCP tools.
 * Single source of truth - used by both mcp-server.ts and tool-handlers.ts
 * 
 * Principle: "Minimal Required + Server Defaults"
 * - Only require what agent truly cannot infer
 * - Server fills all optional fields with sensible defaults
 */

import { z } from "zod";

// =============================================================================
// COMMON SCHEMAS
// =============================================================================

export const schemaVersionSchema = z.literal("v1").optional().describe(
  "Schema version (optional, server defaults to 'v1')"
);

export const requestContextSchema = z.object({
  request_id: z.string().optional().describe("Request ID for tracing (optional, server generates UUID if missing)"),
  report_id: z.string().describe("Report ID (required)"),
  source_run_id: z.string().optional().describe("Source run ID (optional)"),
}).describe("Context for the request");

export const allowedDomainsSchema = z.array(z.string()).min(1).describe(
  "List of allowed domains for URL validation (required, at least one)"
);

export const timeWindowSchema = z.object({
  start_date: z.string().describe("Start date in YYYY-MM-DD format (inclusive)"),
  end_date: z.string().describe("End date in YYYY-MM-DD format (inclusive)"),
}).optional().describe("Time window for filtering items (optional, defaults to last 7 days)");

// =============================================================================
// DISCOVER SOURCE ENDPOINTS
// =============================================================================

export const discoverSourceEndpointsInputSchema = z.object({
  schema_version: schemaVersionSchema,
  homepage_url: z.string().describe("Homepage URL to discover feeds from (required)"),
  allowed_domains: allowedDomainsSchema,
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000, max: 30000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 5, max: 10)"),
  max_candidates_per_type: z.number().optional().describe("Max candidates per type (optional, default: 50, max: 100)"),
});

export type DiscoverSourceEndpointsInput = z.infer<typeof discoverSourceEndpointsInputSchema>;

// =============================================================================
// FETCH FEED ITEMS
// =============================================================================

export const fetchFeedItemsInputSchema = z.object({
  schema_version: schemaVersionSchema,
  feed_url: z.string().describe("The RSS/Atom feed URL to fetch (required)"),
  allowed_domains: allowedDomainsSchema,
  time_window: timeWindowSchema,
  max_items: z.number().optional().describe("Max total items to inspect (optional, default: 200, max: 500)"),
  max_items_in_window: z.number().optional().describe("Max items to return within time window (optional, default: 40, max: 50)"),
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 5, max: 10)"),
});

export type FetchFeedItemsInput = z.infer<typeof fetchFeedItemsInputSchema>;

// =============================================================================
// FETCH ARTICLE
// =============================================================================

export const fetchArticleInputSchema = z.object({
  schema_version: schemaVersionSchema,
  url: z.string().describe("The article URL to fetch (required)"),
  allowed_domains: allowedDomainsSchema,
  max_chars: z.number().optional().describe("Max characters to extract (optional, default: 5000, max: 10000)"),
  timeout_ms: z.number().optional().describe("Request timeout in ms (optional, default: 10000)"),
  max_requests_per_tool_call: z.number().optional().describe("Max HTTP requests per call (optional, default: 1, max: 10)"),
});

export type FetchArticleInput = z.infer<typeof fetchArticleInputSchema>;

// =============================================================================
// STORE ARTICLE SUMMARY
// =============================================================================

export const storeArticleSummaryInputSchema = z.object({
  schema_version: schemaVersionSchema,
  request_context: z.object({
    request_id: z.string().optional().describe("Request ID for tracing (optional, server generates UUID)"),
    report_id: z.string().describe("Report ID (required)"),
    source_run_id: z.string().optional().describe("Source run ID (optional)"),
  }).describe("Context for the request"),
  source: z.object({
    name: z.string().describe("Source name (required, e.g., TechCrunch)"),
  }).describe("Source information"),
  article: z.object({
    url: z.string().describe("Article URL (required)"),
    title: z.string().describe("Article title (required)"),
    published_at: z.string().optional().describe("Published date YYYY-MM-DD (optional, server defaults to null)"),
    topics: z.array(z.string().min(2).max(50)).min(1).max(6).describe("Topics/tags (REQUIRED, 1-6 topics, each 2-50 chars). Must identify key themes."),
    relevance_score: z.number().min(0.45).max(1).describe("Relevance score 0.45-1.0 (REQUIRED). Only store articles with score >= 0.45. Score based on alignment with user's industry profile, subtopics, and must_have_signals."),
    selection_reason: z.string().min(20).max(200).describe("Why this article was selected (REQUIRED, 20-200 chars). Explain relevance to user's industry and interests."),
    summary: z.string().describe("Article summary (required)"),
    evidence_urls: z.array(z.string()).max(1).optional().describe("Evidence URLs (optional, server auto-fills with [article.url])"),
  }).describe("Article data to store - IMPORTANT: Only store articles with relevance_score >= 0.45"),
});

export type StoreArticleSummaryInput = z.infer<typeof storeArticleSummaryInputSchema>;

// =============================================================================
// LIST ARTICLE SUMMARIES
// =============================================================================

export const listArticleSummariesInputSchema = z.object({
  schema_version: schemaVersionSchema,
  request_context: z.object({
    report_id: z.string().describe("Report ID (required)"),
    source_run_id: z.string().optional().describe("Filter to specific source run (optional)"),
  }).describe("Context for the query"),
  limit: z.number().min(1).max(500).optional().describe("Max items to return (optional, default: 200, max: 500)"),
});

export type ListArticleSummariesInput = z.infer<typeof listArticleSummariesInputSchema>;

// =============================================================================
// FETCH REPORT ARTICLE SUMMARIES (for Insight Agent)
// =============================================================================

export const fetchReportArticleSummariesInputSchema = z.object({
  schema_version: schemaVersionSchema,
  report_id: z.number().describe("Report ID to fetch summaries for (required)"),
  max_items: z.number().min(1).max(500).optional().describe("Max items to return (optional, default: 250, max: 500)"),
});

export type FetchReportArticleSummariesInput = z.infer<typeof fetchReportArticleSummariesInputSchema>;

// =============================================================================
// UPSERT REPORT OUTPUT (for Insight Agent)
// =============================================================================

const bulletStringSchema = z.string().min(12).max(160).describe("Bullet point text (12-160 chars)");

const watchedChangeItemSchema = z.object({
  whatChanged: z.array(bulletStringSchema).min(3).max(6).describe("What changed bullets (3-6 items, each 12-160 chars)"),
  whyItMatters: z.array(bulletStringSchema).min(3).max(6).describe("Why it matters bullets (3-6 items, each 12-160 chars)"),
  recommendedActions: z.array(bulletStringSchema).min(3).max(6).describe("Recommended actions bullets (3-6 items, each 12-160 chars)"),
}).strict().describe("Single watched change item - strict mode rejects unknown properties");

export const upsertReportOutputInputSchema = z.object({
  schema_version: z.literal("v1").describe("Schema version (must be 'v1')"),
  request_context: z.object({
    request_id: z.string().optional().describe("Request ID for tracing (optional)"),
    reportId: z.number().int().positive().describe("Report ID (required, positive integer)"),
    insight_run_id: z.string().optional().describe("Insight run ID (optional)"),
  }).describe("Context for the request"),
  output: z.object({
    schemaVersion: z.literal("v1").describe("Output schema version (must be 'v1')"),
    executiveSummary: z.string().min(20).max(650).describe("Executive summary (20-650 chars)"),
    keyTakeaways: z.array(z.string().min(12).max(160)).min(3).max(7).describe("Key takeaways (3-7 items, each 12-160 chars)"),
    watchedChanges: z.array(watchedChangeItemSchema).max(6).optional().default([]).describe("Watched changes (0-6 items, optional for daily reports)"),
    sourcesUsed: z.array(z.string().max(120)).max(60).describe("Sources used (max 60 items, each max 120 chars)"),
    sourcesScanned: z.number().int().min(0).max(200).describe("Number of sources scanned (0-200)"),
    sourceCoverage: z.number().min(0).max(1).describe("Source coverage ratio (0-1)"),
  }).describe("Insight agent output data"),
}).strict().describe("Upsert report output input - strict mode rejects unknown properties");

export type UpsertReportOutputInput = z.infer<typeof upsertReportOutputInputSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const toolResponseSchema = z.object({
  schema_version: z.literal("v1"),
  status_code: z.number(),
  warnings: z.array(z.string()),
  errors: z.array(z.string()),
  notes: z.array(z.string()),
  data: z.unknown(),
});

export type ToolResponse = z.infer<typeof toolResponseSchema>;
