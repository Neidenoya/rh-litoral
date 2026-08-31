import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { vacancyStatusLabels, vacancyStatusTone } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { differenceInCalendarDays } from "date-fns";
import { Briefcase, DoorOpen, Loader, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = { title: "Vagas" };

export default async function VagasPage() {
  await requireModule("vagas");

  const [vacancies, byStatus] = await Promise.all([
    prisma.jobVacancy.findMany({
      include: { position: { select: { name: true } }, manager: { select: { fullName: true } } },
      orderBy: [{ status: "asc" }, { openedAt: "desc" }],
    }),
    prisma.jobVacancy.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const count = (s: string) => byStatus.find((b) => b.status === s)?._count._all ?? 0;

  return (
    <>
      <PageHeader title="Vagas" description="Posições em aberto, em processo e preenchidas." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Abertas" value={count("ABERTA")} icon={DoorOpen} tone="info" />
        <StatCard label="Em processo" value={count("EM_PROCESSO")} icon={Loader} tone="warning" />
        <StatCard label="Preenchidas" value={count("PREENCHIDA")} icon={CheckCircle2} tone="success" />
        <StatCard label="Total" value={vacancies.length} icon={Briefcase} tone="brand" />
      </div>

      {vacancies.length === 0 ? (
        <EmptyState icon={Briefcase} title="Nenhuma vaga cadastrada" />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {vacancies.map((v) => {
            const overdue =
              v.expectedFillDate &&
              (v.status === "ABERTA" || v.status === "EM_PROCESSO") &&
              differenceInCalendarDays(v.expectedFillDate, new Date()) < 0;
            return (
              <Card key={v.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{v.position.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {v.code} · {v.areaName ?? "—"}
                    </p>
                  </div>
                  <Badge tone={vacancyStatusTone[v.status]}>{vacancyStatusLabels[v.status]}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <span>Motivo: {v.reason}</span>
                  <span>Posições: {v.headcount}</span>
                  <span>Aberta em: {formatDate(v.openedAt)}</span>
                  <span className={overdue ? "text-danger" : ""}>
                    Previsão: {v.expectedFillDate ? formatDate(v.expectedFillDate) : "—"}
                    {overdue ? " (vencida)" : ""}
                  </span>
                  {v.manager && <span className="col-span-2">Gestor: {v.manager.fullName}</span>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
