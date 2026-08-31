"use client";

import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Loader2, Save } from "lucide-react";
import { createEmployee, updateEmployee } from "@/actions/employees";
import type { ApiResponse } from "@/lib/utils/api";

interface Option {
  id: string;
  name: string;
}

export interface EmployeeFormValues {
  firstName: string;
  lastName: string;
  preferredName: string;
  employeeNumber: string;
  birthDate: string;
  corporateEmail: string;
  phone: string;
  cpf: string;
  photoUrl: string;
  hireDate: string;
  employmentType: string;
  jobFunction: string;
  workSchedule: string;
  status: string;
  companyId: string;
  unitId: string;
  departmentId: string;
  areaId: string;
  positionId: string;
  costCenterId: string;
  managerId: string;
}

export function EmployeeForm({
  mode,
  id,
  defaultValues,
  options,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: Partial<EmployeeFormValues>;
  options: {
    companies: Option[];
    units: Option[];
    departments: Option[];
    areas: Option[];
    positions: Option[];
    costCenters: Option[];
    managers: Option[];
  };
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    defaultValues: {
      employmentType: "CLT",
      status: "ATIVO",
      ...defaultValues,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload = { ...values, ...(mode === "edit" && id ? { id } : {}) };
    const res: ApiResponse<{ id: string }> =
      mode === "create" ? await createEmployee(payload) : await updateEmployee(payload);

    if (res.success) {
      router.push(`/colaboradores/${res.data.id}`);
      router.refresh();
      return;
    }
    if (res.error.fields) {
      for (const [key, msgs] of Object.entries(res.error.fields)) {
        setError(key as keyof EmployeeFormValues, { message: msgs[0] });
      }
    }
    setFormError(res.error.message);
  });

  const err = (name: keyof EmployeeFormValues) =>
    errors[name] ? <p className="mt-1 text-xs text-danger">{errors[name]?.message as string}</p> : null;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="card p-5">
      <h3 className="mb-4 font-heading text-base font-semibold text-foreground">{title}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {formError && (
        <div className="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <Section title="Dados pessoais">
        <div>
          <label className="label">Primeiro nome *</label>
          <input className="input" {...register("firstName")} />
          {err("firstName")}
        </div>
        <div>
          <label className="label">Sobrenome *</label>
          <input className="input" {...register("lastName")} />
          {err("lastName")}
        </div>
        <div>
          <label className="label">Nome social</label>
          <input className="input" {...register("preferredName")} />
        </div>
        <div>
          <label className="label">Matrícula *</label>
          <input className="input" {...register("employeeNumber")} />
          {err("employeeNumber")}
        </div>
        <div>
          <label className="label">Data de nascimento *</label>
          <input type="date" className="input" {...register("birthDate")} />
          {err("birthDate")}
        </div>
        <div>
          <label className="label">CPF</label>
          <input className="input" placeholder="somente números" {...register("cpf")} />
          {err("cpf")}
        </div>
        <div>
          <label className="label">E-mail corporativo *</label>
          <input type="email" className="input" {...register("corporateEmail")} />
          {err("corporateEmail")}
        </div>
        <div>
          <label className="label">Telefone</label>
          <input className="input" {...register("phone")} />
        </div>
        <div>
          <label className="label">URL da foto</label>
          <input className="input" placeholder="https://..." {...register("photoUrl")} />
          {err("photoUrl")}
        </div>
      </Section>

      <Section title="Dados profissionais">
        <div>
          <label className="label">Data de admissão *</label>
          <input type="date" className="input" {...register("hireDate")} />
          {err("hireDate")}
        </div>
        <div>
          <label className="label">Tipo de contrato</label>
          <select className="input" {...register("employmentType")}>
            <option value="CLT">CLT</option>
            <option value="PJ">PJ</option>
            <option value="ESTAGIO">Estágio</option>
            <option value="TEMPORARIO">Temporário</option>
            <option value="APRENDIZ">Aprendiz</option>
            <option value="TERCEIRIZADO">Terceirizado</option>
          </select>
        </div>
        <div>
          <label className="label">Situação</label>
          <select className="input" {...register("status")}>
            <option value="ATIVO">Ativo</option>
            <option value="EXPERIENCIA">Experiência</option>
            <option value="AFASTADO">Afastado</option>
            <option value="DESLIGADO">Desligado</option>
          </select>
        </div>
        <div>
          <label className="label">Função</label>
          <input className="input" {...register("jobFunction")} />
        </div>
        <div>
          <label className="label">Jornada</label>
          <input className="input" placeholder="Ex.: 44h semanais" {...register("workSchedule")} />
        </div>
      </Section>

      <Section title="Estrutura organizacional">
        <div>
          <label className="label">Empresa *</label>
          <select className="input" {...register("companyId")}>
            <option value="">Selecione...</option>
            {options.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {err("companyId")}
        </div>
        <div>
          <label className="label">Unidade</label>
          <select className="input" {...register("unitId")}>
            <option value="">—</option>
            {options.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Departamento</label>
          <select className="input" {...register("departmentId")}>
            <option value="">—</option>
            {options.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Área</label>
          <select className="input" {...register("areaId")}>
            <option value="">—</option>
            {options.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Cargo *</label>
          <select className="input" {...register("positionId")}>
            <option value="">Selecione...</option>
            {options.positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {err("positionId")}
        </div>
        <div>
          <label className="label">Centro de custo</label>
          <select className="input" {...register("costCenterId")}>
            <option value="">—</option>
            {options.costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Gestor imediato</label>
          <select className="input" {...register("managerId")}>
            <option value="">— (topo da hierarquia)</option>
            {options.managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          {err("managerId")}
        </div>
      </Section>

      <div className="flex items-center justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {mode === "create" ? "Cadastrar" : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
