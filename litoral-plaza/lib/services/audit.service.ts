import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

/**
 * Serviço de auditoria — registra ações sensíveis (doc 01 §19, doc 03 §24).
 * Toda alteração relevante grava usuário, entidade, ação e valores anterior/novo.
 */
export class AuditService {
  static async record(params: {
    userId?: string | null;
    userEmail?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    changes?: { before?: unknown; after?: unknown } | null;
    ipAddress?: string | null;
  }): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          userId: params.userId ?? null,
          userEmail: params.userEmail ?? null,
          action: params.action,
          entity: params.entity,
          entityId: params.entityId ?? null,
          changes: (params.changes ?? undefined) as Prisma.InputJsonValue | undefined,
          ipAddress: params.ipAddress ?? null,
        },
      });
    } catch {
      // Auditoria nunca deve quebrar a operação principal.
    }
  }

  static async list(params: { entity?: string; limit?: number } = {}) {
    return prisma.auditLog.findMany({
      where: params.entity ? { entity: params.entity } : undefined,
      orderBy: { createdAt: "desc" },
      take: params.limit ?? 100,
      include: { user: { select: { name: true, email: true } } },
    });
  }
}
