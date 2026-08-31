import { prisma } from "@/lib/db/prisma";
import { AuditService } from "./audit.service";
import type { OrgEntityType } from "@/lib/validations/admin";
import type { SessionUser } from "@/lib/auth/session";

/** Mensagem de bloqueio de exclusão quando há vínculos. */
class InUseError extends Error {}

export class AdminService {
  // ----- Estrutura organizacional -----
  static async saveOrgEntity(
    user: SessionUser,
    type: OrgEntityType,
    id: string | null,
    data: Record<string, unknown>,
  ) {
    const model = this.model(type);
    let result;
    if (id) {
      result = await (model as { update: (a: unknown) => Promise<{ id: string }> }).update({
        where: { id },
        data,
      });
    } else {
      result = await (model as { create: (a: unknown) => Promise<{ id: string }> }).create({ data });
    }
    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: id ? "UPDATE" : "CREATE",
      entity: this.entityName(type),
      entityId: result.id,
    });
    return result;
  }

  static async deleteOrgEntity(user: SessionUser, type: OrgEntityType, id: string) {
    // Trava: não excluir itens em uso.
    const blockers = await this.usageCount(type, id);
    if (blockers > 0) {
      throw new InUseError(
        `Não é possível excluir: existem ${blockers} registro(s) vinculado(s). Reatribua-os antes de excluir.`,
      );
    }
    await (this.model(type) as { delete: (a: unknown) => Promise<unknown> }).delete({ where: { id } });
    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: "DELETE",
      entity: this.entityName(type),
      entityId: id,
    });
  }

  private static async usageCount(type: OrgEntityType, id: string): Promise<number> {
    switch (type) {
      case "company":
        return prisma.employee.count({ where: { companyId: id } });
      case "unit":
        return prisma.employee.count({ where: { unitId: id } });
      case "department":
        return (
          (await prisma.employee.count({ where: { departmentId: id } })) +
          (await prisma.area.count({ where: { departmentId: id } }))
        );
      case "area":
        return prisma.employee.count({ where: { areaId: id } });
      case "position":
        return prisma.employee.count({ where: { positionId: id } });
      case "costCenter":
        return prisma.employee.count({ where: { costCenterId: id } });
    }
  }

  private static model(type: OrgEntityType) {
    return {
      company: prisma.company,
      unit: prisma.unit,
      department: prisma.department,
      area: prisma.area,
      position: prisma.position,
      costCenter: prisma.costCenter,
    }[type];
  }

  private static entityName(type: OrgEntityType) {
    return {
      company: "Company",
      unit: "Unit",
      department: "Department",
      area: "Area",
      position: "Position",
      costCenter: "CostCenter",
    }[type];
  }

  static isInUseError(e: unknown): e is InUseError {
    return e instanceof InUseError;
  }
}
