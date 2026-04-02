import { Router } from "express";
import { authLimiter, globalLimiter } from "../middleware/rateLimiter";
import { authRouter } from "./auth.routes";
import { dashboardRouter } from "./dashboard.routes";
import { recordsRouter } from "./records.routes";
import { usersRouter } from "./users.routes";

export const apiRouter = Router();

apiRouter.use(globalLimiter);

apiRouter.get("/", (_req, res) => {
  res.json({
    name: "Finance Dashboard API",
    version: "1.0.0",
    message: "Use the paths below or open Swagger UI.",
    endpoints: {
      health: "/api/v1/health",
      docs: "/api-docs",
      auth: "/api/v1/auth",
      users: "/api/v1/users",
      records: "/api/v1/records",
      dashboard: "/api/v1/dashboard",
    },
  });
});

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

apiRouter.use("/auth", authLimiter, authRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/records", recordsRouter);
apiRouter.use("/dashboard", dashboardRouter);
