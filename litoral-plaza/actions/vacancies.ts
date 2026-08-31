"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { AuditService } from "@/lib/services/audit.service";
import { vacancySchema } from "@/lib/validations/vacancy";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";

const nn = (v?: string | null) => (v && v.trim() !== "" ? v.trim() : null);

export async function saveVacancy(id: string | null, input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("vagas", id ? "edit" : "create");
    const parsed = vacancySchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, parsed.error.issues[0].message);
    const d = parsed.data;

    const data = {
      code: d.code,
      positionId: d.positionId,
      areaName: nn(d.areaName),
      managerId: nn(d.managerId),
      reason: d.reason,
      headcount: d.headcount,
      expectedFillDate: d.expectedFillDate ? new Date(d.expectedFillDate) : null,
      status: d.status,
      notes: nn(d.notes),
    };

    const res = id
      ? await prisma.jobVacancy.update({ where: { id }, data })
      : await prisma.jobVacancy.create({ data });

    await AuditService.record({ userId: user.id, userEmail: user.email, action: id ? "UPDATE" : "CREATE", entity: "JobVacancy", entityId: res.id });
    revalidatePath("/vagas");
    return ok({ id: res.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    const msg = e instanceof Error ? e.message : "Erro ao salvar a vaga.";
    if (msg.includes("Unique constraint")) return fail(ErrorCodes.CONFLICT, "Já existe uma vaga com este código.");
    return fail(ErrorCodes.INTERNAL, msg);
  }
}

export async function deleteVacancy(id: string): Promise<ApiResponse<null>> {
  try {
    const user = await assertPermission("vagas", "delete");
    await prisma.jobVacancy.delete({ where: { id } });
    await AuditService.record({ userId: user.id, userEmail: user.email, action: "DELETE", entity: "JobVacancy", entityId: id });
    revalidatePath("/vagas");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, "Erro ao excluir a vaga.");
  }
}
