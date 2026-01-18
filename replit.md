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
- **Reports**: User-requested reports with associated runs and article summaries
- **Agent/Tool Calls**: Audit logging for AI agent operations

### AI Agents Architecture
The app uses two OpenAI-powered agents:
- **source_scrolling agent**: Scrapes configured news sources (RSS/sitemaps), fetches articles, and generates summaries. Outputs to `article_summaries` table.
- **insight agent**: Takes article summaries and generates personalized insights, trends, and reports based on user preferences. Outputs to `report_outputs` table.

### MCP Server Endpoint
The app exposes tools via the Model Context Protocol (MCP) for OpenAI Agent Builder integration:
- **Endpoint**: `GET /api/sse` (SSE transport)
- **Authentication**: Bearer token via `TOOL_SECRET` environment variable
- **Connection URL**: `https://<your-repl>.replit.app/api/sse`
- **Available Tools (Phase 1 - Implemented)**:
  - `discover_source_endpoints` - Discover RSS/Atom feeds and sitemaps from homepage URL. Required: homepage_url, allowed_domains.
  - `fetch_feed_items` - Parse RSS/Atom feeds with time window filtering (7-day default). Required: feed_url, allowed_domains.
  - `fetch_article` - Extract article content (title, published date, text). Required: url, allowed_domains.
  - `store_article_summary` - Store ONE article summary to database. Required: report_id, run_id, source.name, article.url, article.title, article.summary. Optional fields have server defaults.
  - `list_article_summaries` - List stored summaries for a report/run. Required: report_id, run_id.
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

### Authentication
- Session-based authentication using express-session
- Password hashing with bcrypt (10 salt rounds)
- Protected routes use `isAuthenticated` middleware
- Session stored server-side with secure cookie settings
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