import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { OrganizationRepository } from "@/lib/repositories/organization.repository";
import { AuditService } from "@/lib/services/audit.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { roleLabels } from "@/lib/utils/labels";
import { formatDateTime } from "@/lib/utils/format";
import { Building2, MapPin, Layers, Grid3x3, BadgeCheck, Wallet, Users, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Administração" };

export default async function AdministracaoPage() {
  const user = await requireModule("administracao");
  const isAdmin = user.role === "ADMIN";

  const [companies, units, departments, areas, positions, costCenters, users, audit] = await Promise.all([
    OrganizationRepository.companies(),
    OrganizationRepository.units(),
    OrganizationRepository.departments(),
    OrganizationRepository.areas(),
    OrganizationRepository.positions(),
    OrganizationRepository.costCenters(),
    prisma.user.findMany({
      orderBy: { role: "asc" },
      include: { employee: { select: { fullName: true } } },
    }),
    AuditService.list({ limit: 20 }),
  ]);

  return (
    <>
      <PageHeader
        title="Administração"
        description="Estrutura organizacional, usuários de acesso e auditoria do sistema."
      />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Empresas" value={companies.length} icon={Building2} tone="brand" />
        <StatCard label="Unidades" value={units.length} icon={MapPin} tone="info" />
        <StatCard label="Departamentos" value={departments.length} icon={Layers} tone="info" />
        <StatCard label="Áreas" value={areas.length} icon={Grid3x3} tone="info" />
        <StatCard label="Cargos" value={positions.length} icon={BadgeCheck} tone="info" />
        <StatCard label="Centros de custo" value={costCenters.length} icon={Wallet} tone="info" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Departamentos e áreas" />
          <ul className="divide-y divide-border/60">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-foreground">{d.name}</span>
                <span className="text-muted-foreground">
                  {d._count.areas} área(s) · {d._count.employees} pessoa(s)
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Cargos" />
          <ul className="divide-y divide-border/60">
            {positions.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-foreground">{p.name}</span>
                <span className="text-muted-foreground">{p._count.employees} pessoa(s)</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {isAdmin && (
        <Card className="mt-4">
          <CardHeader title="Usuários de acesso" description="Perfis de acesso ao sistema (RBAC)." />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Nome</th>
                  <th className="px-3 py-2 font-semibold">E-mail</th>
                  <th className="px-3 py-2 font-semibold">Perfil</th>
                  <th className="px-3 py-2 font-semibold">Situação</th>
                  <th className="px-3 py-2 font-semibold">Último acesso</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 font-medium text-foreground">{u.name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{u.email}</td>
                    <td className="px-3 py-2">
                      <Badge tone="brand">{roleLabels[u.role]}</Badge>
                    </td>
                    <td className="px-3 py-2">
                      {u.isActive ? <Badge tone="success">Ativo</Badge> : <Badge tone="neutral">Inativo</Badge>}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="mt-4">
        <CardHeader title="Auditoria" description="Registros recentes de ações no sistema." />
        {audit.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Nenhum registro de auditoria.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {audit.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">
                    <span className="font-medium">{a.action}</span> · {a.entity}
                    {a.entityId ? ` (${a.entityId.slice(0, 8)})` : ""}
                  </span>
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

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Users className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          A criação e edição da estrutura organizacional e dos usuários pela interface está
          prevista como próxima etapa. Atualmente a estrutura é definida via seed/carga inicial e
          os usuários são gerenciados pelo administrador. Todas as ações sensíveis já são
          auditadas e o controle de acesso por perfil está ativo.
        </p>
      </div>
    </>
  );
}
