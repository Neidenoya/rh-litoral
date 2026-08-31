import { prisma } from "@/lib/db/prisma";

/**
 * Repositório da estrutura organizacional (empresas, unidades, departamentos,
 * áreas, cargos, centros de custo) e das consultas de hierarquia.
 */
export const OrganizationRepository = {
  // --- Listagens ---
  companies: () => prisma.company.findMany({ orderBy: { name: "asc" } }),
  units: () =>
    prisma.unit.findMany({ orderBy: { name: "asc" }, include: { company: true } }),
  departments: () =>
    prisma.department.findMany({
      orderBy: { name: "asc" },
      include: { company: true, _count: { select: { areas: true, employees: true } } },
    }),
  areas: () =>
    prisma.area.findMany({
      orderBy: { name: "asc" },
      include: { department: true, _count: { select: { employees: true } } },
    }),
  positions: () =>
    prisma.position.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      include: { _count: { select: { employees: true } } },
    }),
  costCenters: () =>
    prisma.costCenter.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { employees: true } } },
    }),

  /**
   * IDs de todos os subordinados (diretos e indiretos) de um gestor, usando
   * CTE recursiva no PostgreSQL. Base do escopo de dados do perfil GESTOR
   * e da consulta de subárvore do organograma.
   */
  async descendantIds(managerId: string): Promise<string[]> {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      WITH RECURSIVE subtree AS (
        SELECT id FROM "Employee" WHERE "managerId" = ${managerId}
        UNION ALL
        SELECT e.id FROM "Employee" e
        INNER JOIN subtree s ON e."managerId" = s.id
      )
      SELECT id FROM subtree;
    `;
    return rows.map((r) => r.id);
  },

  /**
   * Detecta se atribuir `newManagerId` como gestor de `employeeId` criaria um
   * ciclo (o gestor não pode ser subordinado do próprio colaborador).
   */
  async wouldCreateCycle(employeeId: string, newManagerId: string): Promise<boolean> {
    if (employeeId === newManagerId) return true;
    const descendants = await this.descendantIds(employeeId);
    return descendants.includes(newManagerId);
  },
};
