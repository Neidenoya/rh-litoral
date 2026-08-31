"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth/auth";
import { verifyCredentials } from "@/lib/auth/verify-credentials";

export interface LoginState {
  error?: string;
  needs2fa?: boolean;
}

export async function authenticate(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const token = String(formData.get("token") ?? "");

  // Verificação prévia: rate limit, senha e (se houver) 2FA — decide a UX.
  const pre = await verifyCredentials(email, password, token || undefined);
  if (pre.status === "rate_limited") {
    const min = Math.ceil((pre.retryAfterSeconds ?? 0) / 60);
    return { error: `Muitas tentativas de acesso. Tente novamente em ${min} minuto(s).` };
  }
  if (pre.status === "invalid") {
    return { error: "E-mail ou senha incorretos. Verifique e tente novamente." };
  }
  if (pre.status === "needs_2fa") {
    return { needs2fa: true };
  }
  if (pre.status === "bad_2fa") {
    return { needs2fa: true, error: "Código de verificação inválido. Tente novamente." };
  }

  // Credenciais válidas → cria a sessão (o authorize revalida de forma autoritativa).
  try {
    await signIn("credentials", { email, password, token, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Não foi possível entrar. Tente novamente." };
    }
    throw error; // repropaga o redirect do Next.js
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
