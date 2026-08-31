import { prisma } from "@/lib/db/prisma";
import {
  computeVacationSummary,
  vacationExpiryStatus,
  type VacationSummary,
} from "@/lib/utils/vacation";
import type { VacationBalance } from "@prisma/client";

export interface BalanceOverview {
  balance: VacationBalance;
  summary: VacationSummary;
  expiry: ReturnType<typeof vacationExpiryStatus>;
}

export interface EmployeeVacationOverview {
  totalRemaining: number;
  hasExpired: boolean;
  hasExpiringSoon: boolean;
  balances: BalanceOverview[];
}

/**
 * Serviço de cálculo de férias — encapsula as regras puras (utils/vacation)
 * e agrega a visão de saldo de um colaborador.
 */
export class VacationCalculationService {
  static overviewFromBalances(
    balances: VacationBalance[],
    ref: Date = new Date(),
  ): EmployeeVacationOverview {
    const details = balances.map((balance) => {
      const summary = computeVacationSummary(balance);
      const expiry = vacationExpiryStatus(balance, ref);
      return { balance, summary, expiry };
    });
    return {
      totalRemaining: details.reduce((s, d) => s + d.summary.remaining, 0),
      hasExpired: details.some((d) => d.expiry.isExpired),
      hasExpiringSoon: details.some((d) => d.expiry.isExpiringSoon),
      balances: details,
    };
  }

  static async getEmployeeOverview(
    employeeId: string,
    ref: Date = new Date(),
  ): Promise<EmployeeVacationOverview> {
    const balances = await prisma.vacationBalance.findMany({
      where: { employeeId },
      orderBy: { acquisitionStart: "desc" },
    });
    return this.overviewFromBalances(balances, ref);
  }

  /** Saldo disponível somando todos os períodos aquisitivos do colaborador. */
  static async availableDays(employeeId: string): Promise<number> {
    const overview = await this.getEmployeeOverview(employeeId);
    return overview.totalRemaining;
  }
}
