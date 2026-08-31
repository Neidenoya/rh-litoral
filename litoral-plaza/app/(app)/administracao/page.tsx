import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { prisma } from "@/lib/db/prisma";
import { OrganizationRepository } from "@/lib/repositories/organization.repository";
import { AuditService } from "@/lib/services/audit.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Tabs } from "@/components/administracao/Tabs";
import { EntityManager } from "@/components/administracao/EntityManager";
import { UsersManager } from "@/components/administracao/UsersManager";
import { formatDateTime } from "@/lib/utils/format";
import { Building2, MapPin, Layers, Grid3x3, BadgeCheck, Wallet, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Administração" };

export default async function AdministracaoPage() {
  const user = await requireModule("administracao");
  const canWrite = can(user.role, "administracao", "create");

  const [companies, units, departments, areas, positions, costCenters, users, employees, audit] = await Promise.all([
    OrganizationRepository.companies(),
    OrganizationRepository.units(),
    OrganizationRepository.departments(),
    OrganizationRepository.areas(),
    OrganizationRepository.positions(),
    OrganizationRepository.costCenters(),
    prisma.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], include: { employee: { select: { fullName: true } } } }),
    prisma.employee.findMany({ where: { status: { not: "DESLIGADO" } }, orderBy: { fullName: "asc" }, select: { id: true, fullName: true } }),
    AuditService.list({ limit: 30 }),
  ]);

  const companyOptions = companies.map((c) => ({ id: c.id, name: c.name }));
  const departmentOptions = departments.map((d) => ({ id: d.id, name: d.name }));

  const estrutura = (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <EntityManager
        type="company" title="Empresas" canWrite={canWrite}
        rows={companies.map((c) => ({ id: c.id, name: c.name, code: c.code, legalName: c.legalName, cnpj: c.cnpj }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "cnpj", label: "CNPJ" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "legalName", label: "Razão social" },
          { name: "cnpj", label: "CNPJ" },
        ]}
      />
      <EntityManager
        type="unit" title="Unidades" canWrite={canWrite}
        rows={units.map((u) => ({ id: u.id, name: u.name, code: u.code, companyId: u.companyId, company: u.company.name, city: u.city, state: u.state }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "company", label: "Empresa" }, { key: "city", label: "Cidade" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "companyId", label: "Empresa", type: "select", options: companyOptions, required: true },
          { name: "city", label: "Cidade" },
          { name: "state", label: "UF" },
        ]}
      />
      <EntityManager
        type="department" title="Departamentos" canWrite={canWrite}
        rows={departments.map((d) => ({ id: d.id, name: d.name, code: d.code, companyId: d.companyId, company: d.company.name, areas: d._count.areas, pessoas: d._count.employees }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "areas", label: "Áreas" }, { key: "pessoas", label: "Pessoas" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "companyId", label: "Empresa", type: "select", options: companyOptions, required: true },
        ]}
      />
      <EntityManager
        type="area" title="Áreas" canWrite={canWrite}
        rows={areas.map((a) => ({ id: a.id, name: a.name, code: a.code, departmentId: a.departmentId, department: a.department.name, pessoas: a._count.employees }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "department", label: "Departamento" }, { key: "pessoas", label: "Pessoas" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "departmentId", label: "Departamento", type: "select", options: departmentOptions, required: true },
        ]}
      />
      <EntityManager
        type="position" title="Cargos" canWrite={canWrite}
        rows={positions.map((p) => ({ id: p.id, name: p.name, code: p.code, level: p.level, companyId: p.companyId, pessoas: p._count.employees }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "level", label: "Nível" }, { key: "pessoas", label: "Pessoas" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "level", label: "Nível (0 = mais alto)", type: "number" },
          { name: "companyId", label: "Empresa", type: "select", options: companyOptions, required: true },
        ]}
      />
      <EntityManager
        type="costCenter" title="Centros de custo" canWrite={canWrite}
        rows={costCenters.map((c) => ({ id: c.id, name: c.name, code: c.code, companyId: c.companyId, pessoas: c._count.employees }))}
        columns={[{ key: "name", label: "Nome" }, { key: "code", label: "Código" }, { key: "pessoas", label: "Pessoas" }]}
        fields={[
          { name: "name", label: "Nome", required: true },
          { name: "code", label: "Código", required: true },
          { name: "companyId", label: "Empresa", type: "select", options: companyOptions, required: true },
        ]}
      />
    </div>
  );

  const usuarios = (
    <UsersManager
      canWrite={canWrite}
      employees={employees.map((e) => ({ id: e.id, name: e.fullName }))}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        employeeId: u.employeeId,
        employeeName: u.employee?.fullName ?? null,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      }))}
    />
  );

  const auditoria = (
    <Card>
      <CardHeader title="Auditoria" description="Registros recentes de ações no sistema." />
      {audit.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Nenhum registro.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {audit.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground"><span className="font-medium">{a.action}</span> · {a.entity}{a.entityId ? ` (${a.entityId.slice(0, 8)})` : ""}</span>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <span>{a.user?.name ?? a.userEmail ?? "sistema"}</span>
                <span className="ml-2">{formatDateTime(a.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );

  return (
    <>
      <PageHeader title="Administração" description="Estrutura organizacional, usuários de acesso e auditoria." />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Empresas" value={companies.length} icon={Building2} tone="brand" />
        <StatCard label="Unidades" value={units.length} icon={MapPin} tone="info" />
        <StatCard label="Departamentos" value={departments.length} icon={Layers} tone="info" />
        <StatCard label="Áreas" value={areas.length} icon={Grid3x3} tone="info" />
        <StatCard label="Cargos" value={positions.length} icon={BadgeCheck} tone="info" />
        <StatCard label="Centros de custo" value={costCenters.length} icon={Wallet} tone="info" />
      </div>

      <Tabs
        tabs={[
          { label: "Estrutura organizacional", content: estrutura },
          { label: "Usuários", content: usuarios },
          { label: "Auditoria", content: auditoria },
        ]}
      />
    </>
  );
}
