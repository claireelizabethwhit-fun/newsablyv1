/**
 * Server-side defaults and normalization helpers.
 * Applies defaults for optional fields and normalizes input.
 */

import { randomUUID } from "crypto";

// =============================================================================
// SCHEMA VERSION
// =============================================================================

export function ensureSchemaVersion(version: string | undefined): "v1" {
  return "v1";
}

// =============================================================================
// REQUEST ID
// =============================================================================

export function ensureRequestId(requestId: string | undefined): string {
  return requestId || randomUUID();
}

// =============================================================================
// DATE NORMALIZATION
// =============================================================================

export function normalizeDate(dateStr: string | undefined | null): string | null {
  if (!dateStr || dateStr.trim() === "") {
    return null;
  }
  return dateStr.trim();
}

// =============================================================================
// EVIDENCE URLS (Strict Overwrite + Warning)
// =============================================================================

export interface EvidenceUrlsResult {
  evidence_urls: string[];
  warning: string | null;
}

export function normalizeEvidenceUrls(
  evidenceUrls: string[] | undefined,
  articleUrl: string
): EvidenceUrlsResult {
  const canonical = [articleUrl];
  
  if (!evidenceUrls || evidenceUrls.length === 0) {
    return { evidence_urls: canonical, warning: null };
  }
  
  if (evidenceUrls.length !== 1) {
    return { 
      evidence_urls: canonical, 
      warning: `evidence_urls had ${evidenceUrls.length} items, expected 1; overwritten to [article.url]` 
    };
  }
  
  const providedUrl = evidenceUrls[0];
  
  try {
    new URL(providedUrl);
  } catch {
    return { 
      evidence_urls: canonical, 
      warning: `evidence_urls[0] was invalid URL; overwritten to [article.url]` 
    };
  }
  
  if (providedUrl !== articleUrl) {
    return { 
      evidence_urls: canonical, 
      warning: `evidence_overridden: evidence_urls[0] differed from article.url; set to [article.url]` 
    };
  }
  
  return { evidence_urls: evidenceUrls, warning: null };
}

// =============================================================================
// TIME WINDOW (Default to last 7 days)
// =============================================================================

export interface TimeWindow {
  start_date: string;
  end_date: string;
}

export function ensureTimeWindow(
  timeWindow: TimeWindow | undefined
): TimeWindow {
  if (timeWindow) {
    return timeWindow;
  }
  
  const now = new Date();
  const endDate = now.toISOString().split("T")[0];
  const startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  
  return { start_date: startDate, end_date: endDate };
}

// =============================================================================
// NUMERIC DEFAULTS WITH CLAMPING
// =============================================================================

/**
 * Safely converts any value to a finite number, returning default if NaN/Infinity/undefined.
 * This prevents "invalid input syntax for type integer: NaN" database errors.
 */
export function toFiniteNumberOrDefault(value: unknown, defaultVal: number): number {
  if (value === undefined || value === null) {
    return defaultVal;
  }
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : defaultVal;
}

export function clampNumber(
  value: number | undefined,
  defaultVal: number,
  max: number
): number {
  const n = toFiniteNumberOrDefault(value, defaultVal);
  return Math.min(Math.max(n, 0), max);
}

/**
 * Parse a string ID to integer with validation.
 * Returns { value, error } - error is set if ID is not a valid integer.
 * This prevents "invalid input syntax for type integer: NaN" database errors
 * when agents send string IDs like "rep_test_001" instead of numeric IDs.
 */
export interface ParseIntResult {
  value: number | null;
  error: string | null;
}

export function parseIntId(value: string | undefined | null, fieldName: string): ParseIntResult {
  if (value === undefined || value === null || value.trim() === "") {
    return { value: null, error: `${fieldName} is required` };
  }
  
  const trimmed = value.trim();
  const parsed = parseInt(trimmed, 10);
  
  if (!Number.isFinite(parsed)) {
    return { 
      value: null, 
      error: `${fieldName} must be a numeric integer (received "${trimmed}"). Use actual database IDs, not string keys.` 
    };
  }
  
  // Check if the entire string is a valid integer (not just starts with digits)
  if (String(parsed) !== trimmed && !/^-?\d+$/.test(trimmed)) {
    return { 
      value: null, 
      error: `${fieldName} must be a numeric integer (received "${trimmed}"). Use actual database IDs, not string keys.` 
    };
  }
  
  return { value: parsed, error: null };
}

/**
 * Parse optional integer ID - returns null if not provided, error if invalid format.
 */
export function parseOptionalIntId(value: string | undefined | null, fieldName: string): ParseIntResult {
  if (value === undefined || value === null || value.trim() === "") {
    return { value: null, error: null };
  }
  
  return parseIntId(value, fieldName);
}

// =============================================================================
// STORE ARTICLE SUMMARY DEFAULTS
// =============================================================================

export interface NormalizedArticle {
  url: string;
  title: string;
  summary: string;
  published_at: string | null;
  topics: string[];
  relevance_score: number;
  selection_reason: string;
  evidence_urls: string[];
}

export interface NormalizeArticleResult {
  article: NormalizedArticle;
  warnings: string[];
}

export interface NormalizeArticleValidation {
  isValid: boolean;
  errors: string[];
}

export function validateRequiredArticleFields(
  article: {
    topics?: string[];
    relevance_score?: number;
    selection_reason?: string;
  }
): NormalizeArticleValidation {
  const errors: string[] = [];
  
  if (!article.topics || article.topics.length === 0) {
    errors.push("topics is required (at least 1 topic)");
  } else if (article.topics.some(t => !t || t.length < 2)) {
    errors.push("each topic must be at least 2 characters");
  }
  
  if (article.relevance_score === undefined || article.relevance_score === null) {
    errors.push("relevance_score is required");
  } else if (article.relevance_score < 0.45) {
    errors.push(`relevance_score must be >= 0.45 (received ${article.relevance_score}). Only store relevant articles.`);
  } else if (article.relevance_score > 1) {
    errors.push(`relevance_score must be <= 1.0 (received ${article.relevance_score})`);
  }
  
  if (!article.selection_reason || article.selection_reason.trim().length < 20) {
    errors.push("selection_reason is required (at least 20 characters explaining why this article is relevant)");
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function normalizeArticleForStorage(
  article: {
    url: string;
    title: string;
    summary: string;
    published_at?: string;
    topics: string[];
    relevance_score: number;
    selection_reason: string;
    evidence_urls?: string[];
  }
): NormalizeArticleResult {
  const warnings: string[] = [];
  
  const { evidence_urls, warning: evidenceWarning } = normalizeEvidenceUrls(
    article.evidence_urls,
    article.url
  );
  
  if (evidenceWarning) {
    warnings.push(evidenceWarning);
  }
  
  let topics = article.topics;
  if (topics.length > 6) {
    warnings.push(`Trimmed topics from ${topics.length} to 6`);
    topics = topics.slice(0, 6);
  }
  
  const normalized: NormalizedArticle = {
    url: article.url,
    title: article.title,
    summary: article.summary,
    published_at: normalizeDate(article.published_at),
    topics,
    relevance_score: toFiniteNumberOrDefault(article.relevance_score, 0),
    selection_reason: article.selection_reason.trim(),
    evidence_urls,
  };
  
  return { article: normalized, warnings };
}

// =============================================================================
// REQUEST CONTEXT DEFAULTS
// =============================================================================

export interface NormalizedRequestContext {
  request_id: string;
  report_id: string;
  source_run_id: string | null;
}

export function normalizeRequestContext(
  context: {
    request_id?: string;
    report_id: string;
    source_run_id?: string;
  }
): NormalizedRequestContext {
  return {
    request_id: ensureRequestId(context.request_id),
    report_id: context.report_id,
    source_run_id: context.source_run_id || null,
  };
}
