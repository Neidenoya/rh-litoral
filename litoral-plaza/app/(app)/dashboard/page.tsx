import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { DashboardService } from "@/lib/services/dashboard.service";
import { PeopleInsightsService } from "@/lib/services/people-insights.service";
import { VacationRepository } from "@/lib/repositories/vacation.repository";
import { AlertRepository } from "@/lib/repositories/alert.repository";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import {
  HeadcountLineChart,
  AdmTermBarChart,
  TurnoverAreaChart,
  AreaDistributionChart,
  TenurePieChart,
} from "@/components/charts/Charts";
import { monthsToLabel, formatPercent } from "@/lib/utils/format";
import { alertPriorityTone, alertTypeLabels } from "@/lib/utils/labels";
import {
  Users,
  UserPlus,
  UserMinus,
  Repeat,
  Briefcase,
  Palmtree,
  CalendarHeart,
  ClipboardCheck,
  Cake,
  Bell,
} from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireModule("dashboard");
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const now = new Date();

  const [summary, headcount, admTerm, turnover, distribution, tenure, birthdays, onVacation, alerts] =
    await Promise.all([
      DashboardService.getSummary(scopeIds),
      DashboardService.getHeadcountEvolution(scopeIds),
      DashboardService.getAdmissionsVsTerminations(scopeIds),
      DashboardService.getTurnoverEvolution(scopeIds),
      DashboardService.getDistributionByArea(scopeIds),
      DashboardService.getTenureDistribution(scopeIds),
      PeopleInsightsService.getBirthdays(scopeIds, now),
      VacationRepository.onVacationAt(now, scopeIds),
      AlertRepository.list({ status: "ABERTO", employeeIds: scopeIds, limit: 6 }),
    ]);

  const title =
    user.role === "GESTOR" ? "Painel da Equipe" : user.role === "COLABORADOR" ? "Meu Painel" : "Dashboard Executivo";

  return (
    <>
      <PageHeader title={title} description="Visão consolidada de pessoas em tempo real." />

      {/* Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Headcount" value={summary.headcount} icon={Users} tone="brand" hint="Colaboradores ativos" />
        <StatCard label="Admissões (12m)" value={summary.admissions12m} icon={UserPlus} tone="success" hint={`${summary.admissionsMonth} neste mês`} />
        <StatCard label="Desligamentos (12m)" value={summary.terminations12m} icon={UserMinus} tone="danger" hint={`${summary.terminationsMonth} neste mês`} />
        <StatCard label="Turnover (12m)" value={formatPercent(summary.turnover12m)} icon={Repeat} tone="warning" />
        <StatCard label="Vagas abertas" value={summary.openVacancies} icon={Briefcase} tone="info" />
        <StatCard label="De férias agora" value={summary.onVacationNow} icon={Palmtree} tone="info" />
        <StatCard label="Tempo médio de casa" value={monthsToLabel(summary.avgTenureMonths)} icon={CalendarHeart} tone="brand" />
        <StatCard label="Em experiência" value={summary.inProbation} icon={ClipboardCheck} tone="info" />
      </div>

      {/* Gráficos principais */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Evolução do Headcount" description="Últimos 12 meses" />
          <HeadcountLineChart data={headcount} />
        </Card>
        <Card>
          <CardHeader title="Admissões × Desligamentos" description="Últimos 12 meses" />
          <AdmTermBarChart data={admTerm} />
        </Card>
        <Card>
          <CardHeader title="Turnover mensal" description="Percentual sobre o headcount" />
          <TurnoverAreaChart data={turnover} />
        </Card>
        <Card>
          <CardHeader title="Tempo de empresa" description="Distribuição por faixa" />
          <TenurePieChart data={tenure} />
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader title="Distribuição por área" description="Colaboradores ativos" />
          <AreaDistributionChart data={distribution} />
        </Card>
      </div>

      {/* Painéis auxiliares */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Aniversariantes de hoje"
            action={<Link href="/aniversariantes" className="text-sm text-brand-600 hover:underline dark:text-brand-300">Ver todos</Link>}
          />
          {birthdays.today.length === 0 ? (
            <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Cake className="h-4 w-4" /> Nenhum aniversariante hoje.
            </p>
          ) : (
            <ul className="space-y-3">
              {birthdays.today.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Avatar name={p.fullName} src={p.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{p.preferredName ?? p.fullName}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.positionName}</p>
                  </div>
                  <span className="ml-auto text-lg">🎂</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="De férias agora"
            action={<Link href="/ferias" className="text-sm text-brand-600 hover:underline dark:text-brand-300">Ver férias</Link>}
          />
          {onVacation.length === 0 ? (
            <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Palmtree className="h-4 w-4" /> Ninguém de férias no momento.
            </p>
          ) : (
            <ul className="space-y-3">
              {onVacation.map((v) => (
                <li key={v.id} className="flex items-center gap-3">
                  <Avatar name={v.employee.fullName} src={v.employee.photoUrl} size="sm" />
                  <p className="truncate text-sm font-medium text-foreground">{v.employee.fullName}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Alertas recentes"
            action={<Link href="/alertas" className="text-sm text-brand-600 hover:underline dark:text-brand-300">Central</Link>}
          />
          {alerts.length === 0 ? (
            <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Bell className="h-4 w-4" /> Nenhum alerta em aberto.
            </p>
          ) : (
            <ul className="space-y-3">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-start gap-2">
                  <Badge tone={alertPriorityTone[a.priority]}>{alertTypeLabels[a.type]}</Badge>
                  <p className="min-w-0 flex-1 text-sm text-muted-foreground">{a.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
