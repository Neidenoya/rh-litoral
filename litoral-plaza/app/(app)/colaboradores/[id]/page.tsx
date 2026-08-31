import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { VacationCalculationService } from "@/lib/services/vacation-calculation.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  employeeStatusLabels,
  employeeStatusTone,
  employmentTypeLabels,
  movementTypeLabels,
  movementTypeTone,
  probationStatusLabels,
  probationStatusTone,
  documentTypeLabels,
} from "@/lib/utils/labels";
import { formatDate, formatDateLong } from "@/lib/utils/format";
import { calculateTenure, calculateAge } from "@/lib/utils/dates";
import { Pencil, FileText } from "lucide-react";

export const metadata: Metadata = { title: "Colaborador" };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value ?? "—"}</span>
    </div>
  );
}

export default async function ColaboradorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireModule("colaboradores");
  const { id } = await params;
  const employee = await EmployeeService.getById(user, id);
  if (!employee) notFound();

  const vacation = await VacationCalculationService.getEmployeeOverview(id);
  const tenure = calculateTenure(employee.hireDate);
  const canEdit = can(user.role, "colaboradores", "edit");

  return (
    <>
      <PageHeader
        title={employee.preferredName ?? employee.fullName}
        actions={
          canEdit && (
            <Link href={`/colaboradores/${id}/editar`} className="btn-primary">
              <Pencil className="h-4 w-4" /> Editar
            </Link>
          )
        }
      />

      {/* Cabeçalho do perfil */}
      <Card className="mb-4">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Avatar name={employee.fullName} src={employee.photoUrl} size="xl" />
          <div className="flex-1">
            <h2 className="font-heading text-xl font-bold text-foreground">{employee.fullName}</h2>
            <p className="text-muted-foreground">
              {employee.position?.name}
              {employee.area ? ` · ${employee.area.name}` : employee.department ? ` · ${employee.department.name}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone={employeeStatusTone[employee.status]}>{employeeStatusLabels[employee.status]}</Badge>
              <Badge tone="neutral">{employmentTypeLabels[employee.employmentType]}</Badge>
              <Badge tone="info">Matrícula {employee.employeeNumber}</Badge>
              <Badge tone="brand">{tenure.label} de casa</Badge>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Dados pessoais" />
          <div className="divide-y divide-border/60">
            <Row label="Nome completo" value={employee.fullName} />
            <Row label="Nome social" value={employee.preferredName} />
            <Row label="Nascimento" value={`${formatDate(employee.birthDate)} (${calculateAge(employee.birthDate)} anos)`} />
            <Row label="CPF" value={employee.cpf ?? "—"} />
            <Row label="E-mail" value={employee.corporateEmail} />
            <Row label="Telefone" value={employee.phone} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Dados profissionais" />
          <div className="divide-y divide-border/60">
            <Row label="Admissão" value={formatDateLong(employee.hireDate)} />
            <Row label="Tempo de empresa" value={tenure.label} />
            <Row label="Cargo" value={employee.position?.name} />
            <Row label="Função" value={employee.jobFunction} />
            <Row label="Jornada" value={employee.workSchedule} />
            <Row label="Centro de custo" value={employee.costCenter?.name} />
            <Row label="Gestor imediato" value={employee.manager ? (
              <Link href={`/colaboradores/${employee.manager.id}`} className="text-brand-600 hover:underline dark:text-brand-300">
                {employee.manager.fullName}
              </Link>
            ) : "—"} />
            {employee.terminationDate && <Row label="Desligamento" value={formatDate(employee.terminationDate)} />}
          </div>
        </Card>

        <Card>
          <CardHeader title="Estrutura organizacional" />
          <div className="divide-y divide-border/60">
            <Row label="Empresa" value={employee.company?.name} />
            <Row label="Unidade" value={employee.unit?.name} />
            <Row label="Departamento" value={employee.department?.name} />
            <Row label="Área" value={employee.area?.name} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Férias" description={`${vacation.totalRemaining} dia(s) disponíveis`} />
          {vacation.balances.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Sem períodos aquisitivos registrados.</p>
          ) : (
            <div className="space-y-3">
              {vacation.balances.map((b) => (
                <div key={b.balance.id} className="rounded-xl border border-border/60 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Período {formatDate(b.balance.acquisitionStart)} – {formatDate(b.balance.acquisitionEnd)}
                    </span>
                    {b.expiry.isExpired ? (
                      <Badge tone="danger">Vencido</Badge>
                    ) : b.expiry.isExpiringSoon ? (
                      <Badge tone="warning">A vencer</Badge>
                    ) : (
                      <Badge tone="success">Em dia</Badge>
                    )}
                  </div>
                  <div className="mt-1 flex gap-4 text-xs text-muted-foreground">
                    <span>Direito: {b.summary.entitled}</span>
                    <span>Gozados: {b.summary.used}</span>
                    <span>Agendados: {b.summary.scheduled}</span>
                    <span className="font-medium text-foreground">Disponível: {b.summary.remaining}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Equipe */}
      {employee.subordinates.length > 0 && (
        <Card className="mt-4">
          <CardHeader title={`Equipe direta (${employee.subordinates.length})`} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {employee.subordinates.map((s) => (
              <Link
                key={s.id}
                href={`/colaboradores/${s.id}`}
                className="flex items-center gap-3 rounded-xl border border-border/60 p-2 transition-colors hover:bg-muted"
              >
                <Avatar name={s.fullName} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{s.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.position?.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Experiência */}
      {employee.probationPeriods.length > 0 && (
        <Card className="mt-4">
          <CardHeader title="Contrato de experiência" />
          <div className="space-y-2">
            {employee.probationPeriods.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-border/60 p-3 text-sm">
                <span>
                  {formatDate(p.startDate)} → {formatDate(p.extendedEndDate ?? p.firstEndDate)}
                </span>
                <Badge tone={probationStatusTone[p.status]}>{probationStatusLabels[p.status]}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Movimentações */}
      <Card className="mt-4">
        <CardHeader title="Histórico de movimentações" />
        {employee.movements.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {employee.movements.map((m) => (
              <li key={m.id} className="relative">
                <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-card" />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={movementTypeTone[m.type]}>{movementTypeLabels[m.type]}</Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(m.effectiveDate)}</span>
                </div>
                <p className="mt-1 text-sm text-foreground">{m.description}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {/* Documentos */}
      <Card className="mt-4">
        <CardHeader title="Documentos" />
        {employee.documents.length === 0 ? (
          <EmptyState icon={FileText} title="Nenhum documento" description="Este colaborador ainda não possui documentos." />
        ) : (
          <ul className="divide-y divide-border/60">
            {employee.documents.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">{d.name}</span>
                  <Badge tone="neutral">{documentTypeLabels[d.type]}</Badge>
                </div>
                <div className="flex items-center gap-3">
                  {d.expiryDate && <span className="text-xs text-muted-foreground">Validade: {formatDate(d.expiryDate)}</span>}
                  <a href={`/api/documentos/${d.id}`} className="text-brand-600 hover:underline dark:text-brand-300">
                    Baixar
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
