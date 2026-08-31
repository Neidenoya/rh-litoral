"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Check, X, CalendarCheck, Pencil, Ban, AlertCircle } from "lucide-react";
import { requestVacation, actOnVacation } from "@/actions/vacations";
import type { VacationApprovalAction } from "@prisma/client";

const ACTION_META: Record<
  VacationApprovalAction,
  { label: string; className: string; icon: typeof Check }
> = {
  APROVAR: { label: "Aprovar", className: "btn bg-success text-white hover:opacity-90", icon: Check },
  REPROVAR: { label: "Reprovar", className: "btn bg-danger text-white hover:opacity-90", icon: X },
  CONFIRMAR: { label: "Confirmar", className: "btn-primary", icon: CalendarCheck },
  SOLICITAR_ALTERACAO: { label: "Solicitar alteração", className: "btn bg-warning text-white hover:opacity-90", icon: Pencil },
  CANCELAR: { label: "Cancelar", className: "btn-ghost", icon: Ban },
  SOLICITAR: { label: "Solicitar", className: "btn-primary", icon: Plus },
};

export function VacationActionButtons({
  requestId,
  actions,
}: {
  requestId: string;
  actions: VacationApprovalAction[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: VacationApprovalAction) =>
    start(async () => {
      setError(null);
      const res = await actOnVacation(requestId, action);
      if (!res.success) setError(res.error.message);
      else router.refresh();
    });

  if (actions.length === 0) return null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {actions.map((a) => {
          const meta = ACTION_META[a];
          const Icon = meta.icon;
          return (
            <button key={a} type="button" className={`${meta.className} h-8 px-3 text-xs`} disabled={pending} onClick={() => run(a)}>
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
              {meta.label}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function VacationRequestForm({ availableDays }: { availableDays: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [start_, setStart] = useState("");
  const [end, setEnd] = useState("");

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await requestVacation({ startDate: start_, endDate: end });
      if (!res.success) {
        setError(res.error.message);
      } else {
        setOpen(false);
        setStart("");
        setEnd("");
        router.refresh();
      }
    });

  if (!open) {
    return (
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Solicitar férias
      </button>
    );
  }

  return (
    <div className="card w-full p-4 sm:w-auto">
      <p className="mb-3 text-sm font-medium text-foreground">
        Nova solicitação <span className="text-muted-foreground">({availableDays} dias disponíveis)</span>
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div>
          <label className="label">Início</label>
          <input type="date" className="input" value={start_} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label className="label">Término</label>
          <input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" disabled={pending || !start_ || !end} onClick={submit}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Enviar
          </button>
          <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
            Cancelar
          </button>
        </div>
      </div>
      {error && (
        <p className="mt-2 flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}
