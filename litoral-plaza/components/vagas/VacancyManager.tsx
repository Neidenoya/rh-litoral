"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, AlertCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { saveVacancy, deleteVacancy } from "@/actions/vacancies";
import { vacancyStatusLabels, vacancyStatusTone } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { Briefcase } from "lucide-react";

interface Vacancy {
  id: string;
  code: string;
  positionId: string;
  positionName: string;
  areaName: string | null;
  managerId: string | null;
  managerName: string | null;
  reason: string;
  headcount: number;
  expectedFillDate: string | null;
  status: string;
  notes: string | null;
  openedAt: string;
  overdue: boolean;
}

const STATUSES = ["ABERTA", "EM_PROCESSO", "CONGELADA", "PREENCHIDA", "CANCELADA"] as const;

export function VacancyManager({
  vacancies,
  positions,
  managers,
  canCreate,
  canEdit,
  canDelete,
}: {
  vacancies: Vacancy[];
  positions: { id: string; name: string }[];
  managers: { id: string; name: string }[];
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Vacancy | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ code: `VG-${new Date().getFullYear()}-`, positionId: "", areaName: "", managerId: "", reason: "", headcount: "1", expectedFillDate: "", status: "ABERTA", notes: "" });
    setError(null);
    setOpen(true);
  };
  const openEdit = (v: Vacancy) => {
    setEditing(v);
    setForm({
      code: v.code, positionId: v.positionId, areaName: v.areaName ?? "", managerId: v.managerId ?? "",
      reason: v.reason, headcount: String(v.headcount), expectedFillDate: v.expectedFillDate ? v.expectedFillDate.slice(0, 10) : "",
      status: v.status, notes: v.notes ?? "",
    });
    setError(null);
    setOpen(true);
  };

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await saveVacancy(editing?.id ?? null, form);
      if (res.success) { setOpen(false); router.refresh(); }
      else setError(res.error.message);
    });

  const remove = (v: Vacancy) =>
    start(async () => {
      if (!confirm(`Excluir a vaga ${v.code}?`)) return;
      const res = await deleteVacancy(v.id);
      if (res.success) router.refresh();
      else alert(res.error.message);
    });

  return (
    <>
      <div className="mb-4 flex justify-end">
        {canCreate && (
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nova vaga
          </button>
        )}
      </div>

      {vacancies.length === 0 ? (
        <EmptyState icon={Briefcase} title="Nenhuma vaga cadastrada" description={canCreate ? "Cadastre a primeira vaga pelo botão acima." : undefined} />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {vacancies.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-foreground">{v.positionName}</p>
                  <p className="text-xs text-muted-foreground">{v.code} · {v.areaName ?? "—"}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Badge tone={vacancyStatusTone[v.status as keyof typeof vacancyStatusTone]}>{vacancyStatusLabels[v.status as keyof typeof vacancyStatusLabels]}</Badge>
                  {canEdit && <button className="btn-ghost h-8 w-8 p-0" onClick={() => openEdit(v)} title="Editar"><Pencil className="h-4 w-4" /></button>}
                  {canDelete && <button className="btn-ghost h-8 w-8 p-0 text-danger" onClick={() => remove(v)} title="Excluir"><Trash2 className="h-4 w-4" /></button>}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                <span>Motivo: {v.reason}</span>
                <span>Posições: {v.headcount}</span>
                <span>Aberta em: {formatDate(v.openedAt)}</span>
                <span className={v.overdue ? "text-danger" : ""}>Previsão: {v.expectedFillDate ? formatDate(v.expectedFillDate) : "—"}{v.overdue ? " (vencida)" : ""}</span>
                {v.managerName && <span className="col-span-2">Gestor: {v.managerName}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Editar vaga — ${editing.code}` : "Nova vaga"}>
        <div className="space-y-3">
          {error && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"><AlertCircle className="h-4 w-4" /> {error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Código *</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div><label className="label">Posições</label><input type="number" min={1} className="input" value={form.headcount} onChange={(e) => setForm({ ...form, headcount: e.target.value })} /></div>
          </div>
          <div><label className="label">Cargo *</label>
            <select className="input" value={form.positionId} onChange={(e) => setForm({ ...form, positionId: e.target.value })}>
              <option value="">Selecione...</option>
              {positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Área</label><input className="input" value={form.areaName} onChange={(e) => setForm({ ...form, areaName: e.target.value })} /></div>
            <div><label className="label">Gestor</label>
              <select className="input" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })}>
                <option value="">—</option>
                {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Motivo *</label><input className="input" placeholder="Aumento de quadro / Substituição" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            <div><label className="label">Previsão</label><input type="date" className="input" value={form.expectedFillDate} onChange={(e) => setForm({ ...form, expectedFillDate: e.target.value })} /></div>
          </div>
          <div><label className="label">Situação</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{vacancyStatusLabels[s]}</option>)}
            </select>
          </div>
          <div><label className="label">Observações</label><textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
            <button className="btn-primary" onClick={submit} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Salvar</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
