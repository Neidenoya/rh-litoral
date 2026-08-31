import { prisma } from "@/lib/db/prisma";

/** Opções para os selects do formulário de colaborador. */
export async function getEmployeeFormOptions() {
  const [companies, units, departments, areas, positions, costCenters, managers] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.unit.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.area.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, department: { select: { name: true } } },
    }),
    prisma.position.findMany({ orderBy: [{ level: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.costCenter.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.employee.findMany({
      where: { status: { not: "DESLIGADO" } },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, position: { select: { name: true } } },
    }),
  ]);

  return {
    companies,
    units,
    departments,
    areas: areas.map((a) => ({ id: a.id, name: `${a.name} · ${a.department.name}` })),
    positions,
    costCenters,
    managers: managers.map((m) => ({ id: m.id, name: `${m.fullName} — ${m.position?.name ?? ""}`.trim() })),
  };
}
