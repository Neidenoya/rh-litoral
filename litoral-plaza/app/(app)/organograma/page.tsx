import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { OrganizationChartService } from "@/lib/services/organization-chart.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { OrgChart } from "@/components/organograma/OrgChart";
import { Network } from "lucide-react";

export const metadata: Metadata = { title: "Organograma" };

export default async function OrganogramaPage() {
  const user = await requireModule("organograma");

  // O gestor vê a própria estrutura; os demais veem o organograma completo.
  const rootManagerId = user.role === "GESTOR" && user.employeeId ? user.employeeId : undefined;
  const nodes = await OrganizationChartService.getNodes({ rootManagerId });

  return (
    <>
      <PageHeader
        title="Organograma"
        description="Hierarquia derivada automaticamente da relação colaborador → gestor. Clique em um cartão para ver o perfil."
      />
      {nodes.length === 0 ? (
        <EmptyState icon={Network} title="Sem dados para o organograma" description="Cadastre colaboradores e defina os gestores." />
      ) : (
        <OrgChart nodes={nodes} />
      )}
    </>
  );
}
