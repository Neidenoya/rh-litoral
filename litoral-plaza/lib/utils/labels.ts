import type {
  AlertPriority,
  AlertStatus,
  AlertType,
  DocumentType,
  EmployeeStatus,
  EmploymentType,
  MovementType,
  ProbationStatus,
  UserRole,
  VacancyStatus,
  VacationRequestStatus,
} from "@prisma/client";

/** Cor semântica usada por badges. */
export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

export const roleLabels: Record<UserRole, string> = {
  ADMIN: "Administrador",
  RH: "Recursos Humanos",
  DIRETORIA: "Diretoria",
  GESTOR: "Gestor",
  COLABORADOR: "Colaborador",
};

export const employeeStatusLabels: Record<EmployeeStatus, string> = {
  ATIVO: "Ativo",
  EXPERIENCIA: "Experiência",
  AFASTADO: "Afastado",
  DESLIGADO: "Desligado",
};

export const employeeStatusTone: Record<EmployeeStatus, Tone> = {
  ATIVO: "success",
  EXPERIENCIA: "info",
  AFASTADO: "warning",
  DESLIGADO: "neutral",
};

export const employmentTypeLabels: Record<EmploymentType, string> = {
  CLT: "CLT",
  PJ: "PJ",
  ESTAGIO: "Estágio",
  TEMPORARIO: "Temporário",
  APRENDIZ: "Aprendiz",
  TERCEIRIZADO: "Terceirizado",
};

export const movementTypeLabels: Record<MovementType, string> = {
  ADMISSAO: "Admissão",
  PROMOCAO: "Promoção",
  TRANSFERENCIA: "Transferência",
  MUDANCA_CARGO: "Mudança de cargo",
  MUDANCA_AREA: "Mudança de área",
  MUDANCA_GESTOR: "Mudança de gestor",
  AFASTAMENTO: "Afastamento",
  RETORNO: "Retorno",
  DESLIGAMENTO: "Desligamento",
};

export const movementTypeTone: Record<MovementType, Tone> = {
  ADMISSAO: "success",
  PROMOCAO: "brand",
  TRANSFERENCIA: "info",
  MUDANCA_CARGO: "info",
  MUDANCA_AREA: "info",
  MUDANCA_GESTOR: "info",
  AFASTAMENTO: "warning",
  RETORNO: "success",
  DESLIGAMENTO: "danger",
};

export const vacationStatusLabels: Record<VacationRequestStatus, string> = {
  SOLICITADA: "Solicitada",
  APROVADA_GESTOR: "Aprovada pelo gestor",
  APROVADA_RH: "Aprovada pelo RH",
  CONFIRMADA: "Confirmada",
  REPROVADA: "Reprovada",
  CANCELADA: "Cancelada",
  ALTERACAO_SOLICITADA: "Alteração solicitada",
};

export const vacationStatusTone: Record<VacationRequestStatus, Tone> = {
  SOLICITADA: "warning",
  APROVADA_GESTOR: "info",
  APROVADA_RH: "info",
  CONFIRMADA: "success",
  REPROVADA: "danger",
  CANCELADA: "neutral",
  ALTERACAO_SOLICITADA: "warning",
};

export const vacancyStatusLabels: Record<VacancyStatus, string> = {
  ABERTA: "Aberta",
  EM_PROCESSO: "Em processo",
  CONGELADA: "Congelada",
  PREENCHIDA: "Preenchida",
  CANCELADA: "Cancelada",
};

export const vacancyStatusTone: Record<VacancyStatus, Tone> = {
  ABERTA: "info",
  EM_PROCESSO: "warning",
  CONGELADA: "neutral",
  PREENCHIDA: "success",
  CANCELADA: "neutral",
};

export const probationStatusLabels: Record<ProbationStatus, string> = {
  EM_ANDAMENTO: "Em andamento",
  PRORROGADO: "Prorrogado",
  EFETIVADO: "Efetivado",
  DESLIGADO: "Desligado",
};

export const probationStatusTone: Record<ProbationStatus, Tone> = {
  EM_ANDAMENTO: "info",
  PRORROGADO: "warning",
  EFETIVADO: "success",
  DESLIGADO: "danger",
};

export const alertTypeLabels: Record<AlertType, string> = {
  FERIAS: "Férias",
  ANIVERSARIO: "Aniversário",
  TEMPO_EMPRESA: "Tempo de empresa",
  EXPERIENCIA: "Experiência",
  DOCUMENTO: "Documento",
  APROVACAO: "Aprovação",
  VAGA: "Vaga",
};

export const alertPriorityLabels: Record<AlertPriority, string> = {
  CRITICO: "Crítico",
  ATENCAO: "Atenção",
  INFORMACAO: "Informação",
};

export const alertPriorityTone: Record<AlertPriority, Tone> = {
  CRITICO: "danger",
  ATENCAO: "warning",
  INFORMACAO: "info",
};

export const alertStatusLabels: Record<AlertStatus, string> = {
  ABERTO: "Aberto",
  LIDO: "Lido",
  RESOLVIDO: "Resolvido",
};

export const documentTypeLabels: Record<DocumentType, string> = {
  RG: "RG",
  CPF: "CPF",
  CTPS: "CTPS",
  CONTRATO: "Contrato",
  ASO: "ASO",
  CERTIFICADO: "Certificado",
  DIPLOMA: "Diploma",
  COMPROVANTE_RESIDENCIA: "Comprovante de residência",
  OUTRO: "Outro",
};
