import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { ProbationService } from "@/lib/services/probation.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { ProbationDecisionButtons } from "@/components/experiencia/ProbationDecision";
import { probationStatusLabels, probationStatusTone } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { differenceInCalendarDays } from "date-fns";
import { ClipboardCheck } from "lucide-react";

export const metadata: Metadata = { title: "Experiência" };

export default async function ExperienciaPage() {
  const user = await requireModule("experiencia");
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const periods = await ProbationService.list(scopeIds);
  const canDecide = can(user.role, "experiencia", "approve");

  const active = periods.filter((p) => p.status === "EM_ANDAMENTO" || p.status === "PRORROGADO");
  const closed = periods.filter((p) => p.status === "EFETIVADO" || p.status === "DESLIGADO");

  const Item = ({ p }: { p: (typeof periods)[number] }) => {
    const end = p.extendedEndDate ?? p.firstEndDate;
    const days = differenceInCalendarDays(end, new Date());
    const open = p.status === "EM_ANDAMENTO" || p.status === "PRORROGADO";
    return (
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Avatar name={p.employee.fullName} src={p.employee.photoUrl} size="md" />
          <div>
            <Link href={`/colaboradores/${p.employee.id}`} className="font-medium text-foreground hover:underline">
              {p.employee.fullName}
            </Link>
            <p className="text-xs text-muted-foreground">
              {p.employee.position?.name}
              {p.employee.area ? ` · ${p.employee.area.name}` : ""}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDate(p.startDate)} → {formatDate(end)}
              {open && (
                <span className={days <= 7 ? "text-danger" : days <= 15 ? "text-warning" : "text-muted-foreground"}>
                  {" "}· {days >= 0 ? `${days} dia(s) restante(s)` : "vencido"}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={probationStatusTone[p.status]}>{probationStatusLabels[p.status]}</Badge>
          {open && canDecide && <ProbationDecisionButtons id={p.id} />}
        </div>
      </Card>
    );
  };

  return (
    <>
      <PageHeader
        title="Experiência"
        description="Contratos de experiência com alertas de 30, 15 e 7 dias e decisão (efetivar, prorrogar ou desligar)."
      />

      <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Em andamento ({active.length})</h2>
      {active.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Nenhum contrato de experiência em andamento" />
      ) : (
        <div className="space-y-3">{active.map((p) => <Item key={p.id} p={p} />)}</div>
      )}

      {closed.length > 0 && (
        <>
          <h2 className="mb-3 mt-6 font-heading text-lg font-semibold text-foreground">Concluídos</h2>
          <div className="space-y-3">{closed.map((p) => <Item key={p.id} p={p} />)}</div>
        </>
      )}
    </>
  );
}
