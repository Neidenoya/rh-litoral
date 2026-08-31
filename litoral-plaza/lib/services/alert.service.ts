import { prisma } from "@/lib/db/prisma";
import { AlertRepository } from "@/lib/repositories/alert.repository";
import { computeVacationSummary, vacationExpiryStatus } from "@/lib/utils/vacation";
import { nextTenureMilestone, isBirthdayOn, calculateAge } from "@/lib/utils/dates";
import { differenceInCalendarDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Serviço de alertas (doc 01 §14). Gera alertas de forma idempotente a partir
 * do estado atual dos dados; cada alerta tem uma chave de deduplicação.
 */
export class AlertService {
  static async generateAll(ref: Date = new Date()): Promise<number> {
    let count = 0;
    count += await this.generateVacationAlerts(ref);
    count += await this.generateBirthdayAlerts(ref);
    count += await this.generateTenureAlerts(ref);
    count += await this.generateProbationAlerts(ref);
    count += await this.generateDocumentAlerts(ref);
    count += await this.generateApprovalAlerts();
    count += await this.generateVacancyAlerts(ref);
    return count;
  }

  private static async generateVacationAlerts(ref: Date): Promise<number> {
    const balances = await prisma.vacationBalance.findMany({
      include: { employee: { select: { id: true, fullName: true, status: true } } },
    });
    let n = 0;
    for (const b of balances) {
      if (b.employee.status === "DESLIGADO") continue;
      const summary = computeVacationSummary(b);
      if (summary.remaining <= 0) continue;
      const expiry = vacationExpiryStatus(b, ref);
      if (expiry.isExpired) {
        await AlertRepository.upsert({
          dedupeKey: `ferias-vencida:${b.id}`,
          type: "FERIAS",
          priority: "CRITICO",
          title: "Férias vencidas",
          message: `${b.employee.fullName} tem ${summary.remaining} dia(s) de férias vencidos (limite em ${format(b.concessiveDeadline, "dd/MM/yyyy")}).`,
          dueDate: b.concessiveDeadline,
          employeeId: b.employee.id,
          relatedId: b.id,
        });
        n++;
      } else if (expiry.isExpiringSoon) {
        await AlertRepository.upsert({
          dedupeKey: `ferias-a-vencer:${b.id}`,
          type: "FERIAS",
          priority: "ATENCAO",
          title: "Férias próximas do vencimento",
          message: `${b.employee.fullName} precisa gozar ${summary.remaining} dia(s) até ${format(b.concessiveDeadline, "dd/MM/yyyy")} (${expiry.daysToDeadline} dias).`,
          dueDate: b.concessiveDeadline,
          employeeId: b.employee.id,
          relatedId: b.id,
        });
        n++;
      }
    }
    return n;
  }

  private static async generateBirthdayAlerts(ref: Date): Promise<number> {
    const employees = await prisma.employee.findMany({
      where: { status: { not: "DESLIGADO" } },
      select: { id: true, fullName: true, birthDate: true },
    });
    let n = 0;
    for (const e of employees) {
      if (isBirthdayOn(e.birthDate, ref)) {
        await AlertRepository.upsert({
          dedupeKey: `aniversario:${e.id}:${format(ref, "yyyy-MM-dd")}`,
          type: "ANIVERSARIO",
          priority: "INFORMACAO",
          title: "Aniversário hoje",
          message: `${e.fullName} completa ${calculateAge(e.birthDate, ref)} anos hoje. 🎉`,
          employeeId: e.id,
        });
        n++;
      }
    }
    return n;
  }

  private static async generateTenureAlerts(ref: Date): Promise<number> {
    const employees = await prisma.employee.findMany({
      where: { status: { not: "DESLIGADO" } },
      select: { id: true, fullName: true, hireDate: true },
    });
    let n = 0;
    for (const e of employees) {
      const next = nextTenureMilestone(e.hireDate, ref);
      if (next && next.daysUntil >= 0 && next.daysUntil <= 30) {
        await AlertRepository.upsert({
          dedupeKey: `tempo-empresa:${e.id}:${next.milestone}`,
          type: "TEMPO_EMPRESA",
          priority: next.daysUntil <= 7 ? "ATENCAO" : "INFORMACAO",
          title: `Marco de ${next.milestone} anos de empresa`,
          message: `${e.fullName} completa ${next.milestone} anos de empresa em ${format(next.date, "dd/MM/yyyy")}.`,
          dueDate: next.date,
          employeeId: e.id,
        });
        n++;
      }
    }
    return n;
  }

  private static async generateProbationAlerts(ref: Date): Promise<number> {
    const periods = await prisma.probationPeriod.findMany({
      where: { status: { in: ["EM_ANDAMENTO", "PRORROGADO"] } },
      include: { employee: { select: { id: true, fullName: true } } },
    });
    let n = 0;
    for (const p of periods) {
      const end = p.extendedEndDate ?? p.firstEndDate;
      const days = differenceInCalendarDays(end, ref);
      if (days < 0) continue;
      let priority: "CRITICO" | "ATENCAO" | "INFORMACAO" | null = null;
      if (days <= 7) priority = "CRITICO";
      else if (days <= 15) priority = "ATENCAO";
      else if (days <= 30) priority = "INFORMACAO";
      if (!priority) continue;
      await AlertRepository.upsert({
        dedupeKey: `experiencia:${p.id}`,
        type: "EXPERIENCIA",
        priority,
        title: "Fim de contrato de experiência",
        message: `O contrato de experiência de ${p.employee.fullName} encerra em ${format(end, "dd/MM/yyyy")} (${days} dia(s)). Decisão pendente.`,
        dueDate: end,
        employeeId: p.employee.id,
        relatedId: p.id,
      });
      n++;
    }
    return n;
  }

  private static async generateDocumentAlerts(ref: Date): Promise<number> {
    const docs = await prisma.employeeDocument.findMany({
      where: { expiryDate: { not: null } },
      include: { employee: { select: { id: true, fullName: true, status: true } } },
    });
    let n = 0;
    for (const d of docs) {
      if (!d.expiryDate || d.employee.status === "DESLIGADO") continue;
      const days = differenceInCalendarDays(d.expiryDate, ref);
      if (days < 0) {
        await AlertRepository.upsert({
          dedupeKey: `documento-vencido:${d.id}`,
          type: "DOCUMENTO",
          priority: "CRITICO",
          title: "Documento vencido",
          message: `${d.name} de ${d.employee.fullName} venceu em ${format(d.expiryDate, "dd/MM/yyyy")}.`,
          dueDate: d.expiryDate,
          employeeId: d.employee.id,
          relatedId: d.id,
        });
        n++;
      } else if (days <= 30) {
        await AlertRepository.upsert({
          dedupeKey: `documento-a-vencer:${d.id}`,
          type: "DOCUMENTO",
          priority: days <= 7 ? "ATENCAO" : "INFORMACAO",
          title: "Documento a vencer",
          message: `${d.name} de ${d.employee.fullName} vence em ${format(d.expiryDate, "dd/MM/yyyy")} (${days} dias).`,
          dueDate: d.expiryDate,
          employeeId: d.employee.id,
          relatedId: d.id,
        });
        n++;
      }
    }
    return n;
  }

  private static async generateApprovalAlerts(): Promise<number> {
    const pending = await prisma.vacationRequest.findMany({
      where: { status: { in: ["SOLICITADA", "APROVADA_GESTOR"] } },
      include: { employee: { select: { id: true, fullName: true } } },
    });
    let n = 0;
    for (const r of pending) {
      await AlertRepository.upsert({
        dedupeKey: `aprovacao-ferias:${r.id}`,
        type: "APROVACAO",
        priority: "ATENCAO",
        title: "Aprovação de férias pendente",
        message: `Solicitação de férias de ${r.employee.fullName} aguardando aprovação (${format(r.startDate, "dd/MM", { locale: ptBR })}–${format(r.endDate, "dd/MM/yyyy", { locale: ptBR })}).`,
        employeeId: r.employee.id,
        relatedId: r.id,
      });
      n++;
    }
    return n;
  }

  private static async generateVacancyAlerts(ref: Date): Promise<number> {
    const vacancies = await prisma.jobVacancy.findMany({
      where: { status: { in: ["ABERTA", "EM_PROCESSO"] } },
      include: { position: { select: { name: true } } },
    });
    let n = 0;
    for (const v of vacancies) {
      if (v.expectedFillDate && differenceInCalendarDays(v.expectedFillDate, ref) < 0) {
        await AlertRepository.upsert({
          dedupeKey: `vaga-atrasada:${v.id}`,
          type: "VAGA",
          priority: "ATENCAO",
          title: "Vaga com previsão vencida",
          message: `A vaga ${v.code} (${v.position.name}) passou da previsão de preenchimento (${format(v.expectedFillDate, "dd/MM/yyyy")}).`,
          dueDate: v.expectedFillDate,
          relatedId: v.id,
        });
        n++;
      }
    }
    return n;
  }
}
