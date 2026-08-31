"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, AlertCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { saveOrgEntity, deleteOrgEntity } from "@/actions/admin";
import type { OrgEntityType } from "@/lib/validations/admin";

export interface FieldConfig {
  name: string;
  label: string;
  type?: "text" | "number" | "select";
  options?: { id: string; name: string }[];
  required?: boolean;
  placeholder?: string;
}

export interface Column {
  key: string;
  label: string;
}

export interface Row {
  id: string;
  [key: string]: unknown;
}

export function EntityManager({
  type,
  title,
  rows,
  columns,
  fields,
  canWrite,
}: {
  type: OrgEntityType;
  title: string;
  rows: Row[];
  columns: Column[];
  fields: FieldConfig[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setValues(Object.fromEntries(fields.map((f) => [f.name, f.type === "number" ? "0" : ""])));
    setError(null);
    setOpen(true);
  };
  const openEdit = (row: Row) => {
    setEditing(row);
    setValues(Object.fromEntries(fields.map((f) => [f.name, row[f.name] != null ? String(row[f.name]) : ""])));
    setError(null);
    setOpen(true);
  };

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await saveOrgEntity(type, editing?.id ?? null, values);
      if (res.success) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.error.message);
      }
    });

  const remove = (row: Row) =>
    start(async () => {
      if (!confirm(`Excluir "${String(row.name)}"? Esta ação não pode ser desfeita.`)) return;
      const res = await deleteOrgEntity(type, row.id);
      if (res.success) router.refresh();
      else alert(res.error.message);
    });

  return (
    <div className="card p-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="font-heading font-semibold text-foreground">{title}</h3>
        {canWrite && (
          <button type="button" className="btn-primary h-9 px-3 text-sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              {columns.map((c) => (
                <th key={c.key} className="px-4 py-2 font-semibold">{c.label}</th>
              ))}
              {canWrite && <th className="px-4 py-2" />}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-6 text-center text-muted-foreground">
                  Nenhum registro.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-2 text-foreground">{String(row[c.key] ?? "—")}</td>
                  ))}
                  {canWrite && (
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost h-8 w-8 p-0" onClick={() => openEdit(row)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" className="btn-ghost h-8 w-8 p-0 text-danger" onClick={() => remove(row)} title="Excluir">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={`${editing ? "Editar" : "Novo"} — ${title}`}>
        <div className="space-y-3">
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              <AlertCircle className="h-4 w-4" /> {error}
            </div>
          )}
          {fields.map((f) => (
            <div key={f.name}>
              <label className="label">{f.label}{f.required ? " *" : ""}</label>
              {f.type === "select" ? (
                <select className="input" value={values[f.name] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}>
                  <option value="">Selecione...</option>
                  {f.options?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              ) : (
                <input
                  type={f.type === "number" ? "number" : "text"}
                  className="input"
                  placeholder={f.placeholder}
                  value={values[f.name] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
            <button type="button" className="btn-primary" onClick={submit} disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Salvar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
