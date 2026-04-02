import { z } from "zod";
import { RecordType, Role, UserStatus } from "@prisma/client";

export const loginBodySchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email")
    .transform((s) => s.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

/** Public signup: always creates an ACTIVE user with role VIEWER (admins can promote via `/users`). */
export const registerBodySchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email")
    .transform((s) => s.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const createUserBodySchema = z.object({
  email: z.string().trim().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.nativeEnum(Role),
  status: z.nativeEnum(UserStatus).optional().default(UserStatus.ACTIVE),
});

export const updateUserBodySchema = z
  .object({
    role: z.nativeEnum(Role).optional(),
    status: z.nativeEnum(UserStatus).optional(),
  })
  .refine((data) => data.role !== undefined || data.status !== undefined, {
    message: "At least one of role or status must be provided",
  });

export const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid id"),
});

export const createRecordBodySchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.nativeEnum(RecordType),
  category: z.string().trim().min(1, "Category is required").max(120),
  date: z.coerce.date(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const updateRecordBodySchema = z
  .object({
    amount: z.coerce.number().positive().optional(),
    type: z.nativeEnum(RecordType).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    date: z.coerce.date().optional(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine(
    (data) =>
      data.amount !== undefined ||
      data.type !== undefined ||
      data.category !== undefined ||
      data.date !== undefined ||
      data.notes !== undefined,
    { message: "At least one field must be provided for update" }
  );

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listRecordsQuerySchema = paginationSchema.extend({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  category: z.string().trim().min(1).max(120).optional(),
  type: z.nativeEnum(RecordType).optional(),
  sortBy: z.enum(["date", "createdAt"]).optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const dashboardQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const trendsQuerySchema = dashboardQuerySchema.extend({
  granularity: z.enum(["weekly", "monthly"]).default("monthly"),
});

export const recentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
export type RegisterBody = z.infer<typeof registerBodySchema>;
export type CreateUserBody = z.infer<typeof createUserBodySchema>;
export type UpdateUserBody = z.infer<typeof updateUserBodySchema>;
export type CreateRecordBody = z.infer<typeof createRecordBodySchema>;
export type UpdateRecordBody = z.infer<typeof updateRecordBodySchema>;
export type ListRecordsQuery = z.infer<typeof listRecordsQuerySchema>;
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;
export type TrendsQuery = z.infer<typeof trendsQuerySchema>;
export type RecentQuery = z.infer<typeof recentQuerySchema>;
