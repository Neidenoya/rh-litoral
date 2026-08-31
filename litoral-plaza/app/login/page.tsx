import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { Building2, ShieldCheck, Users, CalendarClock } from "lucide-react";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel de marca */}
      <div className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(600px circle at 20% 20%, #2563eb55, transparent), radial-gradient(500px circle at 80% 80%, #1a3fb055, transparent)",
          }}
        />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <Building2 className="h-6 w-6" />
          </span>
          <div>
            <p className="font-heading text-lg font-bold leading-tight">Litoral Plaza</p>
            <p className="text-sm text-white/70">Gestão Integrada de Pessoas</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="font-heading text-3xl font-bold leading-tight">
            A gestão de pessoas do shopping,
            <br /> centralizada e em tempo real.
          </h2>
          <ul className="space-y-3 text-white/80">
            <li className="flex items-center gap-3">
              <Users className="h-5 w-5 text-brand-300" /> Colaboradores, organograma e indicadores
            </li>
            <li className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 text-brand-300" /> Férias, aniversários e tempo de empresa
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-brand-300" /> Acesso por perfil, auditoria e LGPD
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          © {new Date().getFullYear()} Litoral Plaza · Uso restrito e monitorado.
        </p>
      </div>

      {/* Formulário */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-900 text-white">
                <Building2 className="h-6 w-6" />
              </span>
              <div>
                <p className="font-heading text-lg font-bold leading-tight text-foreground">Litoral Plaza</p>
                <p className="text-sm text-muted-foreground">Gestão Integrada de Pessoas</p>
              </div>
            </div>
          </div>

          <h1 className="font-heading text-2xl font-bold text-foreground">Bem-vindo(a)</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">
            Entre com seu e-mail corporativo para acessar o sistema.
          </p>

          <LoginForm />

          <div className="mt-8 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Acesso de demonstração</p>
            <p className="mt-1">
              admin@litoralplaza.com.br · rh@litoralplaza.com.br · diretoria@litoralplaza.com.br ·
              gestor@litoralplaza.com.br · colaborador@litoralplaza.com.br
            </p>
            <p className="mt-1">
              Senha: <span className="font-mono font-medium text-foreground">Litoral@2026</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
