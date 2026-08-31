import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { TwoFactorSetup } from "@/components/seguranca/TwoFactorSetup";
import { roleLabels } from "@/lib/utils/labels";
import { formatDateTime } from "@/lib/utils/format";
import { KeyRound } from "lucide-react";

export const metadata: Metadata = { title: "Segurança" };

export default async function SegurancaPage() {
  const user = await requireUser();
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { twoFactorEnabled: true, lastLoginAt: true, email: true, name: true, role: true },
  });

  const recommended = user.role === "ADMIN" || user.role === "RH" || user.role === "DIRETORIA";

  return (
    <>
      <PageHeader title="Segurança da conta" description="Gerencie o acesso e a autenticação da sua conta." />

      <div className="grid grid-cols-1 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
              <KeyRound className="h-6 w-6" />
            </span>
            <div>
              <p className="font-medium text-foreground">{record?.name}</p>
              <p className="text-sm text-muted-foreground">
                {record?.email} · {record ? roleLabels[record.role] : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                Último acesso: {record?.lastLoginAt ? formatDateTime(record.lastLoginAt) : "—"}
              </p>
            </div>
          </div>
        </Card>

        {recommended && !record?.twoFactorEnabled && (
          <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            <span>⚠️ Seu perfil ({record ? roleLabels[record.role] : ""}) tem acesso a dados sensíveis. Recomendamos fortemente ativar o 2FA.</span>
          </div>
        )}

        <TwoFactorSetup enabled={!!record?.twoFactorEnabled} />
      </div>
    </>
  );
}
