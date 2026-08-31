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
import { DocumentUpload } from "@/components/documentos/DocumentUpload";
import { documentTypeLabels } from "@/lib/utils/labels";
import { formatDate } from "@/lib/utils/format";
import { differenceInCalendarDays } from "date-fns";
import { FileText, Download } from "lucide-react";

export const metadata: Metadata = { title: "Documentos" };

export default async function DocumentosPage() {
  const user = await requireModule("documentos");
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const canCreate = can(user.role, "documentos", "create");

  const [documents, employees] = await Promise.all([
    prisma.employeeDocument.findMany({
      where: scopeIds ? { employeeId: { in: scopeIds } } : undefined,
      include: { employee: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    canCreate
      ? prisma.employee.findMany({
          where: { status: { not: "DESLIGADO" }, ...(scopeIds ? { id: { in: scopeIds } } : {}) },
          select: { id: true, fullName: true, employeeNumber: true },
          orderBy: { fullName: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const expiringSoon = documents.filter(
    (d) => d.expiryDate && differenceInCalendarDays(d.expiryDate, new Date()) <= 30,
  ).length;

  return (
    <>
      <PageHeader
        title="Documentos"
        description={`${documents.length} documento(s)${expiringSoon ? ` · ${expiringSoon} a vencer/vencido(s)` : ""}.`}
        actions={
          canCreate && (
            <DocumentUpload employees={employees.map((e) => ({ id: e.id, name: `${e.fullName} (${e.employeeNumber})` }))} />
          )
        }
      />

      {documents.length === 0 ? (
        <EmptyState icon={FileText} title="Nenhum documento" description="Envie o primeiro documento pelo botão acima." />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Documento</th>
                  <th className="px-4 py-3 font-semibold">Colaborador</th>
                  <th className="px-4 py-3 font-semibold">Tipo</th>
                  <th className="px-4 py-3 font-semibold">Validade</th>
                  <th className="px-4 py-3 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => {
                  const days = d.expiryDate ? differenceInCalendarDays(d.expiryDate, new Date()) : null;
                  return (
                    <tr key={d.id} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-foreground">{d.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/colaboradores/${d.employee.id}`} className="text-brand-600 hover:underline dark:text-brand-300">
                          {d.employee.fullName}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="neutral">{documentTypeLabels[d.type]}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {d.expiryDate ? (
                          <span className={days !== null && days < 0 ? "text-danger" : days !== null && days <= 30 ? "text-warning" : "text-foreground"}>
                            {formatDate(d.expiryDate)}
                            {days !== null && days < 0 ? " (vencido)" : days !== null && days <= 30 ? " (a vencer)" : ""}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a href={`/api/documentos/${d.id}`} className="btn-ghost h-8 px-2 text-xs">
                          <Download className="h-3.5 w-3.5" /> Baixar
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
