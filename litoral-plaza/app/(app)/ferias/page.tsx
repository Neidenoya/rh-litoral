import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { VacationRepository } from "@/lib/repositories/vacation.repository";
import { VacationService } from "@/lib/services/vacation.service";
import { VacationCalculationService } from "@/lib/services/vacation-calculation.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { VacationRequestForm, VacationActionButtons } from "@/components/ferias/VacationControls";
import { vacationStatusLabels, vacationStatusTone } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { Palmtree } from "lucide-react";

export const metadata: Metadata = { title: "Férias" };

export default async function FeriasPage() {
  const user = await requireModule("ferias");
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const isRh = user.role === "ADMIN" || user.role === "RH";
  const teamSet = scopeIds ? new Set(scopeIds) : null; // null = todos

  const [requests, myOverview] = await Promise.all([
    VacationRepository.listRequests({ employeeIds: scopeIds }),
    user.employeeId ? VacationCalculationService.getEmployeeOverview(user.employeeId) : Promise.resolve(null),
  ]);

  const withActions = requests.map((r) => {
    const isOwner = user.employeeId === r.employee.id;
    const isManager = user.role === "GESTOR" && (teamSet ? teamSet.has(r.employee.id) : true) && !isOwner;
    const actions = VacationService.availableActions({ status: r.status, isRh, isManager, isOwner });
    const isApprovalPending =
      actions.some((a) => a === "APROVAR" || a === "CONFIRMAR") &&
      ["SOLICITADA", "APROVADA_GESTOR", "APROVADA_RH"].includes(r.status);
    return { r, actions, isApprovalPending };
  });

  const pending = withActions.filter((x) => x.isApprovalPending);

  const RequestCard = ({ r, actions }: (typeof withActions)[number]) => (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/colaboradores/${r.employee.id}`} className="font-medium text-foreground hover:underline">
            {r.employee.fullName}
          </Link>
          <Badge tone={vacationStatusTone[r.status]}>{vacationStatusLabels[r.status]}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatDate(r.startDate)} a {formatDate(r.endDate)} · {r.days} dias
          {r.employee.area ? ` · ${r.employee.area.name}` : ""}
        </p>
      </div>
      <VacationActionButtons requestId={r.id} actions={actions} />
    </Card>
  );

  return (
    <>
      <PageHeader
        title="Férias"
        description="Solicitação e aprovação de férias — fluxo Colaborador → Gestor → RH → Confirmação."
        actions={
          can(user.role, "ferias", "create") && user.employeeId ? (
            <VacationRequestForm availableDays={myOverview?.totalRemaining ?? 0} />
          ) : undefined
        }
      />

      {myOverview && (
        <Card className="mb-4">
          <CardHeader title="Meu saldo de férias" description={`${myOverview.totalRemaining} dia(s) disponíveis`} />
          {myOverview.balances.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem períodos aquisitivos registrados.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myOverview.balances.map((b) => (
                <div key={b.balance.id} className="rounded-xl border border-border/60 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      até {formatDate(b.balance.concessiveDeadline)}
                    </span>
                    {b.expiry.isExpired ? (
                      <Badge tone="danger">Vencido</Badge>
                    ) : b.expiry.isExpiringSoon ? (
                      <Badge tone="warning">A vencer</Badge>
                    ) : (
                      <Badge tone="success">Em dia</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-lg font-bold text-foreground">{b.summary.remaining} dias</p>
                  <p className="text-xs text-muted-foreground">de {b.summary.entitled} de direito</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {pending.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
            Aguardando você ({pending.length})
          </h2>
          <div className="space-y-3">{pending.map((x) => <RequestCard key={x.r.id} {...x} />)}</div>
        </div>
      )}

      <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Todas as solicitações</h2>
      {withActions.length === 0 ? (
        <EmptyState icon={Palmtree} title="Nenhuma solicitação de férias" description="As solicitações aparecerão aqui." />
      ) : (
        <div className="space-y-3">{withActions.map((x) => <RequestCard key={x.r.id} {...x} />)}</div>
      )}
    </>
  );
}
