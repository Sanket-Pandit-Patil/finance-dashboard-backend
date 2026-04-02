import path from "path";
import swaggerJSDoc from "swagger-jsdoc";
import { env } from "./config/env";
import { openApiDocument } from "./openapi";

const routeDocGlobs =
  env.NODE_ENV === "production"
    ? []
    : [path.join(process.cwd(), "src", "routes", "*.{ts,js}")];

/**
 * Base document from `openapi.ts`, merged with any `@openapi` JSDoc blocks under `src/routes/` (dev only).
 */
export const swaggerSpec = swaggerJSDoc({
  definition: {
    ...openApiDocument,
  },
  apis: routeDocGlobs,
});
