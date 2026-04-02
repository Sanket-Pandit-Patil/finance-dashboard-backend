import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError";
import { prisma } from "../lib/prisma";
import { verifyAccessToken } from "../utils/jwt";

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "Missing or invalid Authorization header", "UNAUTHORIZED");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new AppError(401, "Token required", "UNAUTHORIZED");
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(401, "Invalid or expired token", "UNAUTHORIZED");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, status: true },
    });

    if (!user) {
      throw new AppError(401, "User not found", "UNAUTHORIZED");
    }
    if (user.status !== "ACTIVE") {
      throw new AppError(403, "Account is inactive", "FORBIDDEN");
    }

    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
};
