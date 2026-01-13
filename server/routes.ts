import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import { storage } from "./storage";

const SALT_ROUNDS = 10;

export async function registerRoutes(app: Express): Promise<Server> {
  // ============ User Profile Routes ============
  
  // Get user profile
  app.get("/api/profile/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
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

  // Create or update user profile
  app.post("/api/profile", async (req, res) => {
    try {
      const { userId, industry, industryDefinition, roleLevel, geography, subtopics, exclusions, preferences } = req.body;
      
      const existingProfile = await storage.getUserProfile(userId);
      
      if (existingProfile) {
        const updated = await storage.updateUserProfile(userId, {
          industry,
          industryDefinition,
          roleLevel,
          geography,
          subtopics,
          exclusions,
          preferences,
        });
        res.json(updated);
      } else {
        const created = await storage.createUserProfile({
          userId,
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

  // Update specific profile field
  app.patch("/api/profile/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const updates = req.body;
      const updated = await storage.updateUserProfile(userId, updates);
      if (!updated) {
        return res.status(404).json({ message: "Profile not found" });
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

  // ============ Reports Routes ============
  
  // Get user's reports
  app.get("/api/reports/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const reports = await storage.getReportsByUser(userId);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  // Get single report
  app.get("/api/report/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const report = await storage.getReport(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ message: "Failed to fetch report" });
    }
  });

  // Create a new report
  app.post("/api/reports", async (req, res) => {
    try {
      const report = await storage.createReport(req.body);
      res.status(201).json(report);
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  // ============ Report Output Routes ============
  
  // Get report output (final rendered report)
  app.get("/api/report-output/:reportRunId", async (req, res) => {
    try {
      const reportRunId = parseInt(req.params.reportRunId);
      const output = await storage.getReportOutput(reportRunId);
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
  
  // Get article summaries for a report run
  app.get("/api/summaries/:reportRunId", async (req, res) => {
    try {
      const reportRunId = parseInt(req.params.reportRunId);
      const summaries = await storage.getArticleSummariesByReportRun(reportRunId);
      res.json(summaries);
    } catch (error) {
      console.error("Error fetching summaries:", error);
      res.status(500).json({ message: "Failed to fetch summaries" });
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
      
      res.json({ id: user.id, email: user.email });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });

  // ============ Onboarding Complete ============
  
  // Complete onboarding - creates user and profile in one transaction
  app.post("/api/onboarding/complete", async (req, res) => {
    try {
      const { email, password, name, industry, industryDefinition, subtopics, roleLevel, geography } = req.body;
      
      // Validate required fields
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      if (!name) {
        return res.status(400).json({ message: "Name is required" });
      }
      if (!industry) {
        return res.status(400).json({ message: "Industry is required" });
      }
      if (!subtopics || subtopics.length === 0) {
        return res.status(400).json({ message: "At least one topic is required" });
      }
      if (!roleLevel) {
        return res.status(400).json({ message: "Role level is required" });
      }
      if (!geography) {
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
      
      res.status(201).json({ 
        user: { id: user.id, email: user.email },
        profile: { id: profile.id, name: profile.name, industry: profile.industry }
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // ============ Health Check ============
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
