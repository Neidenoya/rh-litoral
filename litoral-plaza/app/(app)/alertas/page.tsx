import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { AlertRepository } from "@/lib/repositories/alert.repository";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ResolveButton, RegenerateButton } from "@/components/alertas/AlertControls";
import { alertPriorityLabels, alertPriorityTone, alertTypeLabels } from "@/lib/utils/labels";
import { formatDate, fromNow } from "@/lib/utils/format";
import { BellOff, BellRing } from "lucide-react";
import type { AlertStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Alertas" };

const STATUS_TABS: { key: AlertStatus; label: string }[] = [
  { key: "ABERTO", label: "Abertos" },
  { key: "RESOLVIDO", label: "Resolvidos" },
];

export default async function AlertasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireModule("alertas");
  const sp = await searchParams;
  const status = (sp.status as AlertStatus) || "ABERTO";
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const canEdit = can(user.role, "alertas", "edit");

  const alerts = await AlertRepository.list({ status, employeeIds: scopeIds, limit: 300 });

  return (
    <>
      <PageHeader
        title="Central de Alertas"
        description="Férias, aniversários, tempo de empresa, experiência, documentos, aprovações e vagas."
        actions={canEdit && <RegenerateButton />}
      />

      <div className="mb-4 flex gap-2">
        {STATUS_TABS.map((t) => (
          <Link
            key={t.key}
            href={`/alertas?status=${t.key}`}
            className={`btn ${status === t.key ? "bg-brand-500 text-white" : "btn-secondary"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {alerts.length === 0 ? (
        <EmptyState
          icon={status === "ABERTO" ? BellOff : BellRing}
          title={status === "ABERTO" ? "Nenhum alerta em aberto" : "Nenhum alerta resolvido"}
          description={status === "ABERTO" ? "Tudo em dia por aqui." : undefined}
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <Card key={a.id} className="flex items-start gap-4 p-4">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  a.priority === "CRITICO" ? "bg-danger" : a.priority === "ATENCAO" ? "bg-warning" : "bg-brand-500"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">{a.title}</span>
                  <Badge tone={alertPriorityTone[a.priority]}>{alertPriorityLabels[a.priority]}</Badge>
                  <Badge tone="neutral">{alertTypeLabels[a.type]}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{a.message}</p>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {a.dueDate && <span>Prazo: {formatDate(a.dueDate)}</span>}
                  {a.employee && (
                    <Link href={`/colaboradores/${a.employee.id}`} className="text-brand-600 hover:underline dark:text-brand-300">
                      {a.employee.fullName}
                    </Link>
                  )}
                  <span>Criado {fromNow(a.createdAt)}</span>
                </div>
              </div>
              {canEdit && status === "ABERTO" && <ResolveButton id={a.id} />}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
