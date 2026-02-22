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
import {
  discoverSourceEndpointsInputSchema,
  fetchFeedItemsInputSchema,
  fetchArticleInputSchema,
  storeArticleSummaryInputSchema,
  listArticleSummariesInputSchema,
  fetchReportArticleSummariesInputSchema,
  upsertReportOutputInputSchema,
} from "./contracts";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "newsably-tools",
    version: "1.0.0",
  });

  server.tool(
    "discover_source_endpoints",
    "Discover available news source endpoints (RSS feeds, sitemaps) from a homepage URL. Returns structured robots_txt and homepage_discovery objects.",
    discoverSourceEndpointsInputSchema.shape,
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
    "Fetch and parse items from an RSS or Atom feed URL, filtered by time window (defaults to last 7 days).",
    fetchFeedItemsInputSchema.shape,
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
    fetchArticleInputSchema.shape,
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
    "Store ONE article summary into the database. IMPORTANT: Only store articles with relevance_score >= 0.45. REQUIRED FIELDS for relevance filtering: topics (1-6 themes), relevance_score (0.45-1.0 based on alignment with user's industry profile), selection_reason (20-200 chars explaining why article is relevant). Articles missing these fields or with low relevance will be REJECTED. Returns the stored article ID.",
    storeArticleSummaryInputSchema.shape,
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
    listArticleSummariesInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: list_article_summaries");
      const result = await toolHandlers.list_article_summaries(params);
      console.log("[MCP] list_article_summaries completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "fetch_report_article_summaries",
    "Fetch stored article summaries for a report run (used by Insight Agent). Returns items ordered by published_at DESC (most recent first), then relevance_score DESC. Does NOT scrape the web - reads from database only.",
    fetchReportArticleSummariesInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: fetch_report_article_summaries");
      const result = await toolHandlers.fetch_report_article_summaries(params);
      console.log("[MCP] fetch_report_article_summaries completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    "upsert_report_output",
    "Upsert (insert or update) a single report_outputs row for a given reportId, storing the Insight Agent's final output. Validates all fields strictly with string length and array sizes. Returns { data: { id } } on success.",
    upsertReportOutputInputSchema.shape,
    async (params) => {
      console.log("[MCP] Tool invoked: upsert_report_output");
      const result = await toolHandlers.upsert_report_output(params);
      console.log("[MCP] upsert_report_output completed:", result.errors.length > 0 ? "with errors" : "success");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  return server;
}

export { SSEServerTransport };
