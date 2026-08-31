import { prisma } from "@/lib/db/prisma";
import type { AlertPriority, AlertStatus, AlertType, Prisma } from "@prisma/client";

export interface AlertUpsert {
  dedupeKey: string;
  type: AlertType;
  priority: AlertPriority;
  title: string;
  message: string;
  dueDate?: Date | null;
  employeeId?: string | null;
  relatedId?: string | null;
}

export const AlertRepository = {
  /** Cria ou atualiza um alerta pela chave de deduplicação (idempotente). */
  async upsert(a: AlertUpsert) {
    return prisma.alert.upsert({
      where: { dedupeKey: a.dedupeKey },
      create: {
        dedupeKey: a.dedupeKey,
        type: a.type,
        priority: a.priority,
        title: a.title,
        message: a.message,
        dueDate: a.dueDate ?? null,
        employeeId: a.employeeId ?? null,
        relatedId: a.relatedId ?? null,
        status: "ABERTO",
      },
      // Atualiza conteúdo sem reabrir alertas já resolvidos.
      update: {
        priority: a.priority,
        title: a.title,
        message: a.message,
        dueDate: a.dueDate ?? null,
      },
    });
  },

  list(params: { status?: AlertStatus; type?: AlertType; employeeIds?: string[]; limit?: number } = {}) {
    const where: Prisma.AlertWhereInput = {};
    if (params.status) where.status = params.status;
    if (params.type) where.type = params.type;
    if (params.employeeIds) where.OR = [{ employeeId: { in: params.employeeIds } }, { employeeId: null }];
    return prisma.alert.findMany({
      where,
      include: { employee: { select: { id: true, fullName: true, photoUrl: true } } },
      orderBy: [{ priority: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
      take: params.limit ?? 200,
    });
  },

  countOpen(employeeIds?: string[]) {
    return prisma.alert.count({
      where: {
        status: "ABERTO",
        ...(employeeIds ? { OR: [{ employeeId: { in: employeeIds } }, { employeeId: null }] } : {}),
      },
    });
  },

  setStatus(id: string, status: AlertStatus) {
    return prisma.alert.update({
      where: { id },
      data: { status, resolvedAt: status === "RESOLVIDO" ? new Date() : null },
    });
  },
};
