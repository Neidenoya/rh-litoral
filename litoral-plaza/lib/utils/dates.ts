import {
  differenceInCalendarDays,
  differenceInYears,
  differenceInMonths,
  addYears,
  isSameDay,
  startOfDay,
  endOfDay,
  getMonth,
  getDate,
} from "date-fns";

/** Marcos de tempo de empresa (em anos) — doc 01 §9. */
export const TENURE_MILESTONES = [1, 2, 3, 5, 10, 15, 20, 25] as const;

/** Janelas de alerta do contrato de experiência (em dias) — doc 01 §10. */
export const PROBATION_ALERT_DAYS = [30, 15, 7] as const;

export interface Tenure {
  years: number;
  months: number; // meses além dos anos completos
  totalMonths: number;
  totalDays: number;
  label: string; // ex.: "3 anos e 2 meses"
}

/** Calcula o tempo de empresa entre a admissão e uma data de referência. */
export function calculateTenure(hireDate: Date, ref: Date = new Date()): Tenure {
  const start = startOfDay(hireDate);
  const end = startOfDay(ref);
  const years = Math.max(0, differenceInYears(end, start));
  const afterYears = addYears(start, years);
  const months = Math.max(0, differenceInMonths(end, afterYears));
  const totalMonths = Math.max(0, differenceInMonths(end, start));
  const totalDays = Math.max(0, differenceInCalendarDays(end, start));

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "ano" : "anos"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mês" : "meses"}`);
  if (parts.length === 0) parts.push(`${totalDays} ${totalDays === 1 ? "dia" : "dias"}`);

  return { years, months, totalMonths, totalDays, label: parts.join(" e ") };
}

/**
 * Retorna o próximo marco de tempo de empresa a ser completado e a data em
 * que isso ocorrerá. Se já passou do maior marco, retorna null.
 */
export function nextTenureMilestone(
  hireDate: Date,
  ref: Date = new Date(),
): { milestone: number; date: Date; daysUntil: number } | null {
  const completedYears = differenceInYears(startOfDay(ref), startOfDay(hireDate));
  const next = TENURE_MILESTONES.find((m) => m > completedYears);
  if (!next) return null;
  const date = addYears(startOfDay(hireDate), next);
  const daysUntil = differenceInCalendarDays(date, startOfDay(ref));
  return { milestone: next, date, daysUntil };
}

/**
 * Indica se hoje (ref) é exatamente um aniversário de empresa que atinge um
 * dos marcos definidos.
 */
export function isTenureMilestoneToday(hireDate: Date, ref: Date = new Date()): number | null {
  const years = differenceInYears(startOfDay(ref), startOfDay(hireDate));
  if (!TENURE_MILESTONES.includes(years as (typeof TENURE_MILESTONES)[number])) return null;
  const anniversary = addYears(startOfDay(hireDate), years);
  return isSameDay(anniversary, startOfDay(ref)) ? years : null;
}

/** Calcula a idade a partir da data de nascimento. */
export function calculateAge(birthDate: Date, ref: Date = new Date()): number {
  return differenceInYears(startOfDay(ref), startOfDay(birthDate));
}

/** Verifica se a data de nascimento faz aniversário na data de referência. */
export function isBirthdayOn(birthDate: Date, ref: Date = new Date()): boolean {
  return getMonth(birthDate) === getMonth(ref) && getDate(birthDate) === getDate(ref);
}

/** Verifica se o aniversário cai no mesmo mês da referência. */
export function isBirthdayInMonth(birthDate: Date, ref: Date = new Date()): boolean {
  return getMonth(birthDate) === getMonth(ref);
}

/**
 * Verifica se o aniversário cai na mesma semana da referência (semana de
 * domingo a sábado). Compara apenas mês/dia, ignorando o ano.
 */
export function isBirthdayInWeek(birthDate: Date, ref: Date = new Date()): boolean {
  const bdayThisYear = new Date(ref.getFullYear(), getMonth(birthDate), getDate(birthDate));
  const weekStart = startOfDay(new Date(ref));
  weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // domingo
  const weekEnd = endOfDay(new Date(weekStart));
  weekEnd.setDate(weekEnd.getDate() + 6); // sábado
  // considera também a virada de ano (aniversário no início de janeiro)
  const candidates = [
    bdayThisYear,
    new Date(ref.getFullYear() - 1, getMonth(birthDate), getDate(birthDate)),
    new Date(ref.getFullYear() + 1, getMonth(birthDate), getDate(birthDate)),
  ];
  return candidates.some((c) => c >= weekStart && c <= weekEnd);
}

/**
 * Próximo aniversário (dia/mês) a partir da referência, com dias restantes.
 */
export function nextBirthday(
  birthDate: Date,
  ref: Date = new Date(),
): { date: Date; daysUntil: number; turningAge: number } {
  const today = startOfDay(ref);
  let date = new Date(today.getFullYear(), getMonth(birthDate), getDate(birthDate));
  if (date < today) {
    date = new Date(today.getFullYear() + 1, getMonth(birthDate), getDate(birthDate));
  }
  const daysUntil = differenceInCalendarDays(date, today);
  const turningAge = date.getFullYear() - birthDate.getFullYear();
  return { date, daysUntil, turningAge };
}
