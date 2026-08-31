import { prisma } from "@/lib/db/prisma";
import { AuditService } from "./audit.service";
import { addDays } from "date-fns";
import type { ProbationDecision } from "@prisma/client";
import type { SessionUser } from "@/lib/auth/session";

export class ProbationService {
  static list(employeeIds?: string[]) {
    return prisma.probationPeriod.findMany({
      where: employeeIds ? { employeeId: { in: employeeIds } } : undefined,
      include: {
        employee: {
          select: { id: true, fullName: true, photoUrl: true, position: { select: { name: true } }, area: { select: { name: true } } },
        },
      },
      orderBy: [{ status: "asc" }, { firstEndDate: "asc" }],
    });
  }

  /** Registra a decisão do contrato de experiência e reflete no colaborador. */
  static async decide(user: SessionUser, id: string, decision: ProbationDecision, notes?: string) {
    const period = await prisma.probationPeriod.findUnique({ where: { id } });
    if (!period) throw new Error("Contrato de experiência não encontrado.");

    if (decision === "EFETIVAR") {
      await prisma.$transaction([
        prisma.probationPeriod.update({
          where: { id },
          data: { status: "EFETIVADO", decision, decidedAt: new Date(), decidedById: user.id, notes },
        }),
        prisma.employee.update({ where: { id: period.employeeId }, data: { status: "ATIVO" } }),
        prisma.employeeMovement.create({
          data: { employeeId: period.employeeId, type: "RETORNO", description: "Efetivação após período de experiência.", registeredById: user.id },
        }),
      ]);
    } else if (decision === "PRORROGAR") {
      await prisma.probationPeriod.update({
        where: { id },
        data: {
          status: "PRORROGADO",
          decision,
          extendedEndDate: addDays(period.firstEndDate, 45),
          decidedAt: new Date(),
          decidedById: user.id,
          notes,
        },
      });
    } else if (decision === "DESLIGAR") {
      await prisma.$transaction([
        prisma.probationPeriod.update({
          where: { id },
          data: { status: "DESLIGADO", decision, decidedAt: new Date(), decidedById: user.id, notes },
        }),
        prisma.employee.update({
          where: { id: period.employeeId },
          data: { status: "DESLIGADO", terminationDate: new Date() },
        }),
        prisma.employeeMovement.create({
          data: { employeeId: period.employeeId, type: "DESLIGAMENTO", description: "Desligamento no período de experiência.", registeredById: user.id },
        }),
      ]);
    }

    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: `PROBATION_${decision}`,
      entity: "ProbationPeriod",
      entityId: id,
    });
  }
}
