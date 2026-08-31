import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { OrganizationRepository } from "@/lib/repositories/organization.repository";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { EmployeesTable, type EmployeeRow } from "@/components/colaboradores/EmployeesTable";
import { ColaboradoresFilters } from "@/components/colaboradores/ColaboradoresFilters";
import { UserPlus, Users } from "lucide-react";
import type { EmployeeStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Colaboradores" };

const PAGE_SIZE = 20;

export default async function ColaboradoresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireModule("colaboradores");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [departments, areas, positions] = await Promise.all([
    OrganizationRepository.departments(),
    OrganizationRepository.areas(),
    OrganizationRepository.positions(),
  ]);

  const { items, total } = await EmployeeService.list(
    user,
    {
      search: sp.search,
      departmentId: sp.departmentId,
      areaId: sp.areaId,
      positionId: sp.positionId,
      status: sp.status as EmployeeStatus | undefined,
    },
    { page, pageSize: PAGE_SIZE },
  );

  const rows: EmployeeRow[] = items.map((e) => ({
    id: e.id,
    fullName: e.fullName,
    preferredName: e.preferredName,
    employeeNumber: e.employeeNumber,
    positionName: e.position?.name ?? "—",
    departmentName: e.department?.name ?? null,
    areaName: e.area?.name ?? null,
    managerName: e.manager?.fullName ?? null,
    photoUrl: e.photoUrl,
    status: e.status,
  }));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const buildPageHref = (p: number) => {
    const next = new URLSearchParams(sp as Record<string, string>);
    next.set("page", String(p));
    return `/colaboradores?${next.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Colaboradores"
        description={`${total} colaborador(es) na sua visão.`}
        actions={
          can(user.role, "colaboradores", "create") && (
            <Link href="/colaboradores/novo" className="btn-primary">
              <UserPlus className="h-4 w-4" /> Novo colaborador
            </Link>
          )
        }
      />

      <ColaboradoresFilters
        departments={departments.map((d) => ({ id: d.id, name: d.name }))}
        areas={areas.map((a) => ({ id: a.id, name: a.name }))}
        positions={positions.map((p) => ({ id: p.id, name: p.name }))}
      />

      {rows.length === 0 ? (
        <EmptyState icon={Users} title="Nenhum colaborador encontrado" description="Ajuste os filtros ou cadastre um novo colaborador." />
      ) : (
        <>
          <EmployeesTable data={rows} />
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Página {page} de {totalPages}
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link href={buildPageHref(page - 1)} className="btn-secondary">
                    Anterior
                  </Link>
                )}
                {page < totalPages && (
                  <Link href={buildPageHref(page + 1)} className="btn-secondary">
                    Próxima
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
