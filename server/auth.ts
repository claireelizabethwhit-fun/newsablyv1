import { Request, Response, NextFunction } from "express";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: { id: number };
    }
  }
}

export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.session && req.session.userId) {
    req.user = { id: req.session.userId };
    next();
  } else {
    res.status(401).json({ error: "unauthorized" });
  }
}

export function getCurrentUserId(req: Request): number | undefined {
  return req.user?.id ?? req.session?.userId;
}

export function toolAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const toolSecret = process.env.TOOL_SECRET;
  
  if (!toolSecret) {
    console.error("TOOL_SECRET environment variable is not set");
    return res.status(500).json({ error: "server configuration error" });
  }
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "unauthorized" });
  }
  
  const token = authHeader.substring(7);
  
  if (token !== toolSecret) {
    return res.status(401).json({ error: "unauthorized" });
  }
  
  next();
}
