import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { CalendarService, type CalendarEventKind } from "@/lib/services/calendar.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const metadata: Metadata = { title: "Calendário" };

const KIND_STYLE: Record<CalendarEventKind, string> = {
  ANIVERSARIO: "bg-brand-500/10 text-brand-700 dark:text-brand-300",
  TEMPO_EMPRESA: "bg-success/10 text-success",
  ADMISSAO: "bg-brand-900/10 text-brand-900 dark:bg-brand-300/10 dark:text-brand-200",
  FERIAS: "bg-warning/10 text-warning",
  EXPERIENCIA: "bg-danger/10 text-danger",
};

const LEGEND: { kind: CalendarEventKind; label: string }[] = [
  { kind: "ANIVERSARIO", label: "Aniversário" },
  { kind: "TEMPO_EMPRESA", label: "Tempo de empresa" },
  { kind: "ADMISSAO", label: "Admissão" },
  { kind: "FERIAS", label: "Férias" },
  { kind: "EXPERIENCIA", label: "Experiência" },
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireModule("calendario");
  const sp = await searchParams;
  const now = new Date();
  const year = Number(sp.year) || now.getFullYear();
  const month = sp.month !== undefined ? Number(sp.month) : now.getMonth();

  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const events = await CalendarService.getMonthEvents(year, month, scopeIds);

  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = first.getDay();
  const cells: (number | null)[] = [
    ...Array(startWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const prev = month === 0 ? { y: year - 1, m: 11 } : { y: year, m: month - 1 };
  const next = month === 11 ? { y: year + 1, m: 0 } : { y: year, m: month + 1 };
  const isToday = (d: number) => year === now.getFullYear() && month === now.getMonth() && d === now.getDate();

  return (
    <>
      <PageHeader
        title="Calendário"
        description="Aniversários, tempo de empresa, admissões, férias e experiência — consolidados."
        actions={
          <div className="flex items-center gap-2">
            <Link href={`/calendario?year=${prev.y}&month=${prev.m}`} className="btn-secondary h-9 w-9 p-0">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <span className="min-w-[9rem] text-center font-heading font-semibold capitalize text-foreground">
              {format(first, "MMMM 'de' yyyy", { locale: ptBR })}
            </span>
            <Link href={`/calendario?year=${next.y}&month=${next.m}`} className="btn-secondary h-9 w-9 p-0">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        {LEGEND.map((l) => (
          <span key={l.kind} className={`badge ${KIND_STYLE[l.kind]}`}>{l.label}</span>
        ))}
      </div>

      <Card className="p-2 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {WEEKDAYS.map((w) => (
            <div key={w} className="pb-2 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {w}
            </div>
          ))}
          {cells.map((day, i) => (
            <div
              key={i}
              className={`min-h-[90px] rounded-xl border p-1.5 sm:min-h-[110px] ${
                day ? "border-border/60 bg-card" : "border-transparent bg-transparent"
              }`}
            >
              {day && (
                <>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                      isToday(day) ? "bg-brand-500 text-white" : "text-muted-foreground"
                    }`}
                  >
                    {day}
                  </span>
                  <div className="mt-1 space-y-1">
                    {(events[day] ?? []).slice(0, 3).map((ev, j) => (
                      <p
                        key={j}
                        className={`truncate rounded px-1 py-0.5 text-[10px] leading-tight ${KIND_STYLE[ev.kind]}`}
                        title={ev.label}
                      >
                        {ev.label}
                      </p>
                    ))}
                    {(events[day]?.length ?? 0) > 3 && (
                      <p className="px-1 text-[10px] text-muted-foreground">+{(events[day]?.length ?? 0) - 3} mais</p>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
