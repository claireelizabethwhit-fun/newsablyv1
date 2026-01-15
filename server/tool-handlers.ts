import { storage } from "./storage";

export interface ToolResponse {
  schema_version: string;
  warnings: string[];
  errors: string[];
  data?: unknown;
}

function createResponse(data?: unknown, warnings: string[] = [], errors: string[] = []): ToolResponse {
  return {
    schema_version: "v1",
    warnings,
    errors,
    ...(data !== undefined && { data })
  };
}

export async function discoverSourceEndpoints(params: { source_url?: string; industry?: string }): Promise<ToolResponse> {
  try {
    if (params.industry) {
      const sources = await storage.getSourcesByIndustry(params.industry);
      return createResponse(sources);
    }
    const sources = await storage.getSources();
    return createResponse(sources);
  } catch (error) {
    console.error("Error in discoverSourceEndpoints:", error);
    return createResponse(undefined, [], [(error as Error).message]);
  }
}

export async function fetchFeedItems(params: { feed_url?: string; limit?: number }): Promise<ToolResponse> {
  return createResponse([], [], ["Feed fetching not yet implemented - placeholder"]);
}

export async function fetchSitemapUrls(params: { sitemap_url?: string; limit?: number }): Promise<ToolResponse> {
  return createResponse([], [], ["Sitemap fetching not yet implemented - placeholder"]);
}

export async function discoverHomepageArticles(params: { homepage_url?: string; selectors?: string }): Promise<ToolResponse> {
  return createResponse([], [], ["Homepage discovery not yet implemented - placeholder"]);
}

export async function fetchArticle(params: { url?: string }): Promise<ToolResponse> {
  return createResponse(undefined, [], ["Article fetching not yet implemented - placeholder"]);
}

export async function fetchArticlesBatch(params: { urls?: string[] }): Promise<ToolResponse> {
  return createResponse([], [], ["Batch article fetching not yet implemented - placeholder"]);
}

export const toolHandlers: Record<string, (params: Record<string, unknown>) => Promise<ToolResponse>> = {
  discover_source_endpoints: discoverSourceEndpoints,
  fetch_feed_items: fetchFeedItems,
  fetch_sitemap_urls: fetchSitemapUrls,
  discover_homepage_articles: discoverHomepageArticles,
  fetch_article: fetchArticle,
  fetch_articles_batch: fetchArticlesBatch,
};
