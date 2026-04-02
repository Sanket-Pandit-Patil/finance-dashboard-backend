import { Router } from "express";
import { authLimiter, globalLimiter } from "../middleware/rateLimiter";
import { authRouter } from "./auth.routes";
import { dashboardRouter } from "./dashboard.routes";
import { recordsRouter } from "./records.routes";
import { usersRouter } from "./users.routes";

export const apiRouter = Router();

apiRouter.use(globalLimiter);

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

apiRouter.use("/auth", authLimiter, authRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/records", recordsRouter);
apiRouter.use("/dashboard", dashboardRouter);
