"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { authenticate, type LoginState } from "@/actions/auth";
import { AlertCircle, LogIn, Loader2, ShieldCheck } from "lucide-react";

function SubmitButton({ needs2fa }: { needs2fa?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Entrando...
        </>
      ) : (
        <>
          <LogIn className="h-4 w-4" /> {needs2fa ? "Confirmar código" : "Entrar"}
        </>
      )}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(authenticate, {});

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div>
        <label htmlFor="email" className="label">E-mail corporativo</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="voce@litoralplaza.com.br"
          className="input"
          readOnly={state.needs2fa}
        />
      </div>

      <div>
        <label htmlFor="password" className="label">Senha</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="input"
          readOnly={state.needs2fa}
        />
      </div>

      {state.needs2fa && (
        <div className="rounded-xl border border-brand-500/30 bg-brand-500/5 p-3">
          <label htmlFor="token" className="label flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-300" />
            Código de verificação (2FA)
          </label>
          <input
            id="token"
            name="token"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            placeholder="000000"
            className="input tracking-[0.4em]"
            autoFocus
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Digite o código de 6 dígitos do seu aplicativo autenticador.
          </p>
        </div>
      )}

      <SubmitButton needs2fa={state.needs2fa} />
    </form>
  );
}
