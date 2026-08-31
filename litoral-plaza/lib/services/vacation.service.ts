import { prisma } from "@/lib/db/prisma";
import { VacationRepository } from "@/lib/repositories/vacation.repository";
import { VacationCalculationService } from "./vacation-calculation.service";
import { AuditService } from "./audit.service";
import { AuthorizationError } from "@/lib/auth/session";
import { countVacationDays, validateVacationRequest } from "@/lib/utils/vacation";
import { EmployeeService } from "./employee.service";
import type { SessionUser } from "@/lib/auth/session";
import type { VacationApprovalAction, VacationRequestStatus } from "@prisma/client";

export class VacationService {
  /**
   * Ações disponíveis para o usuário em uma solicitação, dado o estado e o
   * papel — usado para renderizar os botões corretos na interface.
   */
  static availableActions(params: {
    status: VacationRequestStatus;
    isRh: boolean;
    isManager: boolean;
    isOwner: boolean;
  }): VacationApprovalAction[] {
    const { status, isRh, isManager, isOwner } = params;
    const acts: VacationApprovalAction[] = [];
    if (status === "SOLICITADA" && (isRh || isManager)) {
      acts.push("APROVAR", "REPROVAR", "SOLICITAR_ALTERACAO");
    } else if (status === "APROVADA_GESTOR" && isRh) {
      acts.push("APROVAR", "REPROVAR", "SOLICITAR_ALTERACAO");
    } else if (status === "APROVADA_RH" && isRh) {
      acts.push("CONFIRMAR", "REPROVAR");
    }
    if ((isOwner || isRh) && status !== "CANCELADA" && status !== "REPROVADA") {
      if (!acts.includes("CANCELAR")) acts.push("CANCELAR");
    }
    return acts;
  }

  /** Cria uma solicitação de férias (fluxo: COLABORADOR → GESTOR → RH). */
  static async request(
    user: SessionUser,
    input: { employeeId: string; startDate: Date; endDate: Date; notes?: string },
  ) {
    // Colaborador só solicita para si; RH/ADMIN para qualquer um.
    const isSelf = user.employeeId === input.employeeId;
    const isRh = user.role === "ADMIN" || user.role === "RH";
    if (!isSelf && !isRh) {
      throw new AuthorizationError("Você só pode solicitar férias para si mesmo.");
    }

    const days = countVacationDays(input.startDate, input.endDate);
    const available = await VacationCalculationService.availableDays(input.employeeId);
    const errors = validateVacationRequest({
      start: input.startDate,
      end: input.endDate,
      requestedDays: days,
      availableDays: available,
    });
    if (errors.length) throw new Error(errors.join(" "));

    // Vincula ao período aquisitivo com saldo mais antigo.
    const overview = await VacationCalculationService.getEmployeeOverview(input.employeeId);
    const balanceId = overview.balances.find((b) => b.summary.remaining > 0)?.balance.id ?? null;

    const request = await prisma.vacationRequest.create({
      data: {
        employeeId: input.employeeId,
        balanceId,
        startDate: input.startDate,
        endDate: input.endDate,
        days,
        status: "SOLICITADA",
        notes: input.notes,
        approvalHistory: {
          create: {
            action: "SOLICITAR",
            toStatus: "SOLICITADA",
            actorId: user.id,
            actorName: user.name ?? undefined,
          },
        },
      },
    });

    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: "CREATE",
      entity: "VacationRequest",
      entityId: request.id,
      changes: { after: { days, startDate: input.startDate } },
    });
    return request;
  }

  /** Transições do fluxo de aprovação. */
  private static readonly transitions: Record<
    VacationApprovalAction,
    { from: VacationRequestStatus[]; to: VacationRequestStatus }
  > = {
    SOLICITAR: { from: [], to: "SOLICITADA" },
    APROVAR: { from: ["SOLICITADA", "APROVADA_GESTOR"], to: "APROVADA_GESTOR" },
    REPROVAR: { from: ["SOLICITADA", "APROVADA_GESTOR", "APROVADA_RH"], to: "REPROVADA" },
    SOLICITAR_ALTERACAO: {
      from: ["SOLICITADA", "APROVADA_GESTOR", "APROVADA_RH"],
      to: "ALTERACAO_SOLICITADA",
    },
    CANCELAR: {
      from: ["SOLICITADA", "APROVADA_GESTOR", "APROVADA_RH", "CONFIRMADA"],
      to: "CANCELADA",
    },
    CONFIRMAR: { from: ["APROVADA_RH"], to: "CONFIRMADA" },
  };

  /**
   * Executa uma ação de aprovação. A regra de qual etapa cada perfil pode
   * executar é aplicada aqui:
   *  - GESTOR aprova a etapa do gestor (SOLICITADA → APROVADA_GESTOR) para a
   *    própria equipe;
   *  - RH/ADMIN aprovam a etapa de RH (→ APROVADA_RH) e confirmam;
   *  - o colaborador pode cancelar a própria solicitação.
   */
  static async act(
    user: SessionUser,
    requestId: string,
    action: VacationApprovalAction,
    comment?: string,
  ) {
    const request = await VacationRepository.requestById(requestId);
    if (!request) throw new Error("Solicitação não encontrada.");

    const isRh = user.role === "ADMIN" || user.role === "RH";
    const isManagerOfEmployee =
      user.role === "GESTOR" && (await EmployeeService.canView(user, request.employeeId)) && !!user.employeeId;
    const isOwner = user.employeeId === request.employeeId;

    // Autorização por ação.
    if (action === "CANCELAR") {
      if (!isOwner && !isRh) throw new AuthorizationError();
    } else if (action === "CONFIRMAR") {
      if (!isRh) throw new AuthorizationError("Apenas o RH pode confirmar as férias.");
    } else if (action === "APROVAR") {
      // Etapa 1 (gestor) exige gestor da equipe ou RH; etapa 2 (RH) exige RH.
      if (request.status === "SOLICITADA") {
        if (!isManagerOfEmployee && !isRh) throw new AuthorizationError();
      } else if (request.status === "APROVADA_GESTOR") {
        if (!isRh) throw new AuthorizationError("Apenas o RH aprova a segunda etapa.");
      }
    } else {
      // REPROVAR / SOLICITAR_ALTERACAO
      if (!isManagerOfEmployee && !isRh) throw new AuthorizationError();
    }

    const rule = this.transitions[action];
    if (!rule.from.includes(request.status)) {
      throw new Error(`Ação inválida para a situação atual (${request.status}).`);
    }

    // Etapa: SOLICITADA + APROVAR + RH → pula direto para APROVADA_RH.
    let toStatus = rule.to;
    if (action === "APROVAR") {
      if (request.status === "SOLICITADA") {
        toStatus = isRh && !isManagerOfEmployee ? "APROVADA_RH" : "APROVADA_GESTOR";
      } else if (request.status === "APROVADA_GESTOR") {
        toStatus = "APROVADA_RH";
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const r = await tx.vacationRequest.update({
        where: { id: requestId },
        data: {
          status: toStatus,
          approvalHistory: {
            create: {
              action,
              fromStatus: request.status,
              toStatus,
              actorId: user.id,
              actorName: user.name ?? undefined,
              comment,
            },
          },
        },
      });

      // Reserva/estorno de saldo conforme confirmação/cancelamento.
      if (toStatus === "CONFIRMADA" && request.balanceId) {
        await tx.vacationBalance.update({
          where: { id: request.balanceId },
          data: { scheduledDays: { increment: request.days } },
        });
      }
      if (action === "CANCELAR" && request.status === "CONFIRMADA" && request.balanceId) {
        await tx.vacationBalance.update({
          where: { id: request.balanceId },
          data: { scheduledDays: { decrement: request.days } },
        });
      }
      return r;
    });

    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: `VACATION_${action}`,
      entity: "VacationRequest",
      entityId: requestId,
      changes: { before: { status: request.status }, after: { status: toStatus } },
    });
    return updated;
  }
}
