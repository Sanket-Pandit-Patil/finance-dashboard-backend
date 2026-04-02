import type { Prisma } from "@prisma/client";
import { Role } from "@prisma/client";
import { AppError } from "../errors/AppError";
import { prisma } from "../lib/prisma";
import type { CreateRecordBody, ListRecordsQuery, UpdateRecordBody } from "../validators/schemas";

function toNumber(amount: { toString(): string }): number {
  return Number(amount.toString());
}

function recordResponse<T extends { amount: unknown }>(row: T) {
  return { ...row, amount: toNumber(row.amount as { toString(): string }) };
}

function buildListWhere(q: ListRecordsQuery): Prisma.FinancialRecordWhereInput {
  const where: Prisma.FinancialRecordWhereInput = {
    deletedAt: null,
  };
  if (q.from || q.to) {
    where.date = {};
    if (q.from) where.date.gte = q.from;
    if (q.to) where.date.lte = q.to;
  }
  if (q.category) where.category = q.category;
  if (q.type) where.type = q.type;
  return where;
}

function buildListOrderBy(q: ListRecordsQuery): Prisma.FinancialRecordOrderByWithRelationInput[] {
  const dir = q.sortOrder;
  if (q.sortBy === "createdAt") {
    return [{ createdAt: dir }, { date: dir }, { id: dir }];
  }
  return [{ date: dir }, { createdAt: dir }, { id: dir }];
}

export async function createRecord(userId: string, input: CreateRecordBody) {
  const row = await prisma.financialRecord.create({
    data: {
      userId,
      amount: input.amount,
      type: input.type,
      category: input.category,
      date: input.date,
      notes: input.notes ?? null,
    },
  });
  return recordResponse(row);
}

export async function listRecords(q: ListRecordsQuery) {
  const where = buildListWhere(q);
  const skip = (q.page - 1) * q.limit;
  const orderBy = buildListOrderBy(q);

  const [items, total] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      orderBy,
      skip,
      take: q.limit,
      include: {
        user: { select: { id: true, email: true } },
      },
    }),
    prisma.financialRecord.count({ where }),
  ]);

  return {
    data: items.map((r) => ({
      ...recordResponse(r),
      user: r.user,
    })),
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.ceil(total / q.limit),
      sortBy: q.sortBy,
      sortOrder: q.sortOrder,
    },
  };
}

export async function getRecordById(id: string) {
  const row = await prisma.financialRecord.findFirst({
    where: { id, deletedAt: null },
    include: { user: { select: { id: true, email: true } } },
  });
  if (!row) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }
  return { ...recordResponse(row), user: row.user };
}

export async function updateRecord(
  id: string,
  input: UpdateRecordBody,
  actor: { id: string; role: Role }
) {
  const existing = await prisma.financialRecord.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }

  if (actor.role === Role.ANALYST && existing.userId !== actor.id) {
    throw new AppError(403, "You can only update records you created", "FORBIDDEN");
  }

  const row = await prisma.financialRecord.update({
    where: { id },
    data: {
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.date !== undefined ? { date: input.date } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
  });
  return recordResponse(row);
}

export async function softDeleteRecord(id: string) {
  const existing = await prisma.financialRecord.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }

  await prisma.financialRecord.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function restoreRecord(id: string) {
  const existing = await prisma.financialRecord.findUnique({
    where: { id },
    include: { user: { select: { id: true, email: true } } },
  });
  if (!existing) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }
  if (existing.deletedAt === null) {
    throw new AppError(409, "Record is not deleted", "CONFLICT");
  }

  const row = await prisma.financialRecord.update({
    where: { id },
    data: { deletedAt: null },
    include: { user: { select: { id: true, email: true } } },
  });
  return { ...recordResponse(row), user: row.user };
}

export async function permanentlyDeleteRecord(id: string) {
  const existing = await prisma.financialRecord.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }
  await prisma.financialRecord.delete({ where: { id } });
}
