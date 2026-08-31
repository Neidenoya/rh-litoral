import type { UserRole } from "@prisma/client";

/**
 * Controle de acesso baseado em papéis (RBAC).
 *
 * Os cinco perfis (doc 01 §3) são fixos e mapeados aqui para os módulos do
 * menu e as ações permitidas. Optou-se por uma matriz em código (em vez de
 * tabelas Role/Permission dinâmicas) por ser mais simples de manter e auditar
 * para um conjunto fixo de perfis — sem construir uma flexibilidade que não
 * teria interface de gestão (evitando funcionalidade fictícia, doc 00 §9).
 */

export type Module =
  | "dashboard"
  | "colaboradores"
  | "organograma"
  | "ferias"
  | "aniversariantes"
  | "tempo-empresa"
  | "experiencia"
  | "vagas"
  | "movimentacoes"
  | "documentos"
  | "calendario"
  | "alertas"
  | "indicadores"
  | "administracao";

export type Action = "view" | "create" | "edit" | "delete" | "approve" | "export";

/** Alcance dos dados de pessoas que o perfil pode enxergar. */
export type DataScope = "ALL" | "TEAM" | "SELF";

const ALL_MODULES: Module[] = [
  "dashboard",
  "colaboradores",
  "organograma",
  "ferias",
  "aniversariantes",
  "tempo-empresa",
  "experiencia",
  "vagas",
  "movimentacoes",
  "documentos",
  "calendario",
  "alertas",
  "indicadores",
  "administracao",
];

const FULL: Action[] = ["view", "create", "edit", "delete", "approve", "export"];
const READ: Action[] = ["view", "export"];
const READ_ONLY: Action[] = ["view"];

type Matrix = Record<UserRole, Partial<Record<Module, Action[]>>>;

/**
 * Matriz de permissões. Módulo ausente = sem acesso.
 */
export const PERMISSIONS: Matrix = {
  // Administrador do sistema — acesso total.
  ADMIN: Object.fromEntries(ALL_MODULES.map((m) => [m, FULL])) as Record<Module, Action[]>,

  // RH — gestão completa dos módulos de pessoas.
  RH: {
    dashboard: READ,
    colaboradores: FULL,
    organograma: READ,
    ferias: FULL,
    aniversariantes: READ,
    "tempo-empresa": READ,
    experiencia: FULL,
    vagas: FULL,
    movimentacoes: ["view", "create", "export"],
    documentos: FULL,
    calendario: READ,
    alertas: ["view", "edit"],
    indicadores: READ,
    administracao: FULL,
  },

  // Diretoria — visão gerencial e indicadores (somente leitura).
  DIRETORIA: {
    dashboard: READ,
    colaboradores: READ,
    organograma: READ,
    ferias: READ_ONLY,
    aniversariantes: READ_ONLY,
    "tempo-empresa": READ,
    experiencia: READ_ONLY,
    vagas: READ,
    movimentacoes: READ,
    documentos: READ_ONLY,
    calendario: READ_ONLY,
    alertas: READ_ONLY,
    indicadores: READ,
  },

  // Gestor — acesso à sua estrutura (equipe direta e indireta).
  GESTOR: {
    dashboard: READ_ONLY,
    colaboradores: ["view"],
    organograma: READ_ONLY,
    ferias: ["view", "approve"],
    aniversariantes: READ_ONLY,
    "tempo-empresa": READ_ONLY,
    experiencia: ["view", "approve"],
    vagas: ["view", "create"],
    movimentacoes: READ_ONLY,
    documentos: READ_ONLY,
    calendario: READ_ONLY,
    alertas: READ_ONLY,
  },

  // Colaborador — acesso aos próprios dados.
  COLABORADOR: {
    dashboard: READ_ONLY,
    colaboradores: ["view"],
    organograma: READ_ONLY,
    ferias: ["view", "create"],
    aniversariantes: READ_ONLY,
    "tempo-empresa": READ_ONLY,
    documentos: READ_ONLY,
    calendario: READ_ONLY,
    alertas: READ_ONLY,
  },
};

/** Alcance de dados de pessoas por perfil. */
export const DATA_SCOPE: Record<UserRole, DataScope> = {
  ADMIN: "ALL",
  RH: "ALL",
  DIRETORIA: "ALL",
  GESTOR: "TEAM",
  COLABORADOR: "SELF",
};

/** O perfil pode executar `action` no `module`? */
export function can(role: UserRole, module: Module, action: Action): boolean {
  return PERMISSIONS[role]?.[module]?.includes(action) ?? false;
}

/** O perfil tem qualquer acesso ao módulo (aparece no menu)? */
export function canAccessModule(role: UserRole, module: Module): boolean {
  const actions = PERMISSIONS[role]?.[module];
  return !!actions && actions.length > 0;
}

/** Lista de módulos visíveis para o perfil (ordem do menu). */
export function accessibleModules(role: UserRole): Module[] {
  return ALL_MODULES.filter((m) => canAccessModule(role, m));
}

/** Alcance de dados do perfil. */
export function dataScope(role: UserRole): DataScope {
  return DATA_SCOPE[role];
}
