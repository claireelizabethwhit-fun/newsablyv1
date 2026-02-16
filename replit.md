# Newsably

## Overview

Newsably is a news intelligence platform designed for product managers. It provides personalized industry insights, trend analysis, and curated news reports based on user preferences. The application features a multi-step onboarding flow to capture user industry, interests, role level, and geography, then generates tailored intelligence reports with insights, trending themes, and actionable metrics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with SWC for fast compilation
- **Styling**: Tailwind CSS v4 with custom design tokens
- **Component Library**: shadcn/ui (Radix UI primitives with custom styling)
- **Charts**: Recharts for data visualization
- **State Management**: React useState hooks (local component state)
- **Routing**: Currently single-page with conditional rendering based on app state

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints under `/api/*` prefix
- **Session Management**: express-session with cookie-based authentication
- **Password Security**: bcrypt for password hashing

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with type-safe schema definitions
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit for database migrations (`./migrations` directory)

### Database Schema Design
The schema follows a multi-tenant news aggregation pattern:
- **Users & Profiles**: Authentication with separate profile preferences (industry, role, geography, subtopics)
- **Sources**: Configurable news source configuration with RSS/sitemap URLs
- **Source-Industry Mappings**: Maps sources to industries with anchor/specialist status
- **Source-Region Mappings**: Maps sources to geographic regions (e.g., Europe, Global, APAC)
- **Reports**: User reports with `report_type` ('daily'/'weekly'), article summaries, time windows. Daily reports auto-deleted after 10 days, weekly after 90 days.
- **Jobs**: Unified job queue for all agent types (source_scrolling, daily_insight, weekly_insight, insight) with `agent_type` field
- **Source Runs**: Per-source scraping runs, now reference `reports.id` directly
- **Article Summaries**: Agent output, reference `reports.id` and `source_runs.id` (no run_id)
- **Report Outputs**: Insight agent output, reference `reports.id` directly (no report_run_id)

### Onboarding UX Flow
After account creation, the app shows a celebratory loading experience:
1. **Progress bar screen** - Shows rotating insights while polling `/api/onboarding/article-count`
2. **Polling** - Checks every 2 seconds until at least 3 articles are summarized
3. **"You've got news!" notification** - NewsyExcited mascot floats in with celebration animation
4. **Auto-redirect** - After 2.5 seconds, navigates directly to article summaries view

**Key Files:**
- `src/components/LoadingScreen.tsx` - Polling logic and notification display
- `src/components/NewsyMascot.tsx` - NewsyExcited SVG mascot component
- `GET /api/onboarding/article-count` - Returns article count for latest report

### AI Agents Architecture
The app uses OpenAI-powered agents with a dual daily/weekly system:
- **source_scrolling agent**: Scrapes configured news sources (RSS/sitemaps), fetches articles, and generates summaries. Uses 24-hour time window. Outputs to `article_summaries` table.
- **daily_insight agent**: Generates lightweight daily insights (key takeaways + executive summary, watchedChanges optional). Triggered after every source scrolling run.
  - **Workflow**: `wf_698c4a5ba6508190ae1aa16a93b09bf708759d69f4efee45`
- **weekly_insight agent**: Generates comprehensive weekly analysis (key takeaways + executive summary + watchedChanges required). Only triggered on Mondays. Pulls article summaries across all daily reports for the past 7 days.
- **insight agent** (legacy): Kept for backward compatibility with existing queued jobs.
- **Worker**: `server/insight-worker.ts` polls unified `jobs` queue for `agent_type` in ('daily_insight', 'weekly_insight', 'insight')
  - **API**: OpenAI Responses API with MCP remote tools
  - **MCP Tools**: Calls `fetch_report_article_summaries` then `upsert_report_output`
  - **Model**: gpt-4o generates executive summary, key takeaways, and watched changes
  - **Verification**: Worker confirms report output stored before marking job completed
  - **Rate Limit Handling**: Exponential backoff with jitter for 429 errors (base=2s, max=30s, jitter=0-1s, max_retries=5)
  - **Trigger Delay**: 45 second delay after source scrolling completes before enqueueing insight job (to avoid OpenAI rate limits)

### Job Queue System
The app uses a unified background job queue (`jobs` table) to trigger both source_scrolling and insight agents:

**Triggers:**
1. **Onboarding** (priority 1): Automatically enqueued when user completes account setup
2. **Preferences Update** (priority 2): Automatically enqueued when user updates profile preferences
3. **Weekly** (priority 3): Scheduled via `POST /api/jobs/schedule-weekly` (protected by TOOL_SECRET)

**Unified Job Table:** `jobs`
- **agent_type**: Distinguishes 'source_scrolling' vs 'insight' jobs
- **parent_job_id**: Links insight jobs to their triggering source_scrolling jobs
- **Locking**: `locked_at`, `locked_by` columns prevent duplicate processing
- **Daily Limit**: Users can run up to 3 `preferences_update` jobs per day; frontend shows warning after first run and blocks at limit
- **Retry**: `max_attempts` (default 3), `next_retry_at` with exponential backoff
- **Heartbeat**: `heartbeat_at` column updated during long runs; stuck jobs (>5 min) auto-reset
- **Source results**: JSON column tracks per-source success/failure
- **report_id**: Direct reference to reports table (no intermediate report_runs)

**Worker Logic:**
- Source scrolling worker (`job-worker.ts`): Polls for `agent_type='source_scrolling'` jobs every 10 seconds
- Insight worker (`insight-worker.ts`): Polls for `agent_type='insight'` jobs every 10 seconds
- Semaphore limits concurrent OpenAI API calls to 10 globally
- **Source Selection**: Combines industry sources (7) + region sources (up to 4) = up to 11 sources per run
  - Industry sources: 3 anchors + 4 specialty from `source_industry_mappings`
  - Region sources: From `source_region_mappings` based on user's geography
  - Deduplication: Sources appearing in both mappings (e.g., Sifted for Fintech + Europe) are processed once
- Success criteria: ≥4 sources must complete for job to succeed
- Status: `completed` (all sources), `completed_with_errors` (4+ but not all), `failed` (<4)

**Agent Payload Schema (sent to OpenAI workflow):**
```json
{
  "schema_version": "v1",
  "request_context": { "request_id", "report_id", "source_run_id" },
  "source": { "name", "homepage_url", "allowed_domains", "seed_rss_urls", "seed_sitemap_urls" },
  "time_window": { "start_date", "end_date" },
  "profile": { "subtopics", "industry_definition", "exclusions" },
  "constraints": { "max_discovered_urls", "max_articles_to_fetch", "max_articles_to_summarize", "max_article_chars" }
}
```

**Environment Variables:**
- `SOURCE_SCROLLING_WORKFLOW_ID`: OpenAI workflow ID (default: `wf_6968f81ddfe08190944fe4fe4dee1a1d02954009604f5688`)
- `OPENAI_API_KEY`: Required for calling OpenAI API

**Files:**
- `server/job-worker.ts`: Worker implementation with semaphore, payload builder, OpenAI integration
- `server/storage.ts`: Job queue storage methods (enqueueJob, claimJobs, completeJob, failJob, cleanupStuckJobs)

### MCP Server Endpoint
The app exposes tools via the Model Context Protocol (MCP) for OpenAI Agent Builder integration:
- **Endpoint**: `GET /api/sse` (SSE transport)
- **Authentication**: Bearer token via `TOOL_SECRET` environment variable
- **Connection URL**: `https://<your-repl>.replit.app/api/sse`
- **Available Tools (Phase 1 - Source Scrolling Agent)**:
  - `discover_source_endpoints` - Discover RSS/Atom feeds and sitemaps from homepage URL. Required: homepage_url, allowed_domains.
  - `fetch_feed_items` - Parse RSS/Atom feeds with time window filtering (7-day default). Required: feed_url, allowed_domains.
  - `fetch_article` - Extract article content (title, published date, text). Required: url, allowed_domains.
  - `store_article_summary` - Store ONE article summary to database. Required: report_id, source.name, article.url, article.title, article.summary, article.topics (1-6), article.relevance_score (0.3-1.0), article.selection_reason (20-200 chars). Articles with relevance_score < 0.3 are REJECTED. Optional: source_run_id.
  - `list_article_summaries` - List stored summaries for a report. Required: report_id. Optional: source_run_id.
- **Available Tools (Insight Agent)**:
  - `fetch_report_article_summaries` - Fetch top article summaries for a report. Required: report_id. Optional: max_items (1-500, default 18). Returns summaries ordered by relevance_score DESC, then published_at DESC. Response fields: id, source_name, summary, published_at.
  - `upsert_report_output` - Upsert (insert or update) Insight Agent final output. Required: schema_version, request_context.reportId, output object. Validates strict string lengths and array sizes. Returns { data: { id } } on success.
- **Available Tools (Phase 2 - Placeholder)**:
  - `fetch_sitemap_urls` - Fetch URLs from sitemaps
  - `discover_homepage_articles` - Discover articles from homepage
  - `fetch_articles_batch` - Batch fetch multiple articles
- **Implementation**: `server/mcp-server.ts`, `server/tool-handlers.ts`, `server/tool-utils.ts`, `server/contracts/`
- **Contracts Layer** (`server/contracts/`): Single source of truth for Zod schemas and normalization
  - `tool-schemas.ts` - Shared Zod schemas for all tools
  - `defaults.ts` - Server-side default values and normalization helpers
- **Schema Pattern**: "Minimal Required + Server Defaults"
  - Only require what agent truly cannot infer
  - Server fills all optional fields with sensible defaults
  - Reduces agent failures while maintaining data integrity
- **Safety Guardrails**:
  - `allowed_domains` - Validates URLs against allowed domain list, rejects off-domain URLs and redirects
  - `timeout_ms` - Request timeout with AbortController (default 10s)
  - `max_items_in_window` - Caps returned feed items (default 40, max 50)
  - `max_requests_per_tool_call` - Limits HTTP requests per call (default 5, max 10)
  - `max_chars` - Truncates extracted article text (default 5000, max 10000)
  - `max_candidates_per_type` - Caps discovered feeds/sitemaps per type (default 50, max 100)
- **Boilerplate Stripping** (fetch_article):
  - DOM-level removal: newsletter blocks, subscription forms, related/recommended content, promo sections
  - Text-level filtering: regex patterns for subscribe prompts, share buttons, bylines, tags
- **Bad URL Detection** (fetch_article):
  - Rejects non-article paths: /tag/, /category/, /author/, /page/, /search/, /topics/, /archive/
  - Rejects media files: .jpg, .pdf, .mp4, etc.
- **URL Validation** (fetch_feed_items):
  - Trims whitespace from URLs
  - Validates URL format before processing
- **Cost Management Constraints** (defined in DEFAULTS):
  - `MAX_DISCOVERED_URLS: 300` - Global cap for URL discovery
  - `MAX_ARTICLES_TO_FETCH: 25` - Maximum articles to fetch per run
  - `MAX_ARTICLES_TO_SUMMARIZE: 8` - Maximum articles to summarize per run

### WhatsChanged Card Data Structure
The WhatsChangedCard component handles both legacy string arrays and structured WatchedChangeItem data:
- **Structured format**: `{ whatChanged: string[], whyItMatters: string[], recommendedActions: string[] }`
- **Legacy format**: `string[]` (backwards compatible)
- Component auto-detects format and renders appropriate sections

### Authentication
- Session-based authentication using express-session
- **Session storage**: PostgreSQL via connect-pg-simple (table: `user_sessions`, auto-created)
- Password hashing with bcrypt (10 salt rounds)
- Protected routes use `isAuthenticated` middleware
- Sessions persist across server restarts
- **Password Reset**: Email-based password recovery via Resend
  - Tokens stored as SHA-256 hashes in `password_reset_tokens` table
  - Single-use tokens with 1-hour expiration
  - Generic response to prevent account enumeration

### Mobile Readiness
- Capacitor configuration included for iOS/Android builds
- Mobile-optimized CSS with safe area support
- Touch-friendly UI components (minimum 44x44px touch targets)

### Key Design Patterns
- **Shared Types**: Schema types exported from `shared/schema.ts` for frontend/backend type consistency
- **Storage Interface**: `IStorage` interface abstracts database operations for testability
- **Component Composition**: UI built from small, reusable shadcn/ui components
- **Path Aliases**: `@/*` for src, `@shared/*` for shared code, `@assets/*` for attached assets

## External Dependencies

### Database
- **PostgreSQL**: Primary database (connection via `DATABASE_URL` environment variable)
- **connect-pg-simple**: Session storage in PostgreSQL

### UI Component Libraries
- **Radix UI**: Full suite of accessible primitives (dialog, dropdown, tabs, etc.)
- **Lucide React**: Icon library
- **Recharts**: Charting library for data visualization
- **Embla Carousel**: Carousel component
- **cmdk**: Command palette component

### Build & Development
- **Vite**: Development server and build tool
- **TypeScript**: Type checking across frontend and backend
- **Drizzle Kit**: Database migration tooling

### Mobile (Optional)
- **Capacitor**: Native mobile app wrapper for iOS/Android deployment