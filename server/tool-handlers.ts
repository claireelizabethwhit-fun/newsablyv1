import { storage } from "./storage";
import * as cheerio from "cheerio";
import Parser from "rss-parser";
import {
  DEFAULTS,
  safeFetch,
  isDomainAllowed,
  normalizeDate,
  isDateInWindow,
  getDefaultTimeWindow,
  RequestCounter,
  truncateText,
  clamp,
  extractDomain,
} from "./tool-utils";
import {
  normalizeArticleForStorage,
  normalizeRequestContext,
  validateRequiredArticleFields,
  clampNumber,
  parseIntId,
  parseOptionalIntId,
} from "./contracts";

const rssParser = new Parser({
  timeout: DEFAULTS.TIMEOUT_MS,
  headers: {
    'User-Agent': 'Newsably/1.0 (News Aggregator)',
  },
});

export interface ToolResponse {
  schema_version: string;
  status_code: number;
  warnings: string[];
  errors: string[];
  notes: string[];
  data?: unknown;
}

function createResponse(
  statusCode: number,
  data?: unknown,
  warnings: string[] = [],
  errors: string[] = [],
  notes: string[] = []
): ToolResponse {
  return {
    schema_version: "v1",
    status_code: statusCode,
    warnings,
    errors,
    notes,
    ...(data !== undefined && { data })
  };
}

function logToolCall(
  tool: string,
  params: unknown,
  result: { status_code: number; itemCount?: number; rejected?: Record<string, number>; duration_ms?: number; error_code?: string }
) {
  const p = params as Record<string, unknown>;
  console.log(`[TOOL] ${tool}`, {
    url: p.url || p.feed_url || p.homepage_url,
    status_code: result.status_code,
    ...(result.duration_ms !== undefined && { duration_ms: result.duration_ms }),
    ...(result.itemCount !== undefined && { items_in_window: result.itemCount }),
    ...(result.rejected && { rejected: result.rejected }),
    ...(result.error_code && { error_code: result.error_code }),
  });
}

export interface DiscoverSourceEndpointsParams {
  homepage_url?: string;
  allowed_domains?: string[];
  timeout_ms?: number;
  max_requests_per_tool_call?: number;
  max_candidates_per_type?: number;
}

interface RobotsTxtResult {
  checked: boolean;
  status: string;
}

interface HomepageDiscoveryResult {
  checked: boolean;
  discovered_feeds: string[];
  discovered_sitemaps: string[];
  total_feeds_found: number;
  total_sitemaps_found: number;
  max_candidates_per_type: number;
  requests_made: number;
}

function createEmptyDiscoveryResult(maxCandidates: number): { robots_txt: RobotsTxtResult; homepage_discovery: HomepageDiscoveryResult } {
  return {
    robots_txt: { checked: false, status: "not_implemented" },
    homepage_discovery: {
      checked: false,
      discovered_feeds: [],
      discovered_sitemaps: [],
      total_feeds_found: 0,
      total_sitemaps_found: 0,
      max_candidates_per_type: maxCandidates,
      requests_made: 0,
    },
  };
}

export async function discoverSourceEndpoints(params: DiscoverSourceEndpointsParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  const maxCandidates = clamp(params.max_candidates_per_type ?? DEFAULTS.MAX_CANDIDATES_PER_TYPE, 1, DEFAULTS.MAX_CANDIDATES_PER_TYPE_HARD_MAX);

  try {
    const { homepage_url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const maxRequests = clamp(params.max_requests_per_tool_call ?? DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    const requestCounter = new RequestCounter(maxRequests);

    if (!homepage_url) {
      errors.push("homepage_url is required");
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_url" });
      return createResponse(400, {
        homepage_url: null,
        allowed_domains: allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates),
      }, warnings, errors, notes);
    }

    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required (at least one domain)");
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, {
        homepage_url,
        allowed_domains: [],
        ...createEmptyDiscoveryResult(maxCandidates),
      }, warnings, errors, notes);
    }

    if (!isDomainAllowed(homepage_url, allowed_domains)) {
      errors.push(`homepage_url domain not in allowed_domains`);
      logToolCall("discover_source_endpoints", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, {
        homepage_url,
        allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates),
      }, warnings, errors, notes);
    }

    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("discover_source_endpoints", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, {
        homepage_url,
        allowed_domains,
        ...createEmptyDiscoveryResult(maxCandidates),
      }, warnings, errors, notes);
    }

    requestCounter.increment();
    const result = await safeFetch(homepage_url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains,
    });

    if (!result.ok) {
      errors.push(result.error || `Failed to fetch homepage: HTTP ${result.status}`);
      logToolCall("discover_source_endpoints", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime, error_code: "fetch_failed" });
      return createResponse(result.status || 500, {
        homepage_url,
        allowed_domains,
        robots_txt: { checked: false, status: "not_implemented" },
        homepage_discovery: {
          checked: false,
          discovered_feeds: [],
          discovered_sitemaps: [],
          total_feeds_found: 0,
          total_sitemaps_found: 0,
          max_candidates_per_type: maxCandidates,
          requests_made: requestCounter.getCount(),
        },
      }, warnings, errors, notes);
    }

    const $ = cheerio.load(result.text || "");
    const discoveredFeeds: string[] = [];
    const discoveredSitemaps: string[] = [];

    $('link[type="application/rss+xml"], link[type="application/atom+xml"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href) {
        try {
          const absoluteUrl = new URL(href, homepage_url).toString();
          if (isDomainAllowed(absoluteUrl, allowed_domains)) {
            discoveredFeeds.push(absoluteUrl);
          } else {
            warnings.push(`Skipped off-domain feed: ${absoluteUrl}`);
          }
        } catch {
          warnings.push(`Invalid feed URL: ${href}`);
        }
      }
    });

    $('link[rel="sitemap"], a[href*="sitemap"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href && href.includes("sitemap")) {
        try {
          const absoluteUrl = new URL(href, homepage_url).toString();
          if (isDomainAllowed(absoluteUrl, allowed_domains)) {
            if (!discoveredSitemaps.includes(absoluteUrl)) {
              discoveredSitemaps.push(absoluteUrl);
            }
          }
        } catch {
          warnings.push(`Invalid sitemap URL: ${href}`);
        }
      }
    });

    const domain = extractDomain(homepage_url);
    if (domain) {
      const sources = await storage.getSources();
      const matchingSource = sources.find(s => {
        const sourceDomain = extractDomain(s.homepageUrl);
        return sourceDomain === domain;
      });

      if (matchingSource) {
        const sourceFeeds = matchingSource.seedRssUrls as string[] || [];
        const sourceSitemaps = matchingSource.seedSitemapUrls as string[] || [];
        
        sourceFeeds.forEach(feed => {
          if (!discoveredFeeds.includes(feed)) {
            discoveredFeeds.push(feed);
            notes.push(`Added feed from database: ${feed}`);
          }
        });

        sourceSitemaps.forEach(sitemap => {
          if (!discoveredSitemaps.includes(sitemap)) {
            discoveredSitemaps.push(sitemap);
            notes.push(`Added sitemap from database: ${sitemap}`);
          }
        });
      }
    }

    const totalFeeds = discoveredFeeds.length;
    const totalSitemaps = discoveredSitemaps.length;
    const cappedFeeds = discoveredFeeds.slice(0, maxCandidates);
    const cappedSitemaps = discoveredSitemaps.slice(0, maxCandidates);

    if (totalFeeds > maxCandidates) {
      notes.push(`Capped feeds from ${totalFeeds} to ${maxCandidates} (max_candidates_per_type)`);
    }
    if (totalSitemaps > maxCandidates) {
      notes.push(`Capped sitemaps from ${totalSitemaps} to ${maxCandidates} (max_candidates_per_type)`);
    }

    notes.push(`Discovered ${totalFeeds} feeds and ${totalSitemaps} sitemaps, returning ${cappedFeeds.length} feeds and ${cappedSitemaps.length} sitemaps`);
    logToolCall("discover_source_endpoints", params, { status_code: 200, itemCount: cappedFeeds.length, duration_ms: Date.now() - startTime });

    return createResponse(200, {
      homepage_url,
      allowed_domains,
      robots_txt: { checked: false, status: "not_implemented" },
      homepage_discovery: {
        checked: true,
        discovered_feeds: cappedFeeds,
        discovered_sitemaps: cappedSitemaps,
        total_feeds_found: totalFeeds,
        total_sitemaps_found: totalSitemaps,
        max_candidates_per_type: maxCandidates,
        requests_made: requestCounter.getCount(),
      },
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in discoverSourceEndpoints:", error);
    errors.push((error as Error).message);
    logToolCall("discover_source_endpoints", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, {
      homepage_url: params.homepage_url || null,
      allowed_domains: params.allowed_domains || [],
      ...createEmptyDiscoveryResult(maxCandidates),
    }, warnings, errors, notes);
  }
}

export interface FetchFeedItemsParams {
  feed_url?: string;
  allowed_domains?: string[];
  time_window?: { start_date: string; end_date: string };
  max_items?: number;
  max_items_in_window?: number;
  timeout_ms?: number;
  max_requests_per_tool_call?: number;
}

export interface FeedItem {
  title: string;
  url: string;
  published_at: string | null;
  guid?: string;
  description?: string;
}

export async function fetchFeedItems(params: FetchFeedItemsParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    const { feed_url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const timeWindow = params.time_window || getDefaultTimeWindow();
    const maxItems = clamp(params.max_items ?? 200, 1, 500);
    const maxItemsInWindow = clamp(params.max_items_in_window ?? DEFAULTS.MAX_ITEMS_IN_WINDOW, 1, DEFAULTS.MAX_ITEMS_IN_WINDOW_HARD_MAX);
    const maxRequests = clamp(params.max_requests_per_tool_call ?? DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    
    const requestCounter = new RequestCounter(maxRequests);
    const rejected = {
      missing_date: 0,
      out_of_window: 0,
      off_domain: 0,
      invalid_url: 0,
    };

    if (!feed_url) {
      errors.push("feed_url is required");
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_feed_url" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required and must contain at least one domain");
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    if (!isDomainAllowed(feed_url, allowed_domains)) {
      errors.push(`feed_url domain not in allowed_domains`);
      logToolCall("fetch_feed_items", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("fetch_feed_items", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, undefined, warnings, errors, notes);
    }

    requestCounter.increment();

    let feed;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout_ms);
      
      feed = await rssParser.parseURL(feed_url);
      clearTimeout(timeoutId);
    } catch (parseError) {
      errors.push(`Failed to parse feed: ${(parseError as Error).message}`);
      logToolCall("fetch_feed_items", params, { status_code: 502, duration_ms: Date.now() - startTime, rejected, error_code: "parse_failed" });
      return createResponse(502, { parsed_ok: false, items: [], rejected }, warnings, errors, notes);
    }

    const items: FeedItem[] = [];
    let inspectedCount = 0;

    for (const entry of feed.items) {
      if (inspectedCount >= maxItems) {
        notes.push(`Stopped after inspecting max_items (${maxItems})`);
        break;
      }
      inspectedCount++;

      if (items.length >= maxItemsInWindow) {
        notes.push(`Collected max_items_in_window (${maxItemsInWindow}), stopping early`);
        break;
      }

      let itemUrl = entry.link || entry.guid;
      if (!itemUrl) {
        rejected.invalid_url++;
        continue;
      }
      
      // Normalize URL: trim whitespace only (preserve trailing slash for URL identity)
      itemUrl = itemUrl.trim();
      
      // Skip obviously invalid URLs
      try {
        new URL(itemUrl);
      } catch {
        rejected.invalid_url++;
        continue;
      }

      if (allowed_domains.length > 0 && !isDomainAllowed(itemUrl, allowed_domains)) {
        rejected.off_domain++;
        continue;
      }

      const publishedAt = normalizeDate(entry.pubDate || entry.isoDate);
      if (!publishedAt) {
        rejected.missing_date++;
        continue;
      }

      if (!isDateInWindow(publishedAt, timeWindow.start_date, timeWindow.end_date)) {
        rejected.out_of_window++;
        continue;
      }

      items.push({
        title: entry.title || "Untitled",
        url: itemUrl,
        published_at: publishedAt,
        guid: entry.guid,
        description: entry.contentSnippet ? truncateText(entry.contentSnippet, 500) : undefined,
      });
    }

    notes.push(`Feed: ${feed.title || "Unknown"}`);
    notes.push(`Time window: ${timeWindow.start_date} to ${timeWindow.end_date}`);
    notes.push(`Inspected ${inspectedCount} items, ${items.length} in window`);

    logToolCall("fetch_feed_items", params, { status_code: 200, duration_ms: Date.now() - startTime, itemCount: items.length, rejected });

    return createResponse(200, {
      parsed_ok: true,
      feed_title: feed.title,
      feed_url,
      time_window: timeWindow,
      items,
      items_in_window: items.length,
      items_inspected: inspectedCount,
      rejected,
      requests_made: requestCounter.getCount(),
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in fetchFeedItems:", error);
    errors.push((error as Error).message);
    logToolCall("fetch_feed_items", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, undefined, warnings, errors, notes);
  }
}

export interface FetchArticleParams {
  url?: string;
  allowed_domains?: string[];
  max_chars?: number;
  timeout_ms?: number;
  max_requests_per_tool_call?: number;
}

export interface ExtractedArticle {
  url: string;
  title: string | null;
  published_at: string | null;
  extracted_text: string;
  text_length: number;
  truncated: boolean;
}

export async function fetchArticle(params: FetchArticleParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    const { url, allowed_domains = [], timeout_ms = DEFAULTS.TIMEOUT_MS } = params;
    const maxChars = clamp(params.max_chars ?? DEFAULTS.MAX_CHARS, 100, DEFAULTS.MAX_CHARS_HARD_MAX);
    const maxRequests = clamp(params.max_requests_per_tool_call ?? 1, 1, DEFAULTS.MAX_REQUESTS_HARD_MAX);
    
    const requestCounter = new RequestCounter(maxRequests);

    if (!url) {
      errors.push("url is required");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_url" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    if (allowed_domains.length === 0) {
      errors.push("allowed_domains is required and must contain at least one domain");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_allowed_domains" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    if (!isDomainAllowed(url, allowed_domains)) {
      errors.push(`URL domain not in allowed_domains: ${extractDomain(url)}`);
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "off_domain" });
      return createResponse(400, undefined, warnings, errors, notes);
    }

    // Early detection of obviously bad URLs (non-article paths, media files)
    let urlPath: string;
    try {
      urlPath = new URL(url).pathname;
    } catch {
      errors.push("Invalid URL format");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_url" });
      return createResponse(400, { extracted_ok: false }, warnings, errors, notes);
    }
    
    const badUrlPatterns = [
      /^\/(tag|category|author|page|search|topics|archive)\//i,  // Non-article paths
      /\.(jpg|jpeg|png|gif|pdf|mp3|mp4|webp|svg)$/i,  // Media files
    ];
    if (badUrlPatterns.some(pattern => pattern.test(urlPath))) {
      errors.push("URL appears to be a non-article path");
      logToolCall("fetch_article", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "bad_url_pattern" });
      return createResponse(400, { extracted_ok: false }, warnings, errors, notes);
    }

    if (!requestCounter.canMakeRequest()) {
      errors.push("max_requests_per_tool_call exceeded");
      logToolCall("fetch_article", params, { status_code: 429, duration_ms: Date.now() - startTime, error_code: "rate_limited" });
      return createResponse(429, undefined, warnings, errors, notes);
    }

    requestCounter.increment();
    const result = await safeFetch(url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains,
    });

    if (!result.ok) {
      errors.push(result.error || `Failed to fetch article: HTTP ${result.status}`);
      logToolCall("fetch_article", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime, error_code: "fetch_failed" });
      return createResponse(result.status || 500, { extracted_ok: false }, warnings, errors, notes);
    }

    const $ = cheerio.load(result.text || "");

    // Remove common non-content elements
    $("script, style, nav, footer, header, aside, .advertisement, .ads, .social-share, .comments").remove();
    
    // Remove newsletter/subscription blocks and related content (boilerplate stripping)
    $(`
      [class*='newsletter'], [class*='subscribe'], [class*='subscription'],
      [class*='signup'], [class*='sign-up'], [class*='email-capture'],
      [class*='related'], [class*='recommended'], [class*='more-stories'],
      [class*='trending'], [class*='popular'], [class*='also-read'],
      [id*='newsletter'], [id*='subscribe'], [id*='related'],
      .promo, .cta, .callout, .author-bio, .bio-card,
      [data-component='newsletter'], [data-testid*='newsletter'],
      form[action*='subscribe'], form[action*='newsletter']
    `.replace(/\s+/g, ' ')).remove();

    let title: string | null = null;
    const ogTitle = $('meta[property="og:title"]').attr("content");
    const htmlTitle = $("title").text();
    const h1Title = $("h1").first().text();
    title = ogTitle || htmlTitle || h1Title || null;
    if (title) title = title.trim();

    let publishedAt: string | null = null;

    $('script[type="application/ld+json"]').each((_, el) => {
      if (publishedAt) return;
      try {
        const json = JSON.parse($(el).html() || "");
        const datePublished = json.datePublished || (Array.isArray(json) && json[0]?.datePublished);
        if (datePublished) {
          publishedAt = normalizeDate(datePublished);
        }
      } catch {}
    });

    if (!publishedAt) {
      const metaDate = $('meta[property="article:published_time"]').attr("content") ||
                       $('meta[name="pubdate"]').attr("content") ||
                       $('meta[name="date"]').attr("content");
      if (metaDate) {
        publishedAt = normalizeDate(metaDate);
      }
    }

    if (!publishedAt) {
      const timeEl = $("time[datetime]").first().attr("datetime");
      if (timeEl) {
        publishedAt = normalizeDate(timeEl);
      }
    }

    let paragraphs: string[] = [];
    
    const articleEl = $("article");
    if (articleEl.length > 0) {
      articleEl.find("p").each((_, el) => {
        const text = $(el).text().trim();
        if (text.length > 20) {
          paragraphs.push(text);
        }
      });
    }

    if (paragraphs.length === 0) {
      $("main p, .content p, .article-body p, .post-content p, [class*='article'] p").each((_, el) => {
        const text = $(el).text().trim();
        if (text.length > 20) {
          paragraphs.push(text);
        }
      });
    }

    if (paragraphs.length === 0) {
      $("p").each((_, el) => {
        const text = $(el).text().trim();
        if (text.length > 30) {
          paragraphs.push(text);
        }
      });
    }

    // Filter out paragraphs that are likely boilerplate text
    const boilerplatePatterns = [
      /^(subscribe|sign up|newsletter|get our|join our|follow us)/i,
      /^(read more|related|also read|you may also|recommended)/i,
      /^(share this|share on|tweet this|email this)/i,
      /^(advertisement|sponsored|promoted)/i,
      /^(comments|leave a comment|post a comment)/i,
      /(subscribe now|sign up now|get the newsletter)/i,
      /(your email address|enter your email)/i,
      /^(tags:|topics:|categories:)/i,
      /^(published|updated|written by|by\s+[A-Z])/i,
    ];
    paragraphs = paragraphs.filter(p => 
      !boilerplatePatterns.some(pattern => pattern.test(p))
    );

    // Remove trailing short headline blocks (related links detection)
    // If we see 3+ consecutive short paragraphs (<80 chars) at the end, they're likely related links
    const SHORT_LINE_THRESHOLD = 80;
    const MIN_CONSECUTIVE_SHORT = 3;
    let trailingShortCount = 0;
    for (let i = paragraphs.length - 1; i >= 0; i--) {
      if (paragraphs[i].length < SHORT_LINE_THRESHOLD) {
        trailingShortCount++;
      } else {
        break;
      }
    }
    if (trailingShortCount >= MIN_CONSECUTIVE_SHORT) {
      paragraphs = paragraphs.slice(0, paragraphs.length - trailingShortCount);
      notes.push(`Removed ${trailingShortCount} trailing short lines (likely related links)`);
    }

    let extractedText = paragraphs.join("\n\n");
    const originalLength = extractedText.length;
    const truncated = originalLength > maxChars;
    
    if (truncated) {
      extractedText = extractedText.slice(0, maxChars);
      const lastPeriod = extractedText.lastIndexOf(".");
      if (lastPeriod > maxChars * 0.8) {
        extractedText = extractedText.slice(0, lastPeriod + 1);
      }
    }

    const article: ExtractedArticle = {
      url: result.finalUrl || url,
      title,
      published_at: publishedAt,
      extracted_text: extractedText,
      text_length: extractedText.length,
      truncated,
    };

    notes.push(`Extracted ${paragraphs.length} paragraphs`);
    if (truncated) {
      notes.push(`Text truncated from ${originalLength} to ${extractedText.length} chars`);
    }
    if (publishedAt) {
      notes.push(`Published date: ${publishedAt}`);
    } else {
      warnings.push("Could not extract published date");
    }

    logToolCall("fetch_article", params, { status_code: 200, duration_ms: Date.now() - startTime });

    return createResponse(200, {
      extracted_ok: true,
      article,
      requests_made: requestCounter.getCount(),
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in fetchArticle:", error);
    errors.push((error as Error).message);
    logToolCall("fetch_article", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { extracted_ok: false }, warnings, errors, notes);
  }
}

export interface FetchSitemapUrlsParams {
  sitemap_url: string;
  allowed_domains?: string[];
  time_window?: {
    start_date?: string;
    end_date?: string;
  };
  max_urls?: number;
  timeout_ms?: number;
}

export async function fetchSitemapUrls(params: FetchSitemapUrlsParams | { sitemap_url?: string; limit?: number }): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    const sitemap_url = (params as FetchSitemapUrlsParams).sitemap_url;
    const allowed_domains = (params as FetchSitemapUrlsParams).allowed_domains || [];
    const time_window = (params as FetchSitemapUrlsParams).time_window;
    const max_urls = (params as FetchSitemapUrlsParams).max_urls || 50;
    const timeout_ms = (params as FetchSitemapUrlsParams).timeout_ms || DEFAULTS.TIMEOUT_MS;

    if (!sitemap_url) {
      errors.push("sitemap_url is required");
      return createResponse(400, { urls: [], count: 0 }, warnings, errors, notes);
    }

    notes.push(`Fetching sitemap: ${sitemap_url}`);

    const result = await safeFetch(sitemap_url, {
      timeoutMs: timeout_ms,
      allowedDomains: allowed_domains.length > 0 ? allowed_domains : undefined,
    });

    if (!result.ok) {
      errors.push(result.error || `HTTP ${result.status}`);
      logToolCall("fetch_sitemap_urls", params, { status_code: result.status || 500, duration_ms: Date.now() - startTime });
      return createResponse(result.status || 500, { urls: [], count: 0 }, warnings, errors, notes);
    }

    const text = result.text || "";
    const urls: Array<{ url: string; lastmod?: string; title?: string }> = [];

    const isSitemapIndex = text.includes("<sitemapindex");
    
    const decodeXmlEntities = (str: string): string => {
      return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
    };
    
    if (isSitemapIndex) {
      const sitemapMatches = text.matchAll(/<sitemap>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/sitemap>/gi);
      for (const match of sitemapMatches) {
        const loc = decodeXmlEntities(match[1].trim());
        if (loc.includes("news") || loc.includes("article")) {
          urls.push({ url: loc });
        }
      }
      
      if (urls.length === 0) {
        const allSitemaps = text.matchAll(/<loc>([^<]+)<\/loc>/gi);
        for (const match of allSitemaps) {
          urls.push({ url: decodeXmlEntities(match[1].trim()) });
        }
      }
      
      notes.push(`Found sitemap index with ${urls.length} sub-sitemaps`);
    } else {
      const urlMatches = text.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?(?:<lastmod>([^<]+)<\/lastmod>)?[\s\S]*?(?:<news:title>([^<]+)<\/news:title>)?[\s\S]*?<\/url>/gi);
      
      for (const match of urlMatches) {
        const loc = decodeXmlEntities(match[1].trim());
        const lastmod = match[2]?.trim();
        const title = match[3] ? decodeXmlEntities(match[3].trim()) : undefined;
        
        if (time_window?.start_date && time_window?.end_date && lastmod) {
          const dateStr = lastmod.split("T")[0];
          if (dateStr < time_window.start_date || dateStr > time_window.end_date) {
            continue;
          }
        }
        
        if (allowed_domains.length > 0 && !isDomainAllowed(loc, allowed_domains)) {
          continue;
        }
        
        urls.push({ url: loc, lastmod, title });
      }
      
      notes.push(`Parsed ${urls.length} URLs from sitemap`);
    }

    const cappedUrls = urls.slice(0, max_urls);
    if (urls.length > max_urls) {
      notes.push(`Capped URLs from ${urls.length} to ${max_urls}`);
    }

    logToolCall("fetch_sitemap_urls", params, { status_code: 200, duration_ms: Date.now() - startTime, itemCount: cappedUrls.length });

    return createResponse(200, {
      sitemap_url,
      is_index: isSitemapIndex,
      urls: cappedUrls,
      count: cappedUrls.length,
      total_found: urls.length,
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in fetchSitemapUrls:", error);
    errors.push((error as Error).message);
    logToolCall("fetch_sitemap_urls", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { urls: [], count: 0 }, warnings, errors, notes);
  }
}

export async function discoverHomepageArticles(params: { homepage_url?: string; selectors?: string }): Promise<ToolResponse> {
  return createResponse(501, [], [], ["Homepage discovery not yet implemented - Phase 2"], []);
}

export async function fetchArticlesBatch(params: { urls?: string[] }): Promise<ToolResponse> {
  return createResponse(501, [], [], ["Batch article fetching not yet implemented - Phase 2"], []);
}

export interface StoreArticleSummaryParams {
  schema_version?: string;
  request_context?: {
    request_id?: string;
    report_id?: string;
    source_run_id?: string;
  };
  source?: {
    name?: string;
  };
  article?: {
    url?: string;
    title?: string;
    published_at?: string;
    topics?: string[];
    relevance_score?: number;
    selection_reason?: string;
    summary?: string;
    evidence_urls?: string[];
  };
}

export async function storeArticleSummary(params: StoreArticleSummaryParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  // VERBOSE LOGGING: Log full incoming payload for debugging
  console.log("[STORE_ARTICLE_SUMMARY] === INCOMING PAYLOAD ===");
  console.log("[STORE_ARTICLE_SUMMARY] Full params:", JSON.stringify(params, null, 2));
  console.log("[STORE_ARTICLE_SUMMARY] schema_version:", (params as any).schema_version);
  console.log("[STORE_ARTICLE_SUMMARY] request_context:", JSON.stringify(params.request_context));
  console.log("[STORE_ARTICLE_SUMMARY] source:", JSON.stringify(params.source));
  console.log("[STORE_ARTICLE_SUMMARY] article keys:", params.article ? Object.keys(params.article) : "undefined");
  if (params.article) {
    console.log("[STORE_ARTICLE_SUMMARY] article.topics:", params.article.topics);
    console.log("[STORE_ARTICLE_SUMMARY] article.relevance_score:", params.article.relevance_score);
    console.log("[STORE_ARTICLE_SUMMARY] article.selection_reason:", params.article.selection_reason?.substring(0, 50));
  }

  try {
    const { request_context, source, article } = params;

    // Validate ONLY required fields (minimal required approach)
    // Required: report_id, source.name, article.url, article.title, article.summary
    console.log("[STORE_ARTICLE_SUMMARY] Step 1: Validating required fields...");
    if (!request_context?.report_id) {
      errors.push("request_context.report_id is required");
    }
    if (!source?.name) {
      errors.push("source.name is required");
    }
    if (!article?.url) {
      errors.push("article.url is required");
    }
    if (!article?.title) {
      errors.push("article.title is required");
    }
    if (!article?.summary) {
      errors.push("article.summary is required");
    }

    // Return all validation errors at once
    if (errors.length > 0) {
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 1 - Required fields missing:", errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 1 - Required fields present");

    // Validate URL format
    console.log("[STORE_ARTICLE_SUMMARY] Step 2: Validating URL format...");
    try {
      new URL(article!.url!);
      console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 2 - URL is valid");
    } catch {
      errors.push("article.url is not a valid URL");
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 2 - Invalid URL:", article!.url);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_url" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }

    // Validate REQUIRED relevance fields: topics, relevance_score, selection_reason
    // These fields are critical for filtering irrelevant articles
    console.log("[STORE_ARTICLE_SUMMARY] Step 3: Validating relevance fields...");
    console.log("[STORE_ARTICLE_SUMMARY] - topics:", article!.topics);
    console.log("[STORE_ARTICLE_SUMMARY] - relevance_score:", article!.relevance_score);
    console.log("[STORE_ARTICLE_SUMMARY] - selection_reason length:", article!.selection_reason?.length);
    const relevanceValidation = validateRequiredArticleFields({
      topics: article!.topics,
      relevance_score: article!.relevance_score,
      selection_reason: article!.selection_reason,
    });
    
    if (!relevanceValidation.isValid) {
      errors.push(...relevanceValidation.errors);
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 3 - Relevance validation errors:", relevanceValidation.errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "missing_relevance_fields" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 3 - Relevance fields valid");

    // Apply server defaults using contracts helpers
    const normalizedContext = normalizeRequestContext({
      request_id: request_context!.request_id,
      report_id: request_context!.report_id!,
      source_run_id: request_context!.source_run_id,
    });

    // Normalize article with server defaults (evidence_urls, topics, etc.)
    // At this point, topics, relevance_score, and selection_reason are guaranteed to exist
    const { article: normalizedArticle, warnings: articleWarnings } = normalizeArticleForStorage({
      url: article!.url!,
      title: article!.title!,
      summary: article!.summary!,
      published_at: article!.published_at,
      topics: article!.topics!,
      relevance_score: article!.relevance_score!,
      selection_reason: article!.selection_reason!,
      evidence_urls: article!.evidence_urls,
    });

    warnings.push(...articleWarnings);
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 4 - Article normalized");

    // Validate ID fields are numeric integers (required for database FK columns)
    console.log("[STORE_ARTICLE_SUMMARY] Step 5: Validating ID formats...");
    console.log("[STORE_ARTICLE_SUMMARY] - report_id:", normalizedContext.report_id);
    console.log("[STORE_ARTICLE_SUMMARY] - source_run_id:", normalizedContext.source_run_id);
    const reportIdResult = parseIntId(normalizedContext.report_id, "request_context.report_id");
    const sourceRunIdResult = parseOptionalIntId(normalizedContext.source_run_id, "request_context.source_run_id");

    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
    }
    if (sourceRunIdResult.error) {
      errors.push(sourceRunIdResult.error);
    }

    if (errors.length > 0) {
      console.log("[STORE_ARTICLE_SUMMARY] FAILED Step 5 - ID format errors:", errors);
      logToolCall("store_article_summary", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_id_format" });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }
    console.log("[STORE_ARTICLE_SUMMARY] PASSED Step 5 - IDs valid (reportId:", reportIdResult.value, ", sourceRunId:", sourceRunIdResult.value, ")");

    const reportId = reportIdResult.value!;
    let sourceRunId = sourceRunIdResult.value;

    // Try to store with source_run_id first, fall back to null if FK constraint fails
    console.log("[STORE_ARTICLE_SUMMARY] Step 6: Storing to database...");
    let result: { id: number; isDuplicate: boolean };
    try {
      result = await storage.storeArticleSummary({
        reportId,
        sourceRunId: sourceRunId as number,
        requestId: normalizedContext.request_id,
        sourceName: source!.name!,
        url: normalizedArticle.url,
        title: normalizedArticle.title,
        summary: normalizedArticle.summary,
        publishedAt: normalizedArticle.published_at || "",
        topics: normalizedArticle.topics,
        relevanceScore: normalizedArticle.relevance_score,
        selectionReason: normalizedArticle.selection_reason,
        evidenceUrls: normalizedArticle.evidence_urls,
      });
    } catch (dbError) {
      const errorMsg = (dbError as Error).message || "";
      // Check for FK constraint violation on source_run_id
      if (errorMsg.includes("source_run_id") && errorMsg.includes("foreign key")) {
        warnings.push(`source_run_id ${sourceRunId} not found in source_runs table; storing without source_run_id`);
        sourceRunId = null;
        result = await storage.storeArticleSummary({
          reportId,
          sourceRunId: null,
          requestId: normalizedContext.request_id,
          sourceName: source!.name!,
          url: normalizedArticle.url,
          title: normalizedArticle.title,
          summary: normalizedArticle.summary,
          publishedAt: normalizedArticle.published_at || "",
          topics: normalizedArticle.topics,
          relevanceScore: normalizedArticle.relevance_score,
          selectionReason: normalizedArticle.selection_reason,
          evidenceUrls: normalizedArticle.evidence_urls,
        });
      } else {
        throw dbError;
      }
    }

    console.log("[STORE_ARTICLE_SUMMARY] SUCCESS - Stored with ID:", result.id, "isDuplicate:", result.isDuplicate);
    notes.push(`Stored article summary with ID ${result.id}`);
    logToolCall("store_article_summary", params, { 
      status_code: 200, 
      duration_ms: Date.now() - startTime,
      itemCount: 1,
    });

    return createResponse(200, { 
      id: `article_${result.id}`,
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in storeArticleSummary:", error);
    errors.push((error as Error).message);
    logToolCall("store_article_summary", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { id: null }, warnings, errors, notes);
  }
}

export interface ListArticleSummariesParams {
  schema_version?: string;
  request_context?: {
    report_id?: string;
    source_run_id?: string;
  };
  limit?: number;
}

export async function listArticleSummaries(params: ListArticleSummariesParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    const { request_context } = params;

    // Validate ONLY required request_context fields
    if (!request_context?.report_id) {
      errors.push("request_context.report_id is required");
    }

    // Return all validation errors at once
    if (errors.length > 0) {
      logToolCall("list_article_summaries", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "validation_failed" });
      return createResponse(400, { items: [] }, warnings, errors, notes);
    }

    // Validate ID fields are numeric integers (required for database FK columns)
    const reportIdResult = parseIntId(request_context!.report_id!, "request_context.report_id");
    const sourceRunIdResult = parseOptionalIntId(request_context?.source_run_id, "request_context.source_run_id");

    if (reportIdResult.error) {
      errors.push(reportIdResult.error);
    }
    if (sourceRunIdResult.error) {
      errors.push(sourceRunIdResult.error);
    }

    if (errors.length > 0) {
      logToolCall("list_article_summaries", params, { status_code: 400, duration_ms: Date.now() - startTime, error_code: "invalid_id_format" });
      return createResponse(400, { items: [] }, warnings, errors, notes);
    }

    // Apply server defaults: limit defaults to 200, max 500
    const limit = clampNumber(params.limit, 200, 500);
    const reportId = reportIdResult.value!;
    const sourceRunId = sourceRunIdResult.value;

    const items = await storage.listArticleSummaries({
      reportId,
      sourceRunId,
      limit,
    });

    notes.push(`Retrieved ${items.length} article summaries`);
    logToolCall("list_article_summaries", params, { 
      status_code: 200, 
      duration_ms: Date.now() - startTime,
      itemCount: items.length,
    });

    return createResponse(200, { items }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in listArticleSummaries:", error);
    errors.push((error as Error).message);
    logToolCall("list_article_summaries", params, { status_code: 500, duration_ms: Date.now() - startTime, error_code: "internal_error" });
    return createResponse(500, { items: [] }, warnings, errors, notes);
  }
}

// =============================================================================
// FETCH REPORT ARTICLE SUMMARIES (for Insight Agent)
// =============================================================================

export interface FetchReportArticleSummariesParams {
  report_id?: number;
  max_items?: number;
}

async function fetchReportArticleSummaries(params: FetchReportArticleSummariesParams): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    const { report_id, max_items } = params;

    // Validate required field
    if (report_id === undefined || report_id === null) {
      errors.push("report_id is required");
      logToolCall("fetch_report_article_summaries", params, { 
        status_code: 400, 
        duration_ms: Date.now() - startTime, 
        error_code: "missing_report_id" 
      });
      return createResponse(400, { report_id: null, items: [] }, warnings, errors, notes);
    }

    if (typeof report_id !== 'number' || !Number.isInteger(report_id) || report_id <= 0) {
      errors.push("report_id must be a positive integer");
      logToolCall("fetch_report_article_summaries", params, { 
        status_code: 400, 
        duration_ms: Date.now() - startTime, 
        error_code: "invalid_report_id" 
      });
      return createResponse(400, { report_id: null, items: [] }, warnings, errors, notes);
    }

    // Apply server defaults: max_items defaults to 18, clamp to [1..500]
    const maxItems = clamp(max_items ?? 18, 1, 500);

    // For weekly reports, pull article summaries across all user's reports in the time window
    const report = await storage.getReport(report_id);
    let summaries;
    if (report && report.reportType === 'weekly' && report.timeWindowStart && report.timeWindowEnd) {
      summaries = await storage.getArticleSummariesForUserTimeWindow(
        report.userId,
        new Date(report.timeWindowStart),
        new Date(report.timeWindowEnd),
        maxItems
      );
      notes.push(`Weekly report: pulling articles from ${report.timeWindowStart} to ${report.timeWindowEnd} across all user reports`);
    } else {
      summaries = await storage.getArticleSummariesForInsightAgent(report_id, maxItems);
    }

    // Transform to contract format - minimal fields for insight agent to reduce token usage
    // Keep source_name as it's needed for sourcesUsed output
    const items = summaries.map(s => ({
      id: `summary_${s.id}`,
      source_name: s.sourceName ?? "",
      summary: s.summary ?? "",
      published_at: s.publishedAt ?? "",
      relevance_score: s.relevanceScore ?? 0,
    }));

    notes.push(`Retrieved ${items.length} article summaries for report_id ${report_id}`);
    logToolCall("fetch_report_article_summaries", { report_id }, { 
      status_code: 200, 
      duration_ms: Date.now() - startTime,
      itemCount: items.length,
    });

    return createResponse(200, { 
      report_id,
      items 
    }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in fetchReportArticleSummaries:", error);
    errors.push((error as Error).message);
    logToolCall("fetch_report_article_summaries", params, { 
      status_code: 500, 
      duration_ms: Date.now() - startTime, 
      error_code: "internal_error" 
    });
    return createResponse(500, { report_id: null, items: [] }, warnings, errors, notes);
  }
}

// =============================================================================
// UPSERT REPORT OUTPUT (for Insight Agent)
// =============================================================================

import { upsertReportOutputInputSchema, type UpsertReportOutputInput } from "./contracts/tool-schemas";

export async function upsertReportOutput(params: UpsertReportOutputInput): Promise<ToolResponse> {
  const startTime = Date.now();
  const warnings: string[] = [];
  const errors: string[] = [];
  const notes: string[] = [];

  try {
    // Validate input with Zod schema (strict mode rejects unknown properties)
    const parseResult = upsertReportOutputInputSchema.safeParse(params);
    
    if (!parseResult.success) {
      const zodErrors = parseResult.error.issues.map(e => 
        `${String(e.path.join('.'))}: ${e.message}`
      );
      errors.push(...zodErrors);
      logToolCall("upsert_report_output", params, { 
        status_code: 400, 
        duration_ms: Date.now() - startTime, 
        error_code: "validation_failed" 
      });
      return createResponse(400, { id: null }, warnings, errors, notes);
    }

    const input = parseResult.data;
    const { request_context, output } = input;
    const reportId = request_context.reportId;

    // Convert null strings to empty strings in the output data
    const sanitizedOutput = {
      ...output,
      executiveSummary: output.executiveSummary ?? "",
      keyTakeaways: output.keyTakeaways.map(t => t ?? ""),
      watchedChanges: (output.watchedChanges ?? []).map(wc => ({
        whatChanged: wc.whatChanged.map(s => s ?? ""),
        whyItMatters: wc.whyItMatters.map(s => s ?? ""),
        recommendedActions: wc.recommendedActions.map(s => s ?? ""),
      })),
      sourcesUsed: output.sourcesUsed.map(s => s ?? ""),
    };

    // Upsert to database
    const result = await storage.upsertReportOutput(reportId, {
      outputJson: sanitizedOutput,
      executiveSummary: sanitizedOutput.executiveSummary,
      keyTakeaways: sanitizedOutput.keyTakeaways,
      watchedChanges: sanitizedOutput.watchedChanges,
      sourcesUsed: sanitizedOutput.sourcesUsed,
      sourcesScanned: sanitizedOutput.sourcesScanned,
      sourceCoverage: sanitizedOutput.sourceCoverage,
    });

    const action = result.isUpdate ? "updated" : "inserted";
    notes.push(`Successfully ${action} report output for reportId ${reportId}`);
    
    logToolCall("upsert_report_output", { reportId, action, outputId: result.id }, { 
      status_code: 200, 
      duration_ms: Date.now() - startTime,
    });

    return createResponse(200, { id: result.id }, warnings, errors, notes);

  } catch (error) {
    console.error("Error in upsertReportOutput:", error);
    errors.push((error as Error).message);
    logToolCall("upsert_report_output", params, { 
      status_code: 500, 
      duration_ms: Date.now() - startTime, 
      error_code: "internal_error" 
    });
    return createResponse(500, { id: null }, warnings, errors, notes);
  }
}

export const toolHandlers: Record<string, (params: Record<string, unknown>) => Promise<ToolResponse>> = {
  discover_source_endpoints: discoverSourceEndpoints as (params: Record<string, unknown>) => Promise<ToolResponse>,
  fetch_feed_items: fetchFeedItems as (params: Record<string, unknown>) => Promise<ToolResponse>,
  fetch_sitemap_urls: fetchSitemapUrls,
  discover_homepage_articles: discoverHomepageArticles,
  fetch_article: fetchArticle as (params: Record<string, unknown>) => Promise<ToolResponse>,
  fetch_articles_batch: fetchArticlesBatch,
  store_article_summary: storeArticleSummary as (params: Record<string, unknown>) => Promise<ToolResponse>,
  list_article_summaries: listArticleSummaries as (params: Record<string, unknown>) => Promise<ToolResponse>,
  fetch_report_article_summaries: fetchReportArticleSummaries as (params: Record<string, unknown>) => Promise<ToolResponse>,
  upsert_report_output: upsertReportOutput as (params: Record<string, unknown>) => Promise<ToolResponse>,
};
