/**
 * MCP Server for Newsably Tools
 * 
 * Connection URL for OpenAI Agent Builder:
 * https://<your-repl>.replit.app/api/sse
 * 
 * Authentication:
 * Set Authorization header to: Bearer <TOOL_SECRET>
 * where TOOL_SECRET is your environment secret.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import { toolHandlers } from "./tool-handlers";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "newsably-tools",
    version: "1.0.0",
  });

  server.tool(
    "discover_source_endpoints",
    "Discover available news source endpoints. Can filter by industry.",
    {
      source_url: z.string().optional().describe("Optional source URL to check"),
      industry: z.string().optional().describe("Filter sources by industry (e.g., 'technology', 'finance')"),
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
    "Fetch items from an RSS or Atom feed URL.",
    {
      feed_url: z.string().optional().describe("The RSS/Atom feed URL to fetch"),
      limit: z.number().optional().describe("Maximum number of items to return"),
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
    "Fetch URLs from a sitemap XML file.",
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
    "Discover article links from a news site homepage.",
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
    "Fetch and extract content from a single article URL.",
    {
      url: z.string().optional().describe("The article URL to fetch"),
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
    "Fetch and extract content from multiple article URLs in batch.",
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

  return server;
}

export { SSEServerTransport };
