import { env } from "./config/env";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./swaggerSpec";
import { apiRouter } from "./routes";
import { errorHandler } from "./middleware/errorHandler";

export const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    // Swagger UI inline scripts conflict with default CSP; relax for local/demo use.
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "Finance Dashboard API",
    version: "1.0.0",
    message: "API is mounted under /api/v1. Use /api-docs for interactive documentation.",
    api: "/api/v1",
    docs: "/api-docs",
    health: "/api/v1/health",
  });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/v1", apiRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Resource not found" },
  });
});

app.use(errorHandler);
