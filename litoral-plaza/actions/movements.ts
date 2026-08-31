"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { AuditService } from "@/lib/services/audit.service";
import { movementSchema } from "@/lib/validations/vacancy";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";
import type { EmployeeStatus, MovementType } from "@prisma/client";

// Movimentações que também alteram a situação do colaborador.
const STATUS_BY_TYPE: Partial<Record<MovementType, EmployeeStatus>> = {
  AFASTAMENTO: "AFASTADO",
  RETORNO: "ATIVO",
  DESLIGAMENTO: "DESLIGADO",
};

export async function createMovement(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("movimentacoes", "create");
    const parsed = movementSchema.safeParse(input);
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, parsed.error.issues[0].message);
    const d = parsed.data;

    const movement = await prisma.employeeMovement.create({
      data: {
        employeeId: d.employeeId,
        type: d.type,
        effectiveDate: d.effectiveDate,
        description: d.description,
        registeredById: user.id,
      },
    });

    // Reflete no colaborador quando aplicável.
    const newStatus = STATUS_BY_TYPE[d.type];
    if (newStatus) {
      await prisma.employee.update({
        where: { id: d.employeeId },
        data: {
          status: newStatus,
          ...(d.type === "DESLIGAMENTO" ? { terminationDate: d.effectiveDate } : {}),
        },
      });
    }

    await AuditService.record({ userId: user.id, userEmail: user.email, action: "CREATE", entity: "EmployeeMovement", entityId: movement.id });
    revalidatePath("/movimentacoes");
    revalidatePath(`/colaboradores/${d.employeeId}`);
    return ok({ id: movement.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, e instanceof Error ? e.message : "Erro ao registrar a movimentação.");
  }
}
