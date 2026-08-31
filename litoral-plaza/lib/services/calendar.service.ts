import { prisma } from "@/lib/db/prisma";
import { calculateAge, calculateTenure } from "@/lib/utils/dates";
import { getMonth, getDate, isWithinInterval, startOfMonth, endOfMonth } from "date-fns";

export type CalendarEventKind = "ANIVERSARIO" | "TEMPO_EMPRESA" | "ADMISSAO" | "FERIAS" | "EXPERIENCIA";

export interface CalendarEvent {
  day: number;
  kind: CalendarEventKind;
  label: string;
  employeeId?: string;
}

/**
 * Serviço do calendário — consolida eventos de pessoas em um mês (doc 01 §15):
 * aniversários, tempo de empresa, admissões, férias e experiência.
 */
export class CalendarService {
  static async getMonthEvents(
    year: number,
    month: number, // 0-11
    restrictToIds?: string[],
  ): Promise<Record<number, CalendarEvent[]>> {
    if (restrictToIds && restrictToIds.length === 0) return {};
    const monthStart = startOfMonth(new Date(year, month, 1));
    const monthEnd = endOfMonth(monthStart);

    const [employees, vacations, probations] = await Promise.all([
      prisma.employee.findMany({
        where: { status: { not: "DESLIGADO" }, ...(restrictToIds ? { id: { in: restrictToIds } } : {}) },
        select: { id: true, fullName: true, birthDate: true, hireDate: true },
      }),
      prisma.vacationRequest.findMany({
        where: {
          status: "CONFIRMADA",
          startDate: { lte: monthEnd },
          endDate: { gte: monthStart },
          ...(restrictToIds ? { employeeId: { in: restrictToIds } } : {}),
        },
        include: { employee: { select: { id: true, fullName: true } } },
      }),
      prisma.probationPeriod.findMany({
        where: {
          status: { in: ["EM_ANDAMENTO", "PRORROGADO"] },
          ...(restrictToIds ? { employeeId: { in: restrictToIds } } : {}),
        },
        include: { employee: { select: { id: true, fullName: true } } },
      }),
    ]);

    const events: Record<number, CalendarEvent[]> = {};
    const push = (day: number, ev: CalendarEvent) => {
      (events[day] ??= []).push(ev);
    };

    for (const e of employees) {
      if (getMonth(e.birthDate) === month) {
        push(getDate(e.birthDate), {
          day: getDate(e.birthDate),
          kind: "ANIVERSARIO",
          label: `🎂 ${e.fullName} (${calculateAge(e.birthDate, new Date(year, month, getDate(e.birthDate)))} anos)`,
          employeeId: e.id,
        });
      }
      if (getMonth(e.hireDate) === month) {
        const day = getDate(e.hireDate);
        const years = calculateTenure(e.hireDate, new Date(year, month, day)).years;
        if (e.hireDate.getFullYear() === year) {
          push(day, { day, kind: "ADMISSAO", label: `Admissão: ${e.fullName}`, employeeId: e.id });
        } else if (years > 0) {
          push(day, { day, kind: "TEMPO_EMPRESA", label: `${years} ano(s): ${e.fullName}`, employeeId: e.id });
        }
      }
    }

    for (const v of vacations) {
      // Marca o início das férias no mês (se cair dentro dele).
      if (isWithinInterval(v.startDate, { start: monthStart, end: monthEnd })) {
        push(getDate(v.startDate), {
          day: getDate(v.startDate),
          kind: "FERIAS",
          label: `Início de férias: ${v.employee.fullName}`,
          employeeId: v.employee.id,
        });
      }
    }

    for (const p of probations) {
      const end = p.extendedEndDate ?? p.firstEndDate;
      if (isWithinInterval(end, { start: monthStart, end: monthEnd })) {
        push(getDate(end), {
          day: getDate(end),
          kind: "EXPERIENCIA",
          label: `Fim de experiência: ${p.employee.fullName}`,
          employeeId: p.employee.id,
        });
      }
    }

    return events;
  }
}
