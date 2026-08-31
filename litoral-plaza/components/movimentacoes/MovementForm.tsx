"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { createMovement } from "@/actions/movements";
import { movementTypeLabels } from "@/lib/utils/labels";
import type { MovementType } from "@prisma/client";

const TYPES = Object.keys(movementTypeLabels) as MovementType[];

export function MovementForm({ employees }: { employees: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ employeeId: "", type: "PROMOCAO", effectiveDate: today, description: "" });

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await createMovement(form);
      if (res.success) {
        setOpen(false);
        setForm({ employeeId: "", type: "PROMOCAO", effectiveDate: today, description: "" });
        router.refresh();
      } else setError(res.error.message);
    });

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Nova movimentação
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar movimentação">
        <div className="space-y-3">
          {error && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"><AlertCircle className="h-4 w-4" /> {error}</div>}
          <div><label className="label">Colaborador *</label>
            <select className="input" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Selecione...</option>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Tipo *</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map((t) => <option key={t} value={t}>{movementTypeLabels[t]}</option>)}
              </select>
            </div>
            <div><label className="label">Data *</label><input type="date" className="input" value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} /></div>
          </div>
          <div><label className="label">Descrição *</label><textarea className="input" rows={2} placeholder="Ex.: Promoção de Analista para Coordenador." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <p className="text-xs text-muted-foreground">Afastamento, retorno e desligamento também atualizam a situação do colaborador.</p>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
            <button className="btn-primary" onClick={submit} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Registrar</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
