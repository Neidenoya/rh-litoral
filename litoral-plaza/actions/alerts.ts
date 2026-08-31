"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { AlertRepository } from "@/lib/repositories/alert.repository";
import { AlertService } from "@/lib/services/alert.service";
import { AuditService } from "@/lib/services/audit.service";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";

export async function resolveAlert(id: string): Promise<ApiResponse<null>> {
  try {
    const user = await assertPermission("alertas", "edit");
    await AlertRepository.setStatus(id, "RESOLVIDO");
    await AuditService.record({ userId: user.id, userEmail: user.email, action: "RESOLVE", entity: "Alert", entityId: id });
    revalidatePath("/alertas");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, "Não foi possível resolver o alerta.");
  }
}

export async function regenerateAlerts(): Promise<ApiResponse<{ count: number }>> {
  try {
    await assertPermission("alertas", "edit");
    const count = await AlertService.generateAll();
    revalidatePath("/alertas");
    return ok({ count });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, "Não foi possível regenerar os alertas.");
  }
}
