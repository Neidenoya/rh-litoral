"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { AdminService } from "@/lib/services/admin.service";
import { UserAdminService } from "@/lib/services/user-admin.service";
import { orgSchemas, userCreateSchema, userUpdateSchema, passwordResetSchema, type OrgEntityType } from "@/lib/validations/admin";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";

function fieldErrors(error: import("zod").ZodError) {
  const f: Record<string, string[]> = {};
  for (const i of error.issues) (f[i.path.join(".") || "form"] ??= []).push(i.message);
  return f;
}

// ---------- Estrutura organizacional ----------
export async function saveOrgEntity(
  type: OrgEntityType,
  id: string | null,
  input: unknown,
): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("administracao", id ? "edit" : "create");
    const schema = orgSchemas[type];
    const parsed = schema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, "Verifique os campos.", fieldErrors(parsed.error));

    // normaliza strings vazias em opcionais → não quebra o Prisma
    const data = Object.fromEntries(
      Object.entries(parsed.data as Record<string, unknown>).map(([k, v]) => [k, v === "" ? null : v]),
    );
    const res = await AdminService.saveOrgEntity(user, type, id, data);
    revalidatePath("/administracao");
    revalidatePath("/colaboradores");
    return ok({ id: res.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    const msg = e instanceof Error ? e.message : "Erro ao salvar.";
    if (msg.includes("Unique constraint")) return fail(ErrorCodes.CONFLICT, "Já existe um registro com este código.");
    return fail(ErrorCodes.INTERNAL, msg);
  }
}

export async function deleteOrgEntity(type: OrgEntityType, id: string): Promise<ApiResponse<null>> {
  try {
    const user = await assertPermission("administracao", "delete");
    await AdminService.deleteOrgEntity(user, type, id);
    revalidatePath("/administracao");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    if (AdminService.isInUseError(e)) return fail(ErrorCodes.BUSINESS_RULE, e.message);
    return fail(ErrorCodes.INTERNAL, "Erro ao excluir.");
  }
}

// ---------- Usuários ----------
export async function createUser(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("administracao", "create");
    const parsed = userCreateSchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, "Verifique os campos.", fieldErrors(parsed.error));
    const created = await UserAdminService.create(user, { ...parsed.data, employeeId: parsed.data.employeeId || undefined });
    revalidatePath("/administracao");
    return ok({ id: created.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    if (UserAdminService.isBusinessError(e)) return fail(ErrorCodes.BUSINESS_RULE, e.message);
    return fail(ErrorCodes.INTERNAL, "Erro ao criar usuário.");
  }
}

export async function updateUser(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("administracao", "edit");
    const parsed = userUpdateSchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, "Verifique os campos.", fieldErrors(parsed.error));
    const updated = await UserAdminService.update(user, parsed.data);
    revalidatePath("/administracao");
    return ok({ id: updated.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    if (UserAdminService.isBusinessError(e)) return fail(ErrorCodes.BUSINESS_RULE, e.message);
    return fail(ErrorCodes.INTERNAL, "Erro ao atualizar usuário.");
  }
}

export async function resetUserPassword(input: unknown): Promise<ApiResponse<null>> {
  try {
    const user = await assertPermission("administracao", "edit");
    const parsed = passwordResetSchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, parsed.error.issues[0].message);
    await UserAdminService.resetPassword(user, parsed.data.id, parsed.data.password);
    revalidatePath("/administracao");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, "Erro ao redefinir a senha.");
  }
}
