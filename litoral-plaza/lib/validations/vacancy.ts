import { z } from "zod";

export const vacancyStatusEnum = z.enum([
  "ABERTA",
  "EM_PROCESSO",
  "CONGELADA",
  "PREENCHIDA",
  "CANCELADA",
]);

export const vacancySchema = z.object({
  code: z.string().min(1, "Informe o código da vaga."),
  positionId: z.string().min(1, "Selecione o cargo."),
  areaName: z.string().optional().or(z.literal("")),
  managerId: z.string().optional().or(z.literal("")),
  reason: z.string().min(2, "Informe o motivo."),
  headcount: z.coerce.number().int().min(1).default(1),
  expectedFillDate: z.string().optional().or(z.literal("")),
  status: vacancyStatusEnum.default("ABERTA"),
  notes: z.string().optional().or(z.literal("")),
});

export type VacancyInput = z.infer<typeof vacancySchema>;

export const movementSchema = z.object({
  employeeId: z.string().min(1, "Selecione o colaborador."),
  type: z.enum([
    "ADMISSAO",
    "PROMOCAO",
    "TRANSFERENCIA",
    "MUDANCA_CARGO",
    "MUDANCA_AREA",
    "MUDANCA_GESTOR",
    "AFASTAMENTO",
    "RETORNO",
    "DESLIGAMENTO",
  ]),
  effectiveDate: z.coerce.date({ message: "Data inválida." }),
  description: z.string().min(3, "Descreva a movimentação."),
});

export type MovementInput = z.infer<typeof movementSchema>;
