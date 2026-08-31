"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Pencil, KeyRound, Loader2, AlertCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { createUser, updateUser, resetUserPassword } from "@/actions/admin";
import { roleLabels } from "@/lib/utils/labels";
import { formatDateTime } from "@/lib/utils/format";
import type { UserRole } from "@prisma/client";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  employeeId: string | null;
  employeeName: string | null;
  lastLoginAt: string | null;
}

const ROLES: UserRole[] = ["ADMIN", "RH", "DIRETORIA", "GESTOR", "COLABORADOR"];

export function UsersManager({
  users,
  employees,
  canWrite,
}: {
  users: UserRow[];
  employees: { id: string; name: string }[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "create" | "edit" | "password">("none");
  const [current, setCurrent] = useState<UserRow | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const close = () => { setMode("none"); setError(null); };

  const openCreate = () => {
    setForm({ name: "", email: "", role: "COLABORADOR", password: "", employeeId: "" });
    setMode("create");
  };
  const openEdit = (u: UserRow) => {
    setCurrent(u);
    setForm({ name: u.name, role: u.role, employeeId: u.employeeId ?? "" });
    setActive(u.isActive);
    setMode("edit");
  };
  const openPassword = (u: UserRow) => { setCurrent(u); setForm({ password: "" }); setMode("password"); };

  const run = (fn: () => Promise<{ success: boolean; error?: { message: string } }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res.success) { close(); router.refresh(); }
      else setError(res.error?.message ?? "Erro.");
    });

  const submitCreate = () => run(() => createUser(form));
  const submitEdit = () => run(() => updateUser({ id: current!.id, name: form.name, role: form.role as UserRole, isActive: active, employeeId: form.employeeId }));
  const submitPassword = () => run(() => resetUserPassword({ id: current!.id, password: form.password }));

  return (
    <div className="card p-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="font-heading font-semibold text-foreground">Usuários de acesso</h3>
        {canWrite && (
          <button type="button" className="btn-primary h-9 px-3 text-sm" onClick={openCreate}>
            <UserPlus className="h-4 w-4" /> Novo usuário
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-2 font-semibold">Nome</th>
              <th className="px-4 py-2 font-semibold">E-mail</th>
              <th className="px-4 py-2 font-semibold">Perfil</th>
              <th className="px-4 py-2 font-semibold">Situação</th>
              <th className="px-4 py-2 font-semibold">Último acesso</th>
              {canWrite && <th className="px-4 py-2" />}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-2 font-medium text-foreground">{u.name}</td>
                <td className="px-4 py-2 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-2"><Badge tone="brand">{roleLabels[u.role]}</Badge></td>
                <td className="px-4 py-2">{u.isActive ? <Badge tone="success">Ativo</Badge> : <Badge tone="neutral">Inativo</Badge>}</td>
                <td className="px-4 py-2 text-muted-foreground">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}</td>
                {canWrite && (
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      <button className="btn-ghost h-8 w-8 p-0" onClick={() => openEdit(u)} title="Editar"><Pencil className="h-4 w-4" /></button>
                      <button className="btn-ghost h-8 w-8 p-0" onClick={() => openPassword(u)} title="Redefinir senha"><KeyRound className="h-4 w-4" /></button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modais */}
      <Modal open={mode === "create"} onClose={close} title="Novo usuário">
        <div className="space-y-3">
          {error && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"><AlertCircle className="h-4 w-4" /> {error}</div>}
          <div><label className="label">Nome *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">E-mail *</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Perfil *</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
            </select>
          </div>
          <div><label className="label">Senha inicial *</label><input type="text" className="input" placeholder="mín. 8 caracteres" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className="label">Vincular ao colaborador</label>
            <select className="input" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">— (sem vínculo)</option>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-secondary" onClick={close}>Cancelar</button>
            <button className="btn-primary" onClick={submitCreate} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Criar</button>
          </div>
        </div>
      </Modal>

      <Modal open={mode === "edit"} onClose={close} title={`Editar — ${current?.name ?? ""}`}>
        <div className="space-y-3">
          {error && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"><AlertCircle className="h-4 w-4" /> {error}</div>}
          <div><label className="label">Nome</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Perfil</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
            </select>
          </div>
          <div><label className="label">Vincular ao colaborador</label>
            <select className="input" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">— (sem vínculo)</option>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Usuário ativo
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-secondary" onClick={close}>Cancelar</button>
            <button className="btn-primary" onClick={submitEdit} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Salvar</button>
          </div>
        </div>
      </Modal>

      <Modal open={mode === "password"} onClose={close} title={`Redefinir senha — ${current?.name ?? ""}`}>
        <div className="space-y-3">
          {error && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"><AlertCircle className="h-4 w-4" /> {error}</div>}
          <div><label className="label">Nova senha *</label><input type="text" className="input" placeholder="mín. 8 caracteres" value={form.password ?? ""} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-secondary" onClick={close}>Cancelar</button>
            <button className="btn-primary" onClick={submitPassword} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Redefinir</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
