// src/audit/audit.routes.ts

import { Router, Request, Response } from "express";

import {
  getRecentLogs,
  getLogsByResource,
  getLogsByUser,
  getLogsByAction,
} from "./audit.service";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// All audit routes require auth + VIEW_AUDIT_LOGS permission
// Only admins who have this permission can access these endpoints
router.use(authenticate);
router.use(authorize("VIEW_AUDIT_LOGS"));

// e.g. GET /audit-logs?resourceType=store&limit=20&page=1
router.get("/",   async (req: Request, res: Response) => {
  try {
    const result = await getRecentLogs({
      resourceType: req.query.resourceType as string,
      action:       req.query.action       as string,
      userId:       req.query.userId       as string,
      limit:        req.query.limit  ? Number(req.query.limit)  : undefined,
      page:         req.query.page   ? Number(req.query.page)   : undefined,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch audit logs" });
  }
});

// GET /audit-logs/user/:userId
// All actions performed by a specific user
router.get("/user/:userId", async (req: Request, res: Response) => {
  try {
    const logs = await getLogsByUser(req.params.userId as string);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user audit logs" });
  }
});

// GET /audit-logs/action/:action
// e.g. GET /audit-logs/action/store.deleted
router.get("/action/:action", async (req: Request, res: Response) => {
  try {
    const logs = await getLogsByAction(req.params.action as string);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch logs by action" });
  }
});

// GET /audit-logs/:resourceType/:resourceId
// Full change history for one record
// e.g. GET /audit-logs/store/store-uuid-here
router.get("/:resourceType/:resourceId", async (req: Request, res: Response) => {
  try {
    const logs = await getLogsByResource(
      req.params.resourceType as string,
      req.params.resourceId as string,
    );
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch resource audit logs" });
  }
});

export default router;