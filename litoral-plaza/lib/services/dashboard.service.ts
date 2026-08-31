import { prisma } from "@/lib/db/prisma";
import { calculateTenure } from "@/lib/utils/dates";
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  format,
  isAfter,
  isWithinInterval,
} from "date-fns";
import { ptBR } from "date-fns/locale";

export interface DashboardSummary {
  headcount: number;
  admissionsMonth: number;
  admissions12m: number;
  terminationsMonth: number;
  terminations12m: number;
  turnover12m: number; // %
  openVacancies: number;
  onVacationNow: number;
  avgTenureMonths: number;
  inProbation: number;
}

export interface MonthlyPoint {
  month: string; // "ago/25"
  value: number;
}

export interface AdmTermPoint {
  month: string;
  admissoes: number;
  desligamentos: number;
}

export interface Distribution {
  label: string;
  value: number;
}

interface EmpLite {
  id: string;
  hireDate: Date;
  terminationDate: Date | null;
  status: string;
  areaName: string | null;
  departmentName: string | null;
}

export class DashboardService {
  private static async loadEmployees(restrictToIds?: string[]): Promise<EmpLite[]> {
    if (restrictToIds && restrictToIds.length === 0) return [];
    const rows = await prisma.employee.findMany({
      where: restrictToIds ? { id: { in: restrictToIds } } : undefined,
      select: {
        id: true,
        hireDate: true,
        terminationDate: true,
        status: true,
        area: { select: { name: true } },
        department: { select: { name: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      hireDate: r.hireDate,
      terminationDate: r.terminationDate,
      status: r.status,
      areaName: r.area?.name ?? null,
      departmentName: r.department?.name ?? null,
    }));
  }

  /** Colaborador estava ativo ao final de uma data de referência? */
  private static activeAt(e: EmpLite, ref: Date): boolean {
    if (isAfter(e.hireDate, ref)) return false;
    if (e.terminationDate && !isAfter(e.terminationDate, ref)) return false;
    return true;
  }

  static async getSummary(restrictToIds?: string[]): Promise<DashboardSummary> {
    const now = new Date();
    const employees = await this.loadEmployees(restrictToIds);
    const scopeFilter = restrictToIds ? { id: { in: restrictToIds } } : {};

    const monthStart = startOfMonth(now);
    const yearAgo = subMonths(now, 12);

    const active = employees.filter((e) => this.activeAt(e, now));
    const headcount = active.length;

    const admissionsMonth = employees.filter((e) => isWithinInterval(e.hireDate, { start: monthStart, end: now })).length;
    const admissions12m = employees.filter((e) => isWithinInterval(e.hireDate, { start: yearAgo, end: now })).length;
    const terminationsMonth = employees.filter(
      (e) => e.terminationDate && isWithinInterval(e.terminationDate, { start: monthStart, end: now }),
    ).length;
    const terminations12m = employees.filter(
      (e) => e.terminationDate && isWithinInterval(e.terminationDate, { start: yearAgo, end: now }),
    ).length;

    // Turnover 12m = média(adm, deslig) / headcount médio do período * 100
    const headcountYearAgo = employees.filter((e) => this.activeAt(e, yearAgo)).length;
    const avgHeadcount = Math.max(1, (headcount + headcountYearAgo) / 2);
    const turnover12m = ((admissions12m + terminations12m) / 2 / avgHeadcount) * 100;

    const avgTenureMonths =
      active.length === 0
        ? 0
        : Math.round(
            active.reduce((sum, e) => sum + calculateTenure(e.hireDate, now).totalMonths, 0) / active.length,
          );

    const [openVacancies, onVacationNow, inProbation] = await Promise.all([
      prisma.jobVacancy.count({ where: { status: { in: ["ABERTA", "EM_PROCESSO"] } } }),
      prisma.vacationRequest.count({
        where: {
          status: "CONFIRMADA",
          startDate: { lte: now },
          endDate: { gte: now },
          ...(restrictToIds ? { employee: scopeFilter } : {}),
        },
      }),
      prisma.probationPeriod.count({
        where: {
          status: { in: ["EM_ANDAMENTO", "PRORROGADO"] },
          ...(restrictToIds ? { employee: scopeFilter } : {}),
        },
      }),
    ]);

    return {
      headcount,
      admissionsMonth,
      admissions12m,
      terminationsMonth,
      terminations12m,
      turnover12m: Math.round(turnover12m * 10) / 10,
      openVacancies,
      onVacationNow,
      avgTenureMonths,
      inProbation,
    };
  }

  static async getHeadcountEvolution(restrictToIds?: string[]): Promise<MonthlyPoint[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const points: MonthlyPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const ref = endOfMonth(subMonths(now, i));
      const value = employees.filter((e) => this.activeAt(e, ref)).length;
      points.push({ month: format(ref, "MMM/yy", { locale: ptBR }), value });
    }
    return points;
  }

  static async getAdmissionsVsTerminations(restrictToIds?: string[]): Promise<AdmTermPoint[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const points: AdmTermPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const ref = subMonths(now, i);
      const start = startOfMonth(ref);
      const end = endOfMonth(ref);
      const admissoes = employees.filter((e) => isWithinInterval(e.hireDate, { start, end })).length;
      const desligamentos = employees.filter(
        (e) => e.terminationDate && isWithinInterval(e.terminationDate, { start, end }),
      ).length;
      points.push({ month: format(ref, "MMM/yy", { locale: ptBR }), admissoes, desligamentos });
    }
    return points;
  }

  static async getTurnoverEvolution(restrictToIds?: string[]): Promise<MonthlyPoint[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const points: MonthlyPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const ref = subMonths(now, i);
      const start = startOfMonth(ref);
      const end = endOfMonth(ref);
      const hcStart = employees.filter((e) => this.activeAt(e, start)).length || 1;
      const terms = employees.filter(
        (e) => e.terminationDate && isWithinInterval(e.terminationDate, { start, end }),
      ).length;
      points.push({ month: format(ref, "MMM/yy", { locale: ptBR }), value: Math.round((terms / hcStart) * 1000) / 10 });
    }
    return points;
  }

  static async getDistributionByArea(restrictToIds?: string[]): Promise<Distribution[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const map = new Map<string, number>();
    for (const e of employees) {
      if (!this.activeAt(e, now)) continue;
      const key = e.areaName ?? e.departmentName ?? "Sem área";
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }

  static async getDistributionByDepartment(restrictToIds?: string[]): Promise<Distribution[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const map = new Map<string, number>();
    for (const e of employees) {
      if (!this.activeAt(e, now)) continue;
      const key = e.departmentName ?? "Sem departamento";
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }

  static async getTenureDistribution(restrictToIds?: string[]): Promise<Distribution[]> {
    const employees = await this.loadEmployees(restrictToIds);
    const now = new Date();
    const buckets = [
      { label: "< 1 ano", min: 0, max: 12 },
      { label: "1 a 3 anos", min: 12, max: 36 },
      { label: "3 a 5 anos", min: 36, max: 60 },
      { label: "5 a 10 anos", min: 60, max: 120 },
      { label: "10+ anos", min: 120, max: Infinity },
    ];
    const result = buckets.map((b) => ({ label: b.label, value: 0 }));
    for (const e of employees) {
      if (!this.activeAt(e, now)) continue;
      const months = calculateTenure(e.hireDate, now).totalMonths;
      const idx = buckets.findIndex((b) => months >= b.min && months < b.max);
      if (idx >= 0) result[idx].value++;
    }
    return result;
  }
}
