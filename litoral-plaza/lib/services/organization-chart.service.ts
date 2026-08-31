import { prisma } from "@/lib/db/prisma";
import { OrganizationRepository } from "@/lib/repositories/organization.repository";
import type { EmployeeStatus } from "@prisma/client";

export interface OrgNode {
  id: string;
  fullName: string;
  preferredName: string | null;
  positionName: string;
  areaName: string | null;
  departmentName: string | null;
  photoUrl: string | null;
  status: EmployeeStatus;
  managerId: string | null;
  childrenCount: number;
}

export interface OrgChartFilters {
  companyId?: string;
  unitId?: string;
  departmentId?: string;
  areaId?: string;
  positionId?: string;
  rootManagerId?: string; // limita a subárvore de um gestor (escopo)
}

/**
 * Serviço do organograma — deriva a hierarquia da relação
 * COLABORADOR → GESTOR (doc 01 §6). O organograma é uma projeção, não uma
 * entidade própria.
 */
export class OrganizationChartService {
  /** Retorna todos os nós (colaboradores ativos) para montar o organograma. */
  static async getNodes(filters: OrgChartFilters = {}): Promise<OrgNode[]> {
    let subtreeIds: string[] | undefined;
    if (filters.rootManagerId) {
      const desc = await OrganizationRepository.descendantIds(filters.rootManagerId);
      subtreeIds = [filters.rootManagerId, ...desc];
    }

    const employees = await prisma.employee.findMany({
      where: {
        status: { not: "DESLIGADO" },
        ...(subtreeIds ? { id: { in: subtreeIds } } : {}),
        ...(filters.companyId ? { companyId: filters.companyId } : {}),
        ...(filters.unitId ? { unitId: filters.unitId } : {}),
        ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
        ...(filters.areaId ? { areaId: filters.areaId } : {}),
        ...(filters.positionId ? { positionId: filters.positionId } : {}),
      },
      select: {
        id: true,
        fullName: true,
        preferredName: true,
        photoUrl: true,
        status: true,
        managerId: true,
        position: { select: { name: true } },
        area: { select: { name: true } },
        department: { select: { name: true } },
        _count: { select: { subordinates: true } },
      },
      orderBy: { fullName: "asc" },
    });

    return employees.map((e) => ({
      id: e.id,
      fullName: e.fullName,
      preferredName: e.preferredName,
      positionName: e.position?.name ?? "—",
      areaName: e.area?.name ?? null,
      departmentName: e.department?.name ?? null,
      photoUrl: e.photoUrl,
      status: e.status,
      managerId: e.managerId,
      childrenCount: e._count.subordinates,
    }));
  }

  /**
   * Monta a árvore hierárquica a partir da lista plana de nós.
   * Nós cujo gestor não está no conjunto (ex.: filtro aplicado) viram raízes.
   */
  static buildTree(nodes: OrgNode[]): (OrgNode & { children: OrgNode[] })[] {
    const map = new Map<string, OrgNode & { children: OrgNode[] }>();
    nodes.forEach((n) => map.set(n.id, { ...n, children: [] }));

    const roots: (OrgNode & { children: OrgNode[] })[] = [];
    map.forEach((node) => {
      const parent = node.managerId ? map.get(node.managerId) : undefined;
      if (parent) parent.children.push(node);
      else roots.push(node);
    });
    return roots;
  }
}
