import { PrismaClient, Role, RecordType, UserStatus } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("Admin123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash: password,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: "analyst@example.com" },
    update: {},
    create: {
      email: "analyst@example.com",
      passwordHash: await bcrypt.hash("Analyst123!", 10),
      role: Role.ANALYST,
      status: UserStatus.ACTIVE,
    },
  });

  const viewer = await prisma.user.upsert({
    where: { email: "viewer@example.com" },
    update: {},
    create: {
      email: "viewer@example.com",
      passwordHash: await bcrypt.hash("Viewer123!", 10),
      role: Role.VIEWER,
      status: UserStatus.ACTIVE,
    },
  });

  const existing = await prisma.financialRecord.count({
    where: { userId: admin.id, deletedAt: null },
  });
  if (existing === 0) {
    const base = new Date();
    await prisma.financialRecord.createMany({
      data: [
        {
          userId: admin.id,
          amount: 5000,
          type: RecordType.INCOME,
          category: "Salary",
          date: new Date(base.getFullYear(), base.getMonth(), 1),
          notes: "Monthly salary",
        },
        {
          userId: admin.id,
          amount: 1200,
          type: RecordType.EXPENSE,
          category: "Rent",
          date: new Date(base.getFullYear(), base.getMonth(), 3),
        },
        {
          userId: admin.id,
          amount: 350,
          type: RecordType.EXPENSE,
          category: "Groceries",
          date: new Date(base.getFullYear(), base.getMonth(), 8),
        },
        {
          userId: admin.id,
          amount: 800,
          type: RecordType.INCOME,
          category: "Freelance",
          date: new Date(base.getFullYear(), base.getMonth() - 1, 15),
          notes: "Side project",
        },
      ],
    });
  }

  console.log("Seed OK:", { admin: admin.email, analyst: analyst.email, viewer: viewer.email });
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
