import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { storage, type JobTriggerType } from "./storage";
import { isAuthenticated, getCurrentUserId, toolAuth } from "./auth";
import toolsRouter from "./tools-router";
import { runReportOrchestration } from "./orchestration";
import { sendPasswordResetEmail } from "./email";
import { createMcpServer, SSEServerTransport } from "./mcp-server";
import { startWorker, enqueueDailyJobs } from "./job-worker";
import { pool } from "./db";

// Helper to enqueue source_scrolling job without blocking the request
async function enqueueJobAsync(userId: number, triggerType: JobTriggerType): Promise<void> {
  try {
    const job = await storage.enqueueJob(userId, 'source_scrolling', triggerType);
    if (job) {
      console.log(`[JOB QUEUE] Enqueued ${triggerType} job ${job.id} for user ${userId}`);
    } else {
      console.log(`[JOB QUEUE] Skipped ${triggerType} job for user ${userId} (daily limit reached or duplicate)`);
    }
  } catch (error) {
    console.error(`[JOB QUEUE] Failed to enqueue ${triggerType} job for user ${userId}:`, error);
  }
}

const SALT_ROUNDS = 10;

// Store active MCP transports and servers by sessionId
const mcpTransports = new Map<string, SSEServerTransport>();
const mcpServers = new Map<string, ReturnType<typeof createMcpServer>>();

// Grace period for session cleanup (5 seconds) to handle late messages
const SESSION_CLEANUP_DELAY = 5000;

export async function registerRoutes(app: Express): Promise<Server> {
  // ============ Tools Router (Protected by TOOL_SECRET) ============
  app.use("/api/tools", toolsRouter);

  // ============ MCP SSE Endpoint (Protected by TOOL_SECRET) ============
  // Connection URL for OpenAI Agent Builder: https://<your-repl>.replit.app/api/sse
  // Set Authorization header to: Bearer <TOOL_SECRET>
  app.get("/api/sse", async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const toolSecret = process.env.TOOL_SECRET;

    if (!toolSecret) {
      console.error("[MCP] TOOL_SECRET environment variable is not set");
      return res.status(500).json({ error: "server configuration error" });
    }

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[MCP] SSE connection rejected: missing or invalid Authorization header");
      return res.status(401).json({ error: "unauthorized" });
    }

    const token = authHeader.substring(7);
    if (token !== toolSecret) {
      console.log("[MCP] SSE connection rejected: invalid token");
      return res.status(401).json({ error: "unauthorized" });
    }

    console.log("[MCP] SSE connection established from:", req.ip || req.connection.remoteAddress);

    const server = createMcpServer();
    const transport = new SSEServerTransport("/api/messages", res);
    
    // Store transport and server by sessionId for message routing
    const sessionId = transport.sessionId;
    mcpTransports.set(sessionId, transport);
    mcpServers.set(sessionId, server);
    console.log("[MCP] Session created:", sessionId);
    console.log("[MCP] Active sessions:", Array.from(mcpTransports.keys()));
    
    await server.connect(transport);

    req.on("close", () => {
      console.log("[MCP] SSE connection closed, sessionId:", sessionId);
      // Add grace period before cleanup to allow for any pending messages
      setTimeout(() => {
        if (mcpTransports.has(sessionId)) {
          console.log("[MCP] Cleaning up session after grace period:", sessionId);
          mcpTransports.delete(sessionId);
          mcpServers.delete(sessionId);
        }
      }, SESSION_CLEANUP_DELAY);
    });
  });

  // MCP messages handler - shared logic for message routing
  const handleMcpMessage = async (req: Request, res: Response) => {
    // Always return JSON content type
    res.setHeader('Content-Type', 'application/json');
    
    const authHeader = req.headers.authorization;
    const toolSecret = process.env.TOOL_SECRET;

    console.log("[MCP] Message request received:", req.method, req.url);

    if (!toolSecret || !authHeader || !authHeader.startsWith("Bearer ") || authHeader.substring(7) !== toolSecret) {
      console.log("[MCP] Message request rejected: invalid authorization");
      return res.status(401).json({ error: "unauthorized" });
    }

    const sessionId = req.query.sessionId as string;
    if (!sessionId) {
      console.log("[MCP] Message request missing sessionId");
      return res.status(400).json({ error: "missing sessionId" });
    }

    console.log("[MCP] Looking up session:", sessionId);
    console.log("[MCP] Active sessions:", Array.from(mcpTransports.keys()));

    const transport = mcpTransports.get(sessionId);
    if (!transport) {
      console.log("[MCP] Session expired or not found:", sessionId);
      return res.status(410).json({ error: "session expired or not found", sessionId });
    }

    console.log("[MCP] Routing message to transport, sessionId:", sessionId);
    try {
      await transport.handlePostMessage(req, res);
      console.log("[MCP] Message handled successfully");
    } catch (error) {
      console.error("[MCP] Error handling message:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "internal server error", details: String(error) });
      }
    }
  };

  // Support both POST and GET for /api/messages (MCP SSE transport)
  app.post("/api/messages", handleMcpMessage);
  app.get("/api/messages", handleMcpMessage);

  // ============ User Profile Routes (Protected) ============
  
  // Get current user's profile
  app.get("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const profile = await storage.getUserProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Update current user's profile
  app.put("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { name, industry, industryDefinition, roleLevel, geography, subtopics, exclusions, preferences } = req.body;
      
      const existingProfile = await storage.getUserProfile(userId);
      
      if (existingProfile) {
        const updated = await storage.updateUserProfile(userId, {
          name,
          industry,
          industryDefinition,
          roleLevel,
          geography,
          subtopics,
          exclusions,
          preferences,
        });
        
        // Trigger source scrolling agent job for preferences update (async, don't block response)
        // Only trigger if user has completed onboarding (has industry set)
        if (updated?.industry) {
          enqueueJobAsync(userId, 'preferences_update');
        }
        
        res.json(updated);
      } else {
        const created = await storage.createUserProfile({
          userId,
          name,
          industry,
          industryDefinition,
          roleLevel,
          geography,
          subtopics,
          exclusions,
          preferences,
        });
        res.status(201).json(created);
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      res.status(500).json({ message: "Failed to save profile" });
    }
  });

  // Patch current user's profile
  app.patch("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const updates = req.body;
      const updated = await storage.updateUserProfile(userId, updates);
      if (!updated) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      // Trigger source scrolling agent job for preferences update (async, don't block response)
      // Only trigger if user has completed onboarding (has industry set)
      if (updated.industry) {
        enqueueJobAsync(userId, 'preferences_update');
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // ============ Sources Routes ============
  
  // Get all active sources
  app.get("/api/sources", async (req, res) => {
    try {
      const sources = await storage.getActiveSources();
      res.json(sources);
    } catch (error) {
      console.error("Error fetching sources:", error);
      res.status(500).json({ message: "Failed to fetch sources" });
    }
  });

  // Create a new source
  app.post("/api/sources", async (req, res) => {
    try {
      const source = await storage.createSource(req.body);
      res.status(201).json(source);
    } catch (error) {
      console.error("Error creating source:", error);
      res.status(500).json({ message: "Failed to create source" });
    }
  });

  // ============ Reports Routes (Protected) ============
  
  // Get current user's reports
  app.get("/api/reports", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportType = req.query.type as string | undefined;
      const reports = await storage.getReportsByUser(userId, reportType);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  // Get current user's reports with output data (for Previous Reports view)
  app.get("/api/reports/with-outputs", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportType = req.query.type as string | undefined;
      const reports = await storage.getReportsByUser(userId, reportType);
      
      const reportsWithOutputs = await Promise.all(
        reports.map(async (report) => {
          const output = await storage.getReportOutput(report.id);
          let articleSummaryCount: number;
          if (report.reportType === 'weekly' && report.timeWindowStart && report.timeWindowEnd) {
            const weekSummaries = await storage.getArticleSummariesForUserTimeWindow(
              userId,
              new Date(report.timeWindowStart),
              new Date(report.timeWindowEnd),
              18
            );
            articleSummaryCount = weekSummaries.length;
          } else {
            articleSummaryCount = await storage.getArticleSummaryCountByReport(report.id);
          }
          const hasOutputs = !!output?.executiveSummary || (output?.keyTakeaways?.length ?? 0) > 0;
          const hasSummariesOnly = !hasOutputs && articleSummaryCount > 0;
          
          return {
            id: report.id,
            reportType: report.reportType,
            createdAt: output?.createdAt || report.createdAt,
            executiveSummary: output?.executiveSummary || null,
            keyTakeaways: output?.keyTakeaways || [],
            watchedChanges: output?.watchedChanges || [],
            status: report.status,
            hasOutputs,
            hasSummariesOnly,
            articleSummaryCount,
          };
        })
      );
      
      // Filter to only show reports that have outputs OR have article summaries (processing)
      const filteredReports = reportsWithOutputs.filter(r => r.hasOutputs || r.hasSummariesOnly);
      
      // Sort by createdAt descending (most recent first)
      filteredReports.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      res.json(filteredReports);
    } catch (error) {
      console.error("Error fetching reports with outputs:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  // Get article count for user's latest report (for onboarding polling)
  app.get("/api/onboarding/article-count", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reports = await storage.getReportsByUser(userId);
      if (reports.length === 0) {
        return res.json({ count: 0, reportId: null });
      }
      
      // Get latest report
      const latestReport = reports[0];
      const count = await storage.getArticleSummaryCountByReport(latestReport.id);
      
      res.json({ count, reportId: latestReport.id });
    } catch (error) {
      console.error("Error fetching article count:", error);
      res.status(500).json({ message: "Failed to fetch article count" });
    }
  });

  // Get single report (only if owned by current user)
  app.get("/api/report/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const id = parseInt(req.params.id as string);
      const report = await storage.getReport(id);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      // Check that the report belongs to the current user
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ message: "Failed to fetch report" });
    }
  });

  // ============ Report Output Routes ============
  
  // Get report output (final rendered report) - now uses reportId directly
  app.get("/api/report-output/:reportId", async (req, res) => {
    try {
      const reportId = parseInt(req.params.reportId);
      const output = await storage.getReportOutput(reportId);
      if (!output) {
        return res.status(404).json({ message: "Report output not found" });
      }
      res.json(output);
    } catch (error) {
      console.error("Error fetching report output:", error);
      res.status(500).json({ message: "Failed to fetch report output" });
    }
  });

  // ============ Article Summaries Routes ============
  
  // Get article summaries for a specific report with source progress (Protected)
  app.get("/api/reports/:reportId/summaries", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportId = parseInt(String(req.params.reportId));
      const topicFilter = req.query.topic as string | undefined;
      const report = await storage.getReport(reportId);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const topicFilterStr = typeof topicFilter === 'string' ? topicFilter : undefined;
      
      let summaries;
      if (report.reportType === 'weekly' && report.timeWindowStart && report.timeWindowEnd) {
        const allSummaries = await storage.getArticleSummariesForUserTimeWindow(
          userId,
          new Date(report.timeWindowStart),
          new Date(report.timeWindowEnd),
          18
        );
        if (topicFilterStr) {
          const normalizedFilter = topicFilterStr.trim().toLowerCase();
          summaries = allSummaries.filter(s =>
            s.topics && s.topics.some(t => t.trim().toLowerCase() === normalizedFilter)
          );
        } else {
          summaries = allSummaries;
        }
      } else {
        summaries = await storage.getArticleSummariesByReport(reportId, topicFilterStr, 20);
      }
      
      if (report.reportType === 'weekly') {
        res.json({
          summaries,
          progress: { completed: 0, total: 0, sources: [] },
          reportStatus: 'completed'
        });
      } else {
        const sourceRuns = await storage.getSourceRunsByReport(reportId);
        const completedSources = sourceRuns.filter((sr: any) => sr.status === "ok" || sr.status === "completed" || sr.status === "failed");
        
        const sourceProgress = {
          completed: completedSources.length,
          total: sourceRuns.length,
          sources: await Promise.all(sourceRuns.map(async (sr: any) => {
            const source = await storage.getSource(sr.sourceId);
            const srSummaries = await storage.getArticleSummariesBySourceRun(sr.id);
            return {
              name: source?.name || "Unknown",
              status: sr.status || "queued",
              articleCount: srSummaries.length
            };
          }))
        };
        
        res.json({
          summaries,
          progress: sourceProgress,
          reportStatus: report.status
        });
      }
    } catch (error) {
      console.error("Error fetching summaries:", error);
      res.status(500).json({ message: "Failed to fetch summaries" });
    }
  });

  // Get topic frequencies for a specific report (Protected)
  app.get("/api/reports/:reportId/topics", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportId = parseInt(req.params.reportId);
      const report = await storage.getReport(reportId);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const topics = await storage.getTopicFrequenciesByReport(reportId);
      res.json(topics);
    } catch (error) {
      console.error("Error fetching topics:", error);
      res.status(500).json({ message: "Failed to fetch topics" });
    }
  });
  
  // Get article summaries for a report (legacy endpoint - now uses reportId)
  app.get("/api/summaries/:reportId", async (req, res) => {
    try {
      const reportId = parseInt(req.params.reportId);
      const summaries = await storage.getArticleSummariesByReport(reportId);
      res.json(summaries);
    } catch (error) {
      console.error("Error fetching summaries:", error);
      res.status(500).json({ message: "Failed to fetch summaries" });
    }
  });

  // Get report insights/output for a specific report (Protected)
  app.get("/api/reports/:reportId/insights", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportId = parseInt(req.params.reportId);
      const report = await storage.getReport(reportId);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const output = await storage.getReportOutput(reportId);
      if (!output) {
        return res.status(404).json({ message: "No insights available for this report" });
      }
      
      res.json(output);
    } catch (error) {
      console.error("Error fetching report insights:", error);
      res.status(500).json({ message: "Failed to fetch report insights" });
    }
  });

  // Get insight job status for a specific report (Protected)
  app.get("/api/reports/:reportId/insight-status", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const reportId = parseInt(req.params.reportId as string);
      const report = await storage.getReport(reportId);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      if (report.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const dailyInsightJob = await storage.getLatestJobForReport(reportId, 'daily_insight');
      const weeklyInsightJob = await storage.getLatestJobForReport(reportId, 'weekly_insight');
      const insightJob = dailyInsightJob || weeklyInsightJob;
      
      if (!insightJob) {
        return res.json({ 
          status: "not_started",
          message: "Insight generation has not started yet"
        });
      }
      
      const output = insightJob.status === 'completed' 
        ? await storage.getReportOutput(reportId)
        : null;
      
      res.json({
        status: insightJob.status,
        jobId: insightJob.id,
        startedAt: insightJob.startedAt,
        finishedAt: insightJob.finishedAt,
        error: insightJob.lastError,
        hasOutput: !!output,
      });
    } catch (error) {
      console.error("Error fetching insight status:", error);
      res.status(500).json({ message: "Failed to fetch insight status" });
    }
  });

  // ============ Auth Routes (simple for now) ============
  
  // Register user
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      
      // Hash password with bcrypt
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      
      const user = await storage.createUser({
        email,
        passwordHash,
      });
      
      // Save user ID to session
      req.session.userId = user.id;
      
      res.status(201).json({ id: user.id, email: user.email });
    } catch (error) {
      console.error("Error registering user:", error);
      res.status(500).json({ message: "Failed to register user" });
    }
  });

  // Login user
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      
      const user = await storage.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Compare hashed passwords securely with bcrypt
      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      await storage.updateUserLastLogin(user.id);
      
      // Save user ID to session
      req.session.userId = user.id;
      
      res.json({ id: user.id, email: user.email });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });

  // Logout user
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Get current user
  app.get("/api/auth/me", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const profile = await storage.getUserProfile(userId);
      
      res.json({ 
        id: user.id, 
        email: user.email,
        profile: profile || null
      });
    } catch (error) {
      console.error("Error getting current user:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Update email
  app.patch("/api/auth/email", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { newEmail, currentPassword } = req.body;
      
      if (!newEmail || !currentPassword) {
        return res.status(400).json({ message: "New email and current password are required" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || !user.passwordHash) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      
      const existingUser = await storage.getUserByEmail(newEmail);
      if (existingUser && existingUser.id !== userId) {
        return res.status(400).json({ message: "Email already in use" });
      }
      
      await storage.updateUserEmail(userId, newEmail);
      
      res.json({ message: "Email updated successfully", email: newEmail });
    } catch (error) {
      console.error("Error updating email:", error);
      res.status(500).json({ message: "Failed to update email" });
    }
  });

  // Update password
  app.patch("/api/auth/password", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || !user.passwordHash) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await storage.updateUserPassword(userId, newPasswordHash);
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error updating password:", error);
      res.status(500).json({ message: "Failed to update password" });
    }
  });

  // Delete account - permanently delete user and all associated data
  app.delete("/api/account", isAuthenticated, async (req, res) => {
    const requestId = crypto.randomBytes(4).toString('hex');
    
    try {
      const userId = getCurrentUserId(req);
      
      console.log(`[DELETE-ACCOUNT ${requestId}] Delete request received`, {
        timestamp: new Date().toISOString(),
        userId,
        ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        userAgent: req.headers['user-agent']?.substring(0, 100) || 'none',
      });
      
      if (!userId) {
        console.log(`[DELETE-ACCOUNT ${requestId}] No userId found - not authenticated`);
        return res.status(401).json({ message: "Not authenticated" });
      }

      console.log(`[DELETE-ACCOUNT ${requestId}] Starting account deletion for userId: ${userId}`);
      await storage.deleteUserAccount(userId);
      console.log(`[DELETE-ACCOUNT ${requestId}] Account data deleted successfully`);

      // Destroy session
      req.session.destroy((err) => {
        if (err) {
          console.error(`[DELETE-ACCOUNT ${requestId}] Error destroying session:`, err);
        } else {
          console.log(`[DELETE-ACCOUNT ${requestId}] Session destroyed`);
        }
        res.clearCookie('connect.sid');
        console.log(`[DELETE-ACCOUNT ${requestId}] Cookie cleared, sending response`);
        res.json({ message: "Account deleted successfully" });
      });
    } catch (error) {
      console.error(`[DELETE-ACCOUNT ${requestId}] Error deleting account:`, error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Forgot password - request reset email
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      const user = await storage.getUserByEmail(email);
      
      if (user) {
        await storage.invalidateUserPasswordResetTokens(user.id);
        
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        
        await storage.createPasswordResetToken({
          userId: user.id,
          tokenHash,
          expiresAt,
        });
        
        const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
        const host = req.get('host') || 'localhost:5000';
        const baseUrl = `${protocol}://${host}`;
        
        const emailResult = await sendPasswordResetEmail(email, rawToken, baseUrl);
        if (!emailResult.success) {
          console.error('Failed to send password reset email:', emailResult.error);
        }
      }
      
      res.json({ message: "If an account exists with that email, you will receive a password reset link." });
    } catch (error) {
      console.error("Error requesting password reset:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  // Validate reset token (GET) - called when page loads to check token validity
  // This prevents email scanners from triggering the actual reset
  app.get("/api/auth/validate-reset-token", async (req, res) => {
    try {
      const token = req.query.token as string;
      const requestId = crypto.randomBytes(4).toString('hex');
      
      console.log(`[RESET-VALIDATE ${requestId}] Token validation request`, {
        timestamp: new Date().toISOString(),
        hasToken: !!token,
        tokenPrefix: token ? token.substring(0, 8) + '...' : 'none',
        ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        userAgent: req.headers['user-agent']?.substring(0, 100) || 'none',
      });
      
      if (!token) {
        console.log(`[RESET-VALIDATE ${requestId}] No token provided`);
        return res.status(400).json({ valid: false, reason: "no_token" });
      }
      
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const resetToken = await storage.getPasswordResetTokenByHash(tokenHash);
      
      if (!resetToken) {
        console.log(`[RESET-VALIDATE ${requestId}] Token not found in database`);
        return res.status(400).json({ valid: false, reason: "invalid" });
      }
      
      console.log(`[RESET-VALIDATE ${requestId}] Token found`, {
        tokenId: resetToken.id,
        userId: resetToken.userId,
        createdAt: resetToken.createdAt?.toISOString(),
        expiresAt: resetToken.expiresAt?.toISOString(),
        usedAt: resetToken.usedAt?.toISOString() || 'never',
      });
      
      if (resetToken.usedAt) {
        console.log(`[RESET-VALIDATE ${requestId}] Token already used at ${resetToken.usedAt.toISOString()}`);
        return res.status(400).json({ valid: false, reason: "used" });
      }
      
      if (new Date() > resetToken.expiresAt) {
        console.log(`[RESET-VALIDATE ${requestId}] Token expired at ${resetToken.expiresAt.toISOString()}`);
        return res.status(400).json({ valid: false, reason: "expired" });
      }
      
      console.log(`[RESET-VALIDATE ${requestId}] Token is valid`);
      res.json({ valid: true });
    } catch (error) {
      console.error("[RESET-VALIDATE] Error:", error);
      res.status(500).json({ valid: false, reason: "error" });
    }
  });

  // Reset password - use token to set new password
  app.post("/api/auth/reset-password", async (req, res) => {
    const requestId = crypto.randomBytes(4).toString('hex');
    
    try {
      const { token, newPassword } = req.body;
      
      
      if (!token || !newPassword) {
        console.log(`[RESET-PASSWORD ${requestId}] Missing required fields`);
        return res.status(400).json({ message: "Token and new password are required" });
      }
      
      if (newPassword.length < 6) {
        console.log(`[RESET-PASSWORD ${requestId}] Password too short`);
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const resetToken = await storage.getPasswordResetTokenByHash(tokenHash);
      
      if (!resetToken) {
        console.log(`[RESET-PASSWORD ${requestId}] Token not found in database`);
        return res.status(400).json({ message: "Invalid or expired reset link" });
      }
      
      console.log(`[RESET-PASSWORD ${requestId}] Token found`, {
        tokenId: resetToken.id,
        userId: resetToken.userId,
        createdAt: resetToken.createdAt?.toISOString(),
        expiresAt: resetToken.expiresAt?.toISOString(),
        usedAt: resetToken.usedAt?.toISOString() || 'never',
      });
      
      if (resetToken.usedAt) {
        console.log(`[RESET-PASSWORD ${requestId}] TOKEN ALREADY USED - usedAt: ${resetToken.usedAt.toISOString()}`);
        return res.status(400).json({ message: "This reset link has already been used" });
      }
      
      if (new Date() > resetToken.expiresAt) {
        console.log(`[RESET-PASSWORD ${requestId}] Token expired at ${resetToken.expiresAt.toISOString()}`);
        return res.status(400).json({ message: "This reset link has expired" });
      }
      
      console.log(`[RESET-PASSWORD ${requestId}] Token valid, updating password...`);
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await storage.updateUserPassword(resetToken.userId, newPasswordHash);
      
      console.log(`[RESET-PASSWORD ${requestId}] Password updated, marking token as used...`);
      await storage.markPasswordResetTokenUsed(resetToken.id);
      
      console.log(`[RESET-PASSWORD ${requestId}] SUCCESS - Password reset complete`);
      res.json({ message: "Password has been reset successfully" });
    } catch (error) {
      console.error(`[RESET-PASSWORD ${requestId}] Error:`, error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // ============ Onboarding Complete ============
  
  // Complete onboarding - creates user and profile in one transaction
  app.post("/api/onboarding/complete", async (req, res) => {
    try {
      const { email, password, name, industry, industryDefinition, subtopics, roleLevel, geography } = req.body;
      
      // Validate required fields
      if (!email || !password) {
        console.log("[ONBOARDING] Validation failed: Email and password required");
        return res.status(400).json({ message: "Email and password are required" });
      }
      if (!name) {
        console.log("[ONBOARDING] Validation failed: Name required");
        return res.status(400).json({ message: "Name is required" });
      }
      if (!industry) {
        console.log("[ONBOARDING] Validation failed: Industry required");
        return res.status(400).json({ message: "Industry is required" });
      }
      if (!subtopics || subtopics.length === 0) {
        console.log("[ONBOARDING] Validation failed: Subtopics required");
        return res.status(400).json({ message: "At least one topic is required" });
      }
      if (!roleLevel) {
        console.log("[ONBOARDING] Validation failed: Role level required");
        return res.status(400).json({ message: "Role level is required" });
      }
      if (!geography) {
        console.log("[ONBOARDING] Validation failed: Geography required");
        return res.status(400).json({ message: "Geography is required" });
      }
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      
      // Create user
      const user = await storage.createUser({
        email,
        passwordHash,
      });
      
      // Create user profile
      const profile = await storage.createUserProfile({
        userId: user.id,
        name,
        industry,
        industryDefinition: industryDefinition || null,
        subtopics,
        roleLevel,
        geography,
      });
      
      // Trigger source scrolling agent job for onboarding (async, don't block response)
      enqueueJobAsync(user.id, 'onboarding');
      
      // Save user ID to session
      req.session.userId = user.id;
      
      res.status(201).json({ 
        user: { id: user.id, email: user.email },
        profile: { id: profile.id, name: profile.name, industry: profile.industry }
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: "Failed to create account", error: errorMessage });
    }
  });

  // ============ Feature Interest Tracking ============
  app.post("/api/track/feature-interest", isAuthenticated, async (req, res) => {
    try {
      const userId = getCurrentUserId(req);
      const { featureName } = req.body;
      
      if (!featureName) {
        return res.status(400).json({ message: "Feature name is required" });
      }
      
      await storage.trackFeatureInterest(userId || null, featureName);
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error tracking feature interest:", error);
      res.status(500).json({ message: "Failed to track interest" });
    }
  });

  // ============ Job Queue Scheduling (Protected by TOOL_SECRET) ============
  
  // Schedule daily jobs for all active users (called by cron daily)
  app.post("/api/jobs/schedule-daily", toolAuth, async (req, res) => {
    try {
      const count = await enqueueDailyJobs();
      
      const cleanup = await storage.cleanupOldReports(10, 90);
      if (cleanup.dailyDeleted > 0 || cleanup.weeklyDeleted > 0) {
        console.log(`[CLEANUP] Deleted ${cleanup.dailyDeleted} daily reports (>10d) and ${cleanup.weeklyDeleted} weekly reports (>90d)`);
      }
      
      res.json({ success: true, jobsEnqueued: count, cleanup });
    } catch (error) {
      console.error("Error scheduling daily jobs:", error);
      res.status(500).json({ message: "Failed to schedule daily jobs" });
    }
  });

  // Get daily preferences update count for current user
  app.get("/api/jobs/daily-runs-count", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const count = await storage.getDailyJobCount(userId, 'preferences_update');
      const maxDaily = 3;
      res.json({ 
        count, 
        maxDaily,
        remaining: Math.max(0, maxDaily - count),
        canRun: count < maxDaily
      });
    } catch (error) {
      console.error("Error getting daily runs count:", error);
      res.status(500).json({ message: "Failed to get daily runs count" });
    }
  });

  // ============ Reports Routes (Protected) ============

  // Create a new report with report_run and source_runs
  app.post("/api/reports", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's profile for industry
      const profile = await storage.getUserProfile(userId);
      if (!profile || !profile.industry) {
        return res.status(400).json({ error: "User profile with industry required" });
      }

      // Get sources for user's industry
      const industrySources = await storage.getSourcesByIndustry(profile.industry);
      if (industrySources.length === 0) {
        return res.status(400).json({ error: "No sources available for your industry" });
      }

      // Create the report with user's profile preferences
      const report = await storage.createReport({
        userId,
        industry: profile.industry,
        roleLevel: profile.roleLevel,
        geography: profile.geography,
        subtopics: profile.subtopics || [],
        exclusions: profile.exclusions || [],
        preferences: profile.preferences || {},
        status: "running",
      });

      // Create source runs for industry sources (up to 7)
      const sourcesToUse = industrySources.slice(0, 7);
      for (const source of sourcesToUse) {
        await storage.createSourceRun({
          reportId: report.id,
          sourceId: source.id,
          status: "queued",
        });
      }

      res.json({
        report_id: report.id,
        status: "running",
      });

      runReportOrchestration(report.id).catch(err => {
        console.error("Background orchestration failed:", err);
      });
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).json({ error: "Failed to create report" });
    }
  });

  // Get report status
  app.get("/api/reports/:report_id/status", isAuthenticated, async (req, res) => {
    try {
      const reportId = parseInt(req.params.report_id);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: "Invalid report ID" });
      }

      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }

      // Verify user owns this report
      if (report.userId !== req.user!.id) {
        return res.status(403).json({ error: "Not authorized" });
      }

      res.json({ status: report.status });
    } catch (error) {
      console.error("Error getting report status:", error);
      res.status(500).json({ error: "Failed to get report status" });
    }
  });

  // Get report output (or running status if not complete)
  app.get("/api/reports/:report_id", isAuthenticated, async (req, res) => {
    try {
      const reportId = parseInt(req.params.report_id);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: "Invalid report ID" });
      }

      const report = await storage.getReport(reportId);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }

      // Verify user owns this report
      if (report.userId !== req.user!.id) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // If not complete, return running status
      if (report.status !== "complete") {
        return res.json({ status: report.status });
      }

      // Get the report output
      const output = await storage.getReportOutput(reportId);
      if (!output) {
        return res.json({ status: "running" });
      }

      res.json(output.outputJson);
    } catch (error) {
      console.error("Error getting report:", error);
      res.status(500).json({ error: "Failed to get report" });
    }
  });

  // ============ One-time Production Data Seed ============
  app.post("/api/seed-production-data", async (req, res) => {
    const toolSecret = process.env.TOOL_SECRET;
    const authHeader = req.headers.authorization;
    if (!toolSecret || !authHeader || authHeader !== `Bearer ${toolSecret}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const sqlPath = path.join(process.cwd(), "server", "seed-production.sql");
      const sqlContent = fs.readFileSync(sqlPath, "utf-8");

      const statements = sqlContent
        .split(";")
        .map(s => s.replace(/--.*$/gm, "").trim())
        .filter(s => s.length > 0);

      const client = await pool.connect();
      const results: string[] = [];
      try {
        await client.query("BEGIN");
        for (const stmt of statements) {
          const result = await client.query(stmt);
          results.push(`OK: ${stmt.substring(0, 80)}... (rows: ${result.rowCount})`);
        }
        await client.query("COMMIT");
        res.json({ success: true, statementsRun: results.length, results });
      } catch (err: any) {
        await client.query("ROLLBACK");
        results.push(`FAILED: ${err.message}`);
        console.error("[SEED] Transaction rolled back:", err.message);
        res.status(500).json({ success: false, error: err.message, completedBefore: results.length - 1, results });
      } finally {
        client.release();
      }
    } catch (error: any) {
      console.error("[SEED] Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ============ Health Check ============
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
