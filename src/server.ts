import { env } from "./config/env";
import { app } from "./app";
import { prisma } from "./lib/prisma";

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
  console.log(`Swagger UI: http://localhost:${env.PORT}/api-docs`);
  console.log(`API base: http://localhost:${env.PORT}/api/v1`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received, closing…`);
  server.close(() => void prisma.$disconnect().then(() => process.exit(0)));
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
