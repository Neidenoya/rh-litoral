import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import { checkRateLimit, recordFailure, resetRateLimit } from "@/lib/utils/rate-limit";
import { verifyTotp } from "@/lib/utils/totp";
import { decryptField } from "@/lib/utils/crypto";

export type CredentialStatus = "ok" | "invalid" | "needs_2fa" | "bad_2fa" | "rate_limited";

export interface CredentialResult {
  status: CredentialStatus;
  retryAfterSeconds?: number;
  user?: {
    id: string;
    email: string;
    name: string;
    role: import("@prisma/client").UserRole;
    employeeId: string | null;
  };
}

const LOGIN_LIMIT = 5;

/**
 * Verificação central de credenciais: rate limit por e-mail, senha (bcrypt) e,
 * quando habilitado, o segundo fator (TOTP). Conta apenas falhas.
 */
export async function verifyCredentials(
  email: string,
  password: string,
  token?: string,
): Promise<CredentialResult> {
  const key = `login:${email.toLowerCase().trim()}`;

  const limit = checkRateLimit(key, LOGIN_LIMIT);
  if (limit.limited) return { status: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds };

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || !user.isActive) {
    recordFailure(key);
    return { status: "invalid" };
  }

  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) {
    recordFailure(key);
    return { status: "invalid" };
  }

  if (user.twoFactorEnabled) {
    const clean = (token ?? "").trim();
    if (!clean) return { status: "needs_2fa" }; // senha correta; aguarda o código
    const secret = decryptField(user.twoFactorSecret);
    if (!secret || !verifyTotp(secret, clean)) {
      recordFailure(key);
      return { status: "bad_2fa" };
    }
  }

  resetRateLimit(key);
  return {
    status: "ok",
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
    },
  };
}
