import type { Metadata } from "next";
import Link from "next/link";
import { requireModule } from "@/lib/auth/session";
import { can } from "@/lib/permissions/permissions";
import { prisma } from "@/lib/db/prisma";
import { EmployeeService } from "@/lib/services/employee.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { MovementForm } from "@/components/movimentacoes/MovementForm";
import { movementTypeLabels, movementTypeTone } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { ArrowLeftRight } from "lucide-react";
import type { MovementType } from "@prisma/client";

export const metadata: Metadata = { title: "Movimentações" };

const TYPES: MovementType[] = [
  "ADMISSAO",
  "PROMOCAO",
  "TRANSFERENCIA",
  "MUDANCA_CARGO",
  "MUDANCA_AREA",
  "MUDANCA_GESTOR",
  "AFASTAMENTO",
  "RETORNO",
  "DESLIGAMENTO",
];

export default async function MovimentacoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireModule("movimentacoes");
  const sp = await searchParams;
  const type = sp.type as MovementType | undefined;
  const scopeIds = await EmployeeService.resolveScopeIds(user);

  const canCreate = can(user.role, "movimentacoes", "create");
  const [movements, employees] = await Promise.all([
    prisma.employeeMovement.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(scopeIds ? { employeeId: { in: scopeIds } } : {}),
      },
      include: {
        employee: { select: { id: true, fullName: true, photoUrl: true, position: { select: { name: true } } } },
      },
      orderBy: { effectiveDate: "desc" },
      take: 200,
    }),
    canCreate
      ? prisma.employee.findMany({ orderBy: { fullName: "asc" }, select: { id: true, fullName: true } })
      : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        title="Movimentações"
        description="Histórico de admissões, promoções, transferências, afastamentos e desligamentos."
        actions={canCreate && <MovementForm employees={employees.map((e) => ({ id: e.id, name: e.fullName }))} />}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/movimentacoes" className={`btn ${!type ? "bg-brand-500 text-white" : "btn-secondary"} h-8 px-3 text-xs`}>
          Todas
        </Link>
        {TYPES.map((t) => (
          <Link
            key={t}
            href={`/movimentacoes?type=${t}`}
            className={`btn ${type === t ? "bg-brand-500 text-white" : "btn-secondary"} h-8 px-3 text-xs`}
          >
            {movementTypeLabels[t]}
          </Link>
        ))}
      </div>

      {movements.length === 0 ? (
        <EmptyState icon={ArrowLeftRight} title="Nenhuma movimentação encontrada" />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-border/60">
            {movements.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={m.employee.fullName} src={m.employee.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/colaboradores/${m.employee.id}`} className="text-sm font-medium text-foreground hover:underline">
                    {m.employee.fullName}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">{m.description}</p>
                </div>
                <div className="text-right">
                  <Badge tone={movementTypeTone[m.type]}>{movementTypeLabels[m.type]}</Badge>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(m.effectiveDate)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
