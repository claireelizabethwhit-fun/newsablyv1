/**
 * MCP Server for Newsably Tools
 * 
 * Connection URL for OpenAI Agent Builder:
 * https://<your-repl>.replit.app/api/sse
 * 
 * Authentication:
 * Set Authorization header to: Bearer <TOOL_SECRET>
 * where TOOL_SECRET is your environment secret.
 * 
 * Test Examples (curl):
 * 
 * 1. Discover TechCrunch endpoints:
 * curl -X POST https://<repl>.replit.app/api/tools/discover_source_endpoints \
 *   -H "Authorization: Bearer $TOOL_SECRET" \
 *   -H "Content-Type: application/json" \
 *   -d '{"homepage_url":"https://techcrunch.com","allowed_domains":["techcrunch.com","www.techcrunch.com"]}'
 * 
 * 2. Fetch feed items for 7-day window:
 * curl -X POST https://<repl>.replit.app/api/tools/fetch_feed_items \
 *   -H "Authorization: Bearer $TOOL_SECRET" \
 *   -H "Content-Type: application/json" \
 *   -d '{"feed_url":"https://techcrunch.com/feed/","allowed_domains":["techcrunch.com"],"max_items_in_window":10}'
 * 
 * 3. Fetch article content:
 * curl -X POST https://<repl>.replit.app/api/tools/fetch_article \
 *   -H "Authorization: Bearer $TOOL_SECRET" \
 *   -H "Content-Type: application/json" \
 *   -d '{"url":"<article-url>","allowed_domains":["techcrunch.com"],"max_chars":5000}'
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import { toolHandlers } from "./tool-handlers";

const timeWindowSchema = z.object({
  start_date: z.string().describe("Start date in YYYY-MM-DD format (inclusive)"),
  end_date: z.string().describe("End date in YYYY-MM-DD format (inclusive)"),
}).optional().describe("Time window for filtering items. Defaults to last 7 days.");

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "newsably-tools",
    version: "1.0.0",
  });

  server.tool(
    "discover_source_endpoints",
    "Discover available news source endpoints (RSS feeds, sitemaps) from a homepage URL. Returns structured robots_txt and homepage_discovery objects.",
    {
      homepage_url: z.string().describe("Homepage URL to discover feeds from (required, e.g., https://techcrunch.com)"),
      allowed_domains: z.array(z.string()).min(1).describe("List of allowed domains for URL validation (required, at least one, e.g., ['techcrunch.com', 'www.techcrunch.com'])"),
      timeout_ms: z.number().optional().describe("Request timeout in milliseconds (default: 10000, max: 30000)"),
      max_requests_per_tool_call: z.number().optional().describe("Maximum HTTP requests per call (default: 5, max: 10)"),
      max_candidates_per_type: z.number().optional().describe("Maximum candidates to return per type (feeds, sitemaps). Default: 50, max: 100"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: discover_source_endpoints");
      const result = await toolHandlers.discover_source_endpoints(params);
      console.log("[MCP] discover_source_endpoints completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "fetch_feed_items",
    "Fetch and parse items from an RSS or Atom feed URL, filtered by time window.",
    {
      feed_url: z.string().describe("The RSS/Atom feed URL to fetch (required)"),
      allowed_domains: z.array(z.string()).min(1).describe("List of allowed domains for URL validation (required, at least one)"),
      time_window: timeWindowSchema,
      max_items: z.number().optional().describe("Maximum total items to inspect (default: 200, max: 500)"),
      max_items_in_window: z.number().optional().describe("Maximum items to return within time window (default: 50, max: 100)"),
      timeout_ms: z.number().optional().describe("Request timeout in milliseconds (default: 10000)"),
      max_requests_per_tool_call: z.number().optional().describe("Maximum HTTP requests per call (default: 5, max: 10)"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_feed_items");
      const result = await toolHandlers.fetch_feed_items(params);
      console.log("[MCP] fetch_feed_items completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "fetch_sitemap_urls",
    "Fetch URLs from a sitemap XML file. (Phase 2 - Not yet implemented)",
    {
      sitemap_url: z.string().optional().describe("The sitemap URL to fetch"),
      limit: z.number().optional().describe("Maximum number of URLs to return"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_sitemap_urls");
      const result = await toolHandlers.fetch_sitemap_urls(params);
      console.log("[MCP] fetch_sitemap_urls completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "discover_homepage_articles",
    "Discover article links from a news site homepage. (Phase 2 - Not yet implemented)",
    {
      homepage_url: z.string().optional().describe("The homepage URL to scrape"),
      selectors: z.string().optional().describe("CSS selectors to find article links"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: discover_homepage_articles");
      const result = await toolHandlers.discover_homepage_articles(params);
      console.log("[MCP] discover_homepage_articles completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "fetch_article",
    "Fetch and extract content from a single article URL. Extracts title, published date, and main text.",
    {
      url: z.string().describe("The article URL to fetch (required)"),
      allowed_domains: z.array(z.string()).min(1).describe("List of allowed domains for URL validation (required, at least one)"),
      max_chars: z.number().optional().describe("Maximum characters to extract (default: 10000, max: 50000)"),
      timeout_ms: z.number().optional().describe("Request timeout in milliseconds (default: 10000)"),
      max_requests_per_tool_call: z.number().optional().describe("Maximum HTTP requests per call (default: 1, max: 10)"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_article");
      const result = await toolHandlers.fetch_article(params);
      console.log("[MCP] fetch_article completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "fetch_articles_batch",
    "Fetch and extract content from multiple article URLs in batch. (Phase 2 - Not yet implemented)",
    {
      urls: z.array(z.string()).optional().describe("Array of article URLs to fetch"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_articles_batch");
      const result = await toolHandlers.fetch_articles_batch(params);
      console.log("[MCP] fetch_articles_batch completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "store_article_summary",
    "Store ONE article summary into the database for a given report/run/source_run. Returns the stored article ID.",
    {
      request_context: z.object({
        request_id: z.string().optional().describe("Request ID for tracing"),
        report_id: z.string().describe("Report ID (required)"),
        run_id: z.string().describe("Run ID (required)"),
        source_run_id: z.string().optional().describe("Source run ID"),
      }).describe("Context for the request"),
      source: z.object({
        name: z.string().describe("Source name (e.g., TechCrunch)"),
      }).describe("Source information"),
      article: z.object({
        url: z.string().describe("Article URL (required)"),
        title: z.string().describe("Article title (required)"),
        published_at: z.string().optional().describe("Published date in YYYY-MM-DD format or empty string"),
        topics: z.array(z.string()).max(6).optional().describe("Topics/tags (max 6)"),
        relevance_score: z.number().min(0).max(1).optional().describe("Relevance score 0-1"),
        selection_reason: z.string().optional().describe("Why this article was selected"),
        summary: z.string().describe("Article summary (required)"),
        evidence_urls: z.array(z.string()).max(1).optional().describe("Evidence URLs (exactly 1 element)"),
      }).describe("Article data to store"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: store_article_summary");
      const result = await toolHandlers.store_article_summary(params);
      console.log("[MCP] store_article_summary completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "list_article_summaries",
    "List stored article summaries for a given report/run. Returns summaries ordered by relevance_score desc then created_at desc.",
    {
      request_context: z.object({
        report_id: z.string().describe("Report ID (required)"),
        run_id: z.string().describe("Run ID (required)"),
        source_run_id: z.string().optional().describe("Filter to specific source run"),
      }).describe("Context for the query"),
      limit: z.number().min(1).max(500).optional().describe("Maximum items to return (default: 200, max: 500)"),
    },
    async (params) => {
      console.log("[MCP] Tool invoked: list_article_summaries");
      const result = await toolHandlers.list_article_summaries(params);
      console.log("[MCP] list_article_summaries completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  return server;
}

export { SSEServerTransport };
