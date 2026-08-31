import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { DashboardService } from "@/lib/services/dashboard.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { HeadcountLineChart, TurnoverAreaChart, TenurePieChart } from "@/components/charts/Charts";
import { monthsToLabel, formatPercent, formatNumber } from "@/lib/utils/format";
import { Users, Repeat, UserPlus, UserMinus } from "lucide-react";

export const metadata: Metadata = { title: "Indicadores" };

function DistributionTable({ data, total }: { data: { label: string; value: number }[]; total: number }) {
  return (
    <div className="space-y-2">
      {data.map((d) => {
        const pct = total > 0 ? (d.value / total) * 100 : 0;
        return (
          <div key={d.label}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="text-foreground">{d.label}</span>
              <span className="text-muted-foreground">
                {d.value} ({formatPercent(pct, 0)})
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default async function IndicadoresPage() {
  const user = await requireModule("indicadores");
  const scopeIds = await EmployeeService.resolveScopeIds(user);

  const [summary, headcount, turnover, byDept, byArea, tenure] = await Promise.all([
    DashboardService.getSummary(scopeIds),
    DashboardService.getHeadcountEvolution(scopeIds),
    DashboardService.getTurnoverEvolution(scopeIds),
    DashboardService.getDistributionByDepartment(scopeIds),
    DashboardService.getDistributionByArea(scopeIds),
    DashboardService.getTenureDistribution(scopeIds),
  ]);

  return (
    <>
      <PageHeader title="Indicadores" description="Indicadores gerenciais de pessoas." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Headcount" value={formatNumber(summary.headcount)} icon={Users} tone="brand" />
        <StatCard label="Turnover (12m)" value={formatPercent(summary.turnover12m)} icon={Repeat} tone="warning" />
        <StatCard label="Admissões (12m)" value={summary.admissions12m} icon={UserPlus} tone="success" />
        <StatCard label="Desligamentos (12m)" value={summary.terminations12m} icon={UserMinus} tone="danger" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Evolução do headcount" description="Últimos 12 meses" />
          <HeadcountLineChart data={headcount} />
        </Card>
        <Card>
          <CardHeader title="Turnover mensal" />
          <TurnoverAreaChart data={turnover} />
        </Card>
        <Card>
          <CardHeader title="Headcount por departamento" />
          <DistributionTable data={byDept} total={summary.headcount} />
        </Card>
        <Card>
          <CardHeader title="Headcount por área" />
          <DistributionTable data={byArea} total={summary.headcount} />
        </Card>
        <Card>
          <CardHeader title="Distribuição por tempo de empresa" description={`Tempo médio: ${monthsToLabel(summary.avgTenureMonths)}`} />
          <TenurePieChart data={tenure} />
        </Card>
        <Card>
          <CardHeader title="Resumo operacional" />
          <div className="grid grid-cols-2 gap-4">
            <StatCard label="Vagas abertas" value={summary.openVacancies} tone="info" />
            <StatCard label="De férias agora" value={summary.onVacationNow} tone="info" />
            <StatCard label="Em experiência" value={summary.inProbation} tone="info" />
            <StatCard label="Tempo médio" value={monthsToLabel(summary.avgTenureMonths)} tone="brand" />
          </div>
        </Card>
      </div>
    </>
  );
}
