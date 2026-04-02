import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { validate } from "../middleware/validate";
import { getRecent, getSummary, getTrends } from "../services/dashboard.service";
import { asyncHandler } from "../utils/asyncHandler";
import {
  dashboardQuerySchema,
  recentQuerySchema,
  trendsQuerySchema,
  type DashboardQuery,
  type RecentQuery,
  type TrendsQuery,
} from "../validators/schemas";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get(
  "/summary",
  validate({ query: dashboardQuerySchema }),
  asyncHandler(async (req, res) => {
    const summary = await getSummary(req.query as unknown as DashboardQuery);
    res.json(summary);
  })
);

dashboardRouter.get(
  "/trends",
  validate({ query: trendsQuerySchema }),
  asyncHandler(async (req, res) => {
    const trends = await getTrends(req.query as unknown as TrendsQuery);
    res.json({ data: trends });
  })
);

dashboardRouter.get(
  "/recent",
  validate({ query: recentQuerySchema }),
  asyncHandler(async (req, res) => {
    const recent = await getRecent(req.query as unknown as RecentQuery);
    res.json({ data: recent });
  })
);
