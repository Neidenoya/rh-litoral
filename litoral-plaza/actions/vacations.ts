"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, AuthorizationError } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { VacationService } from "@/lib/services/vacation.service";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";
import type { VacationApprovalAction } from "@prisma/client";

const requestSchema = z.object({
  employeeId: z.string().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  notes: z.string().optional(),
});

export async function requestVacation(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail(ErrorCodes.UNAUTHORIZED, "Sessão expirada.");
    if (!can(user.role, "ferias", "create")) return fail(ErrorCodes.FORBIDDEN, "Sem permissão para solicitar férias.");

    const parsed = requestSchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, "Datas inválidas.");

    // Colaborador só solicita para si.
    const isRh = user.role === "ADMIN" || user.role === "RH";
    const employeeId = isRh && parsed.data.employeeId ? parsed.data.employeeId : user.employeeId;
    if (!employeeId) return fail(ErrorCodes.BUSINESS_RULE, "Seu usuário não está vinculado a um colaborador.");

    const req = await VacationService.request(user, {
      employeeId,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      notes: parsed.data.notes,
    });
    revalidatePath("/ferias");
    return ok({ id: req.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.BUSINESS_RULE, e instanceof Error ? e.message : "Erro ao solicitar férias.");
  }
}

export async function actOnVacation(
  requestId: string,
  action: VacationApprovalAction,
  comment?: string,
): Promise<ApiResponse<null>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail(ErrorCodes.UNAUTHORIZED, "Sessão expirada.");
    await VacationService.act(user, requestId, action, comment);
    revalidatePath("/ferias");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.BUSINESS_RULE, e instanceof Error ? e.message : "Ação não permitida.");
  }
}
