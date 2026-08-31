import { redirect } from "next/navigation";
import { auth } from "./auth";
import { can, canAccessModule, type Action, type Module } from "@/lib/permissions/permissions";
import type { UserRole } from "@prisma/client";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: UserRole;
  employeeId: string | null;
}

/** Retorna o usuário logado ou null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  return session.user as SessionUser;
}

/** Garante que há usuário logado; redireciona para /login caso contrário. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Garante acesso a um módulo (com ação opcional). Redireciona para /login se
 * não autenticado, ou para /sem-permissao se autenticado sem permissão.
 */
export async function requireModule(
  module: Module,
  action: Action = "view",
): Promise<SessionUser> {
  const user = await requireUser();
  const allowed =
    action === "view" ? canAccessModule(user.role, module) : can(user.role, module, action);
  if (!allowed) redirect("/sem-permissao");
  return user;
}

/** Erro de autorização para uso em Server Actions. */
export class AuthorizationError extends Error {
  constructor(message = "Você não tem permissão para executar esta ação.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Versão para Server Actions: lança AuthorizationError (capturado e devolvido
 * como resposta de erro padronizada) em vez de redirecionar.
 */
export async function assertPermission(module: Module, action: Action): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthorizationError("Sessão expirada. Faça login novamente.");
  if (!can(user.role, module, action)) throw new AuthorizationError();
  return user;
}
