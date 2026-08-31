import { differenceInCalendarDays, startOfDay } from "date-fns";

/**
 * Regras de cálculo de férias (modelo CLT simplificado).
 *
 * - Cada período aquisitivo (12 meses trabalhados) gera direito a 30 dias.
 * - O período concessivo é o prazo (12 meses seguintes) para gozar as férias.
 * - Férias "vencidas" = não gozadas até o fim do período concessivo.
 */

export interface VacationBalanceLike {
  entitledDays: number;
  usedDays: number;
  scheduledDays: number;
  concessiveDeadline: Date;
}

export interface VacationSummary {
  entitled: number;
  used: number;
  scheduled: number;
  /** Dias ainda disponíveis para agendar. */
  remaining: number;
}

export function computeVacationSummary(balance: VacationBalanceLike): VacationSummary {
  const entitled = Math.max(0, balance.entitledDays);
  const used = Math.max(0, balance.usedDays);
  const scheduled = Math.max(0, balance.scheduledDays);
  const remaining = Math.max(0, entitled - used - scheduled);
  return { entitled, used, scheduled, remaining };
}

export interface VacationExpiry {
  daysToDeadline: number;
  /** Já venceu (passou do período concessivo com saldo em aberto). */
  isExpired: boolean;
  /** Está a menos de `warningDays` dias de vencer (padrão 90). */
  isExpiringSoon: boolean;
}

export function vacationExpiryStatus(
  balance: VacationBalanceLike,
  ref: Date = new Date(),
  warningDays = 90,
): VacationExpiry {
  const { remaining } = computeVacationSummary(balance);
  const daysToDeadline = differenceInCalendarDays(
    startOfDay(balance.concessiveDeadline),
    startOfDay(ref),
  );
  const hasOpenBalance = remaining > 0;
  const isExpired = hasOpenBalance && daysToDeadline < 0;
  const isExpiringSoon = hasOpenBalance && daysToDeadline >= 0 && daysToDeadline <= warningDays;
  return { daysToDeadline, isExpired, isExpiringSoon };
}

/**
 * Conta os dias de férias de um intervalo (inclusivo nas duas pontas),
 * como usado no cálculo de saldo. Ex.: 01/03 a 30/03 = 30 dias.
 */
export function countVacationDays(start: Date, end: Date): number {
  const days = differenceInCalendarDays(startOfDay(end), startOfDay(start)) + 1;
  return Math.max(0, days);
}

/**
 * Valida uma solicitação de férias contra o saldo disponível e as datas.
 * Retorna a lista de erros (vazia = válida).
 */
export function validateVacationRequest(params: {
  start: Date;
  end: Date;
  requestedDays: number;
  availableDays: number;
  minDays?: number;
}): string[] {
  const errors: string[] = [];
  const { start, end, requestedDays, availableDays, minDays = 5 } = params;

  if (start > end) {
    errors.push("A data de início deve ser anterior ou igual à data de término.");
  }
  const computed = countVacationDays(start, end);
  if (computed !== requestedDays) {
    errors.push(
      `A quantidade de dias (${requestedDays}) não corresponde ao intervalo informado (${computed}).`,
    );
  }
  if (requestedDays < minDays) {
    errors.push(`O período mínimo de férias é de ${minDays} dias.`);
  }
  if (requestedDays > availableDays) {
    errors.push(
      `Saldo insuficiente: solicitados ${requestedDays} dias, disponíveis ${availableDays}.`,
    );
  }
  return errors;
}
