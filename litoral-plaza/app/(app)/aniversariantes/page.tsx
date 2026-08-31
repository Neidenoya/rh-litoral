import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { PeopleInsightsService, type BirthdayPerson } from "@/lib/services/people-insights.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Cake } from "lucide-react";

export const metadata: Metadata = { title: "Aniversariantes" };

function PersonList({ people }: { people: BirthdayPerson[] }) {
  if (people.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">Nenhum aniversariante neste período.</p>;
  }
  return (
    <ul className="space-y-3">
      {people.map((p) => (
        <li key={p.id} className="flex items-center gap-3">
          <Avatar name={p.fullName} src={p.photoUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{p.preferredName ?? p.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {p.positionName}
              {p.areaName ? ` · ${p.areaName}` : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-brand-600 dark:text-brand-300">
              {String(p.day).padStart(2, "0")}/{String(p.month).padStart(2, "0")}
            </p>
            <p className="text-xs text-muted-foreground">{p.turningAge} anos</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function AniversariantesPage() {
  const user = await requireModule("aniversariantes");
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const { today, week, month } = await PeopleInsightsService.getBirthdays(scopeIds);

  return (
    <>
      <PageHeader title="Aniversariantes" description="Celebre com o time — aniversários de hoje, da semana e do mês." />

      {today.length > 0 && (
        <Card className="mb-4 border-brand-500/30 bg-gradient-to-br from-brand-500/5 to-transparent">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/10 text-2xl">🎉</span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                {today.length} aniversariante(s) hoje!
              </h2>
              <p className="text-sm text-muted-foreground">Não esqueça de parabenizar.</p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Hoje" description={`${today.length} pessoa(s)`} />
          {today.length === 0 ? (
            <EmptyState icon={Cake} title="Ninguém faz aniversário hoje" />
          ) : (
            <PersonList people={today} />
          )}
        </Card>
        <Card>
          <CardHeader title="Esta semana" description={`${week.length} pessoa(s)`} />
          <PersonList people={week} />
        </Card>
        <Card>
          <CardHeader title="Este mês" description={`${month.length} pessoa(s)`} />
          <PersonList people={month} />
        </Card>
      </div>
    </>
  );
}
