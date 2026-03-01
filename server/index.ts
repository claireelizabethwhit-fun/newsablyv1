// Preload iconv-lite encodings before express loads body-parser
// This fixes "Cannot find module '../encodings'" in production
import iconv from "iconv-lite";
iconv.encodingExists("utf8");

import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic } from "./vite";
import { startWorker, enqueueDailyJobs } from "./job-worker";
import { startInsightWorker } from "./insight-worker";
import { storage } from "./storage";

const app = express();

// PostgreSQL session store setup
const PgSession = connectPgSimple(session);
const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Trust proxy - required for secure cookies behind Replit's reverse proxy
// This must be set before session middleware
app.set('trust proxy', 1);

app.use(cors({
  origin: true,
  credentials: true
}));

// Skip JSON parsing for MCP messages endpoint - the MCP SDK needs raw body stream
app.use((req, res, next) => {
  if (req.path === '/api/messages') {
    return next();
  }
  express.json()(req, res, next);
});

app.use(express.urlencoded({ extended: false }));

// Session configuration - works behind Replit's reverse proxy
const isProduction = process.env.NODE_ENV === 'production';
app.use(session({
  store: new PgSession({
    pool: pgPool,
    tableName: 'user_sessions',
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET || 'newsably-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  proxy: true,
  cookie: {
    secure: isProduction,
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      console.log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Error handling middleware
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });

  // Setup Vite for development or serve static files for production
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
  }, () => {
    console.log(`Server running on port ${port}`);
    
    // Start the job queue workers
    startWorker();
    startInsightWorker();

    // On startup, check if daily jobs need to be enqueued (catches missed days)
    setTimeout(async () => {
      try {
        console.log('[SCHEDULER] Startup check: ensuring daily jobs are enqueued...');
        const count = await enqueueDailyJobs();
        if (count > 0) {
          console.log(`[SCHEDULER] Startup: enqueued ${count} daily jobs`);
        }
        const cleanup = await storage.cleanupOldReports(10, 90);
        if (cleanup.dailyDeleted > 0 || cleanup.weeklyDeleted > 0) {
          console.log(`[CLEANUP] Startup: deleted ${cleanup.dailyDeleted} daily reports (>10d) and ${cleanup.weeklyDeleted} weekly reports (>90d)`);
        }
      } catch (error) {
        console.error('[SCHEDULER] Startup daily job check failed:', error);
      }
    }, 10_000); // Wait 10 seconds after startup for DB connections to stabilize

    // Periodic check every 30 minutes to ensure daily jobs are running
    setInterval(async () => {
      try {
        console.log('[SCHEDULER] Periodic check: ensuring daily jobs are enqueued...');
        const count = await enqueueDailyJobs();
        if (count > 0) {
          console.log(`[SCHEDULER] Periodic: enqueued ${count} daily jobs`);
        }
        const cleanup = await storage.cleanupOldReports(10, 90);
        if (cleanup.dailyDeleted > 0 || cleanup.weeklyDeleted > 0) {
          console.log(`[CLEANUP] Periodic: deleted ${cleanup.dailyDeleted} daily reports (>10d) and ${cleanup.weeklyDeleted} weekly reports (>90d)`);
        }
      } catch (error) {
        console.error('[SCHEDULER] Periodic daily job check failed:', error);
      }
    }, 30 * 60 * 1000); // Every 30 minutes
  });
})();
