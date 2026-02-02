export const DEFAULTS = {
  TIMEOUT_MS: 10000,
  MAX_ITEMS: 50,
  MAX_ITEMS_IN_WINDOW: 40,
  MAX_ITEMS_IN_WINDOW_HARD_MAX: 50,
  MAX_REQUESTS_PER_TOOL_CALL: 5,
  MAX_REQUESTS_HARD_MAX: 10,
  MAX_CHARS: 5000,
  MAX_CHARS_HARD_MAX: 10000,
  MAX_CANDIDATES_PER_TYPE: 50,
  MAX_CANDIDATES_PER_TYPE_HARD_MAX: 100,
  MAX_DISCOVERED_URLS: 300,
  MAX_ARTICLES_TO_FETCH: 25,
  MAX_ARTICLES_TO_SUMMARIZE: 8,
};

export interface SafeFetchOptions {
  timeoutMs?: number;
  allowedDomains?: string[];
  checkRedirect?: boolean;
}

export interface SafeFetchResult {
  ok: boolean;
  status: number;
  text?: string;
  error?: string;
  finalUrl?: string;
}

export function extractDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function isDomainAllowed(url: string, allowedDomains: string[]): boolean {
  const domain = extractDomain(url);
  if (!domain) return false;
  
  // Extract domain from allowed entries (handles both full URLs and plain domains)
  const normalizedAllowed = allowedDomains.map(d => {
    const extracted = extractDomain(d);
    if (extracted) return extracted.toLowerCase();
    // Fall back to treating as plain domain name
    return d.replace(/^www\./, '').toLowerCase();
  });
  const normalizedDomain = domain.toLowerCase();
  
  return normalizedAllowed.some(allowed => 
    normalizedDomain === allowed || normalizedDomain.endsWith('.' + allowed)
  );
}

export async function safeFetch(url: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const {
    timeoutMs = DEFAULTS.TIMEOUT_MS,
    allowedDomains = [],
    checkRedirect = true,
  } = options;

  if (allowedDomains.length > 0 && !isDomainAllowed(url, allowedDomains)) {
    return {
      ok: false,
      status: 0,
      error: `URL domain not in allowed_domains: ${extractDomain(url)}`,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: checkRedirect ? 'follow' : 'manual',
      headers: {
        'User-Agent': 'Newsably/1.0 (News Aggregator)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    clearTimeout(timeout);

    const finalUrl = response.url;
    if (checkRedirect && allowedDomains.length > 0 && !isDomainAllowed(finalUrl, allowedDomains)) {
      return {
        ok: false,
        status: response.status,
        error: `Redirected to off-domain URL: ${extractDomain(finalUrl)}`,
        finalUrl,
      };
    }

    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      text,
      finalUrl,
    };
  } catch (error) {
    clearTimeout(timeout);
    if ((error as Error).name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        error: `Request timed out after ${timeoutMs}ms`,
      };
    }
    return {
      ok: false,
      status: 0,
      error: (error as Error).message,
    };
  }
}

export function normalizeDate(dateStr: string | Date | undefined | null): string | null {
  if (!dateStr) return null;
  
  try {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (isNaN(date.getTime())) return null;
    
    return date.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

export function isDateInWindow(dateStr: string | null, startDate: string, endDate: string): boolean {
  if (!dateStr) return false;
  return dateStr >= startDate && dateStr <= endDate;
}

export function getDefaultTimeWindow(): { start_date: string; end_date: string } {
  const now = new Date();
  const endDate = now.toISOString().split('T')[0];
  
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const startDate = sevenDaysAgo.toISOString().split('T')[0];
  
  return { start_date: startDate, end_date: endDate };
}

export class RequestCounter {
  private count = 0;
  private max: number;

  constructor(max: number = DEFAULTS.MAX_REQUESTS_PER_TOOL_CALL) {
    this.max = Math.min(max, DEFAULTS.MAX_REQUESTS_HARD_MAX);
  }

  canMakeRequest(): boolean {
    return this.count < this.max;
  }

  increment(): void {
    this.count++;
  }

  getCount(): number {
    return this.count;
  }

  getRemaining(): number {
    return Math.max(0, this.max - this.count);
  }
}

export function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '...';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
