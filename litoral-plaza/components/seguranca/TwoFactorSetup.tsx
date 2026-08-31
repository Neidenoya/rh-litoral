"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShieldOff, Loader2, AlertCircle, Check } from "lucide-react";
import { startTwoFactorSetup, confirmTwoFactor, disableTwoFactor } from "@/actions/security";
import { Badge } from "@/components/ui/Badge";

export function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [disarm, setDisarm] = useState(false);

  const begin = () =>
    start(async () => {
      setError(null);
      const res = await startTwoFactorSetup();
      if (res.success) setSetup(res.data);
      else setError(res.error.message);
    });

  const confirm = () =>
    start(async () => {
      setError(null);
      const res = await confirmTwoFactor(code);
      if (res.success) {
        setSetup(null);
        setCode("");
        router.refresh();
      } else setError(res.error.message);
    });

  const disable = () =>
    start(async () => {
      setError(null);
      const res = await disableTwoFactor(code);
      if (res.success) {
        setDisarm(false);
        setCode("");
        router.refresh();
      } else setError(res.error.message);
    });

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${enabled ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
            {enabled ? <ShieldCheck className="h-6 w-6" /> : <ShieldOff className="h-6 w-6" />}
          </span>
          <div>
            <h3 className="font-heading font-semibold text-foreground">Autenticação em dois fatores (2FA)</h3>
            <p className="text-sm text-muted-foreground">Uma camada extra de segurança no login, via app autenticador.</p>
          </div>
        </div>
        {enabled ? <Badge tone="success">Ativado</Badge> : <Badge tone="neutral">Desativado</Badge>}
      </div>

      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* Estado: desativado, sem configuração iniciada */}
      {!enabled && !setup && (
        <button type="button" className="btn-primary" onClick={begin} disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Ativar 2FA
        </button>
      )}

      {/* Estado: configuração iniciada (mostra QR + chave e pede confirmação) */}
      {!enabled && setup && (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Abra seu app autenticador (Google Authenticator, Microsoft Authenticator, Authy…).</li>
            <li>Escaneie o QR code abaixo ou informe a chave manualmente.</li>
            <li>Digite o código de 6 dígitos gerado para confirmar.</li>
          </ol>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <img src={setup.qrDataUrl} alt="QR code do 2FA" className="rounded-xl border border-border" width={180} height={180} />
            <div>
              <p className="text-xs text-muted-foreground">Chave manual:</p>
              <code className="break-all rounded-lg bg-muted px-2 py-1 font-mono text-sm text-foreground">{setup.secret}</code>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="label">Código de confirmação</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                className="input w-40 tracking-[0.4em]"
              />
            </div>
            <button type="button" className="btn-primary" onClick={confirm} disabled={pending || code.length !== 6}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Confirmar
            </button>
          </div>
        </div>
      )}

      {/* Estado: ativado */}
      {enabled && !disarm && (
        <button type="button" className="btn-secondary" onClick={() => setDisarm(true)}>
          <ShieldOff className="h-4 w-4" /> Desativar 2FA
        </button>
      )}
      {enabled && disarm && (
        <div className="flex items-end gap-2">
          <div>
            <label className="label">Informe um código atual para desativar</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              className="input w-40 tracking-[0.4em]"
            />
          </div>
          <button type="button" className="btn bg-danger px-4 text-white hover:opacity-90" onClick={disable} disabled={pending || code.length !== 6}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldOff className="h-4 w-4" />} Desativar
          </button>
          <button type="button" className="btn-ghost" onClick={() => { setDisarm(false); setCode(""); }}>
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
