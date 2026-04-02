import bcrypt from "bcrypt";
import { Role, UserStatus } from "@prisma/client";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { prisma } from "../lib/prisma";
import { signAccessToken } from "../utils/jwt";
import type { LoginBody, RegisterBody } from "../validators/schemas";

function toAuthResponse(user: {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
}) {
  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  return {
    accessToken: token,
    tokenType: "Bearer" as const,
    expiresIn: env.JWT_EXPIRES_IN,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  };
}

export async function register(input: RegisterBody) {
  const email = input.email;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, "Email already registered", "CONFLICT");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: Role.VIEWER,
      status: UserStatus.ACTIVE,
    },
    select: { id: true, email: true, role: true, status: true },
  });

  return toAuthResponse(user);
}

export async function login(input: LoginBody) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });

  if (!user) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  if (user.status !== "ACTIVE") {
    throw new AppError(403, "Account is inactive", "FORBIDDEN");
  }

  return toAuthResponse({
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
  });
}
