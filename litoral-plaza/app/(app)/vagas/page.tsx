import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { prisma } from "@/lib/db/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { VacancyManager } from "@/components/vagas/VacancyManager";
import { differenceInCalendarDays } from "date-fns";
import { Briefcase, DoorOpen, Loader, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = { title: "Vagas" };

export default async function VagasPage() {
  const user = await requireModule("vagas");

  const [vacancies, byStatus, positions, managers] = await Promise.all([
    prisma.jobVacancy.findMany({
      include: { position: { select: { id: true, name: true } }, manager: { select: { id: true, fullName: true } } },
      orderBy: [{ status: "asc" }, { openedAt: "desc" }],
    }),
    prisma.jobVacancy.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.position.findMany({ orderBy: [{ level: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.employee.findMany({ where: { status: { not: "DESLIGADO" } }, orderBy: { fullName: "asc" }, select: { id: true, fullName: true } }),
  ]);

  const count = (s: string) => byStatus.find((b) => b.status === s)?._count._all ?? 0;
  const now = new Date();

  return (
    <>
      <PageHeader title="Vagas" description="Posições em aberto, em processo e preenchidas." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Abertas" value={count("ABERTA")} icon={DoorOpen} tone="info" />
        <StatCard label="Em processo" value={count("EM_PROCESSO")} icon={Loader} tone="warning" />
        <StatCard label="Preenchidas" value={count("PREENCHIDA")} icon={CheckCircle2} tone="success" />
        <StatCard label="Total" value={vacancies.length} icon={Briefcase} tone="brand" />
      </div>

      <VacancyManager
        canCreate={can(user.role, "vagas", "create")}
        canEdit={can(user.role, "vagas", "edit")}
        canDelete={can(user.role, "vagas", "delete")}
        positions={positions}
        managers={managers.map((m) => ({ id: m.id, name: m.fullName }))}
        vacancies={vacancies.map((v) => ({
          id: v.id,
          code: v.code,
          positionId: v.positionId,
          positionName: v.position.name,
          areaName: v.areaName,
          managerId: v.managerId,
          managerName: v.manager?.fullName ?? null,
          reason: v.reason,
          headcount: v.headcount,
          expectedFillDate: v.expectedFillDate ? v.expectedFillDate.toISOString() : null,
          status: v.status,
          notes: v.notes,
          openedAt: v.openedAt.toISOString(),
          overdue:
            !!v.expectedFillDate &&
            (v.status === "ABERTA" || v.status === "EM_PROCESSO") &&
            differenceInCalendarDays(v.expectedFillDate, now) < 0,
        }))}
      />
    </>
  );
}
