import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { PeopleInsightsService } from "@/lib/services/people-insights.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/utils/format";
import { CalendarHeart } from "lucide-react";

export const metadata: Metadata = { title: "Tempo de Empresa" };

export default async function TempoDeEmpresaPage() {
  const user = await requireModule("tempo-empresa");
  const scopeIds = await EmployeeService.resolveScopeIds(user);

  const [upcoming, ranking] = await Promise.all([
    PeopleInsightsService.getUpcomingAnniversaries(scopeIds),
    PeopleInsightsService.getTenureRanking(scopeIds),
  ]);

  return (
    <>
      <PageHeader
        title="Tempo de Empresa"
        description="Marcos de casa (1, 2, 3, 5, 10, 15, 20 e 25 anos) e ranking por tempo de empresa."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Próximos marcos de empresa" />
          {upcoming.length === 0 ? (
            <EmptyState icon={CalendarHeart} title="Nenhum marco próximo" />
          ) : (
            <ul className="space-y-3">
              {upcoming.slice(0, 12).map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Avatar name={p.fullName} src={p.photoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/colaboradores/${p.id}`} className="truncate text-sm font-medium text-foreground hover:underline">
                      {p.fullName}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{p.positionName}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone="brand">{p.milestone} anos</Badge>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.milestoneDate ? formatDate(p.milestoneDate) : "—"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Ranking por tempo de casa" description="Colaboradores mais antigos" />
          <ol className="space-y-2">
            {ranking.slice(0, 15).map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
                  {i + 1}
                </span>
                <Avatar name={p.fullName} src={p.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/colaboradores/${p.id}`} className="truncate text-sm font-medium text-foreground hover:underline">
                    {p.fullName}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    Admissão em {formatDate(p.hireDate)}
                  </p>
                </div>
                <span className="text-right text-sm font-semibold text-brand-600 dark:text-brand-300">
                  {p.tenure.label}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
