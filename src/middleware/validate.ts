import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../errors/AppError";

type SchemaSource = "body" | "query" | "params";

function parse<T>(
  schema: ZodTypeAny,
  value: unknown
): { success: true; data: T } | { success: false; details: unknown } {
  const result = schema.safeParse(value);
  if (result.success) return { success: true, data: result.data };
  return { success: false, details: result.error.flatten() };
}

export function validate(
  schemas: Partial<Record<SchemaSource, ZodTypeAny>>
): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        const r = parse(schemas.body, req.body);
        if (!r.success) {
          throw new AppError(400, "Validation failed", "VALIDATION_ERROR", r.details);
        }
        req.body = r.data;
      }
      if (schemas.query) {
        const r = parse(schemas.query, req.query);
        if (!r.success) {
          throw new AppError(400, "Validation failed", "VALIDATION_ERROR", r.details);
        }
        req.query = r.data as typeof req.query;
      }
      if (schemas.params) {
        const r = parse(schemas.params, req.params);
        if (!r.success) {
          throw new AppError(400, "Validation failed", "VALIDATION_ERROR", r.details);
        }
        req.params = r.data as typeof req.params;
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}
