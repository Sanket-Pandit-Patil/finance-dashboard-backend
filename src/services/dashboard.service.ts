import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { DashboardQuery, RecentQuery, TrendsQuery } from "../validators/schemas";

function dateFilter(from?: Date, to?: Date): Prisma.FinancialRecordWhereInput {
  const where: Prisma.FinancialRecordWhereInput = { deletedAt: null };
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = from;
    if (to) where.date.lte = to;
  }
  return where;
}

export async function getSummary(q: DashboardQuery) {
  const base = dateFilter(q.from, q.to);

  const [incomeAgg, expenseAgg, incomeCount, expenseCount, categoryGroups] = await Promise.all([
    prisma.financialRecord.aggregate({
      where: { ...base, type: "INCOME" },
      _sum: { amount: true },
    }),
    prisma.financialRecord.aggregate({
      where: { ...base, type: "EXPENSE" },
      _sum: { amount: true },
    }),
    prisma.financialRecord.count({ where: { ...base, type: "INCOME" } }),
    prisma.financialRecord.count({ where: { ...base, type: "EXPENSE" } }),
    prisma.financialRecord.groupBy({
      by: ["category", "type"],
      where: base,
      _sum: { amount: true },
      orderBy: { category: "asc" },
    }),
  ]);

  const totalIncome = Number(incomeAgg._sum.amount?.toString() ?? 0);
  const totalExpenses = Number(expenseAgg._sum.amount?.toString() ?? 0);

  const categoryTotals = categoryGroups.map((g) => ({
    category: g.category,
    type: g.type,
    total: Number(g._sum.amount?.toString() ?? 0),
  }));

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
    incomeCount,
    expenseCount,
    categoryTotals,
  };
}

type TrendRow = { period: Date; type: string; total: number };

export async function getTrends(q: TrendsQuery) {
  const fromCond = q.from ? Prisma.sql`AND f.date >= ${q.from}` : Prisma.empty;
  const toCond = q.to ? Prisma.sql`AND f.date <= ${q.to}` : Prisma.empty;

  if (q.granularity === "weekly") {
    const rows = await prisma.$queryRaw<TrendRow[]>`
      SELECT date_trunc('week', f.date::timestamp) AS period,
             f.type::text AS type,
             SUM(f.amount)::float AS total
      FROM financial_records f
      WHERE f.deleted_at IS NULL
        ${fromCond}
        ${toCond}
      GROUP BY 1, f.type
      ORDER BY 1 ASC
    `;
    return rows.map((r) => ({
      period: r.period.toISOString(),
      type: r.type,
      total: r.total,
    }));
  }

  const rows = await prisma.$queryRaw<TrendRow[]>`
    SELECT date_trunc('month', f.date::timestamp) AS period,
           f.type::text AS type,
           SUM(f.amount)::float AS total
    FROM financial_records f
    WHERE f.deleted_at IS NULL
      ${fromCond}
      ${toCond}
    GROUP BY 1, f.type
    ORDER BY 1 ASC
  `;

  return rows.map((r) => ({
    period: r.period.toISOString(),
    type: r.type,
    total: r.total,
  }));
}

export async function getRecent(q: RecentQuery) {
  const base = dateFilter(q.from, q.to);
  const rows = await prisma.financialRecord.findMany({
    where: base,
    orderBy: [{ createdAt: "desc" }],
    take: q.limit,
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      date: true,
      notes: true,
      createdAt: true,
      user: { select: { id: true, email: true } },
    },
  });

  return rows.map((r) => ({
    ...r,
    amount: Number(r.amount.toString()),
  }));
}
