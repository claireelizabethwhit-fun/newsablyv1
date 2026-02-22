# Newsably

## Overview

Newsably is a news intelligence platform designed for product managers, offering personalized industry insights, trend analysis, and curated news reports. It features a multi-step onboarding process to gather user preferences (industry, interests, role, geography) and then generates tailored intelligence reports with actionable insights and trending themes. The project aims to provide a robust, AI-powered solution for competitive intelligence and market awareness.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4, shadcn/ui (Radix UI)
- **Data Visualization**: Recharts
- **State Management**: React `useState` hooks

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API**: RESTful endpoints
- **Session Management**: `express-session` with cookie-based authentication
- **Security**: `bcrypt` for password hashing

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Migrations**: Drizzle Kit

### Database Schema Design
The schema supports multi-tenant news aggregation, including:
- User authentication and profiles with detailed preferences.
- Configurable news sources with industry and region mappings.
- Daily/weekly reports with article summaries and insights.
- Unified job queue for various AI agents (source_scrolling, daily_insight, weekly_insight).

### Onboarding UX Flow
A celebratory loading experience follows account creation, polling for initial content and then redirecting the user to their article summaries.

### AI Agents Architecture
The platform utilizes OpenAI-powered agents:
- **source_scrolling agent**: Scrapes news sources, fetches articles, and generates summaries.
- **daily_insight agent**: Produces daily key takeaways and executive summaries.
- **weekly_insight agent**: Generates comprehensive weekly analysis based on aggregated article summaries.
- Agents interact with OpenAI via an internal worker, using MCP tools for data fetching and output storage, with robust error handling and rate limit management.

### Job Queue System
A unified `jobs` table manages background tasks, triggered by:
- User onboarding or preference updates.
- Daily and weekly scheduled events.
- Features include job locking, retry mechanisms with exponential backoff, and heartbeat monitoring for long-running tasks. Source selection prioritizes industry and regional relevance.

### MCP Server Endpoint
An SSE endpoint (`/api/sse`) exposes tools for OpenAI Agent Builder integration, including:
- **Source Scrolling Tools**: `discover_source_endpoints`, `fetch_feed_items`, `fetch_article`, `store_article_summary`.
- **Insight Tools**: `fetch_report_article_summaries`, `upsert_report_output`.
- Implements safety guardrails for URL validation, domain restrictions, request timeouts, and data truncation to manage costs and ensure data integrity.

### Authentication
Session-based authentication using PostgreSQL for session storage. Password hashing with bcrypt. Password reset functionality uses single-use, time-limited tokens with email delivery via Resend.

### Mobile Readiness
Configured for iOS/Android builds using Capacitor, with mobile-optimized CSS and touch-friendly UI components.

### Key Design Patterns
- **Shared Types**: Consistent type definitions across frontend and backend.
- **Storage Interface**: Abstracted database operations.
- **Component Composition**: Reusable UI components.
- **Path Aliases**: Streamlined import paths.

## External Dependencies

### Database
- **PostgreSQL**: Primary database.
- **connect-pg-simple**: PostgreSQL session storage.

### UI Component Libraries
- **Radix UI**: Accessible UI primitives.
- **Lucide React**: Icon library.
- **Recharts**: Charting library.
- **Embla Carousel**: Carousel component.
- **cmdk**: Command palette component.

### Build & Development
- **Vite**: Build tool.
- **TypeScript**: Language.
- **Drizzle Kit**: Database migration tool.

### Mobile (Optional)
- **Capacitor**: Native mobile app wrapper.

### AI Services
- **OpenAI**: AI model provider for agents.

### Email Service
- **Resend**: Email delivery for password resets.