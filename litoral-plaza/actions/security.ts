"use server";

import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { AuditService } from "@/lib/services/audit.service";
import { generateTotpSecret, otpauthURL, verifyTotp } from "@/lib/utils/totp";
import { encryptField, decryptField } from "@/lib/utils/crypto";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";

/**
 * Inicia a configuração do 2FA: gera um segredo (ainda não ativado),
 * guarda-o cifrado e devolve o QR code + a chave para entrada manual.
 */
export async function startTwoFactorSetup(): Promise<
  ApiResponse<{ secret: string; qrDataUrl: string }>
> {
  const user = await getCurrentUser();
  if (!user) return fail(ErrorCodes.UNAUTHORIZED, "Sessão expirada.");

  const secret = generateTotpSecret();
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorSecret: encryptField(secret), twoFactorEnabled: false },
  });

  const url = otpauthURL(secret, user.email ?? "usuario");
  const qrDataUrl = await QRCode.toDataURL(url, { margin: 1, width: 200 });
  return ok({ secret, qrDataUrl });
}

/** Confirma o código do app autenticador e ativa o 2FA. */
export async function confirmTwoFactor(token: string): Promise<ApiResponse<null>> {
  const user = await getCurrentUser();
  if (!user) return fail(ErrorCodes.UNAUTHORIZED, "Sessão expirada.");

  const record = await prisma.user.findUnique({ where: { id: user.id } });
  const secret = decryptField(record?.twoFactorSecret);
  if (!secret) return fail(ErrorCodes.BUSINESS_RULE, "Inicie a configuração do 2FA novamente.");
  if (!verifyTotp(secret, token)) return fail(ErrorCodes.VALIDATION, "Código inválido. Tente novamente.");

  await prisma.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true } });
  await AuditService.record({ userId: user.id, userEmail: user.email, action: "2FA_ENABLE", entity: "User", entityId: user.id });
  revalidatePath("/seguranca");
  return ok(null);
}

/** Desativa o 2FA, exigindo um código válido do app. */
export async function disableTwoFactor(token: string): Promise<ApiResponse<null>> {
  const user = await getCurrentUser();
  if (!user) return fail(ErrorCodes.UNAUTHORIZED, "Sessão expirada.");

  const record = await prisma.user.findUnique({ where: { id: user.id } });
  if (!record?.twoFactorEnabled) return ok(null);
  const secret = decryptField(record.twoFactorSecret);
  if (!secret || !verifyTotp(secret, token)) {
    return fail(ErrorCodes.VALIDATION, "Código inválido — o 2FA não foi desativado.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });
  await AuditService.record({ userId: user.id, userEmail: user.email, action: "2FA_DISABLE", entity: "User", entityId: user.id });
  revalidatePath("/seguranca");
  return ok(null);
}
