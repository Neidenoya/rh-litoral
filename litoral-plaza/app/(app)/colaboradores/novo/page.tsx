import type { Metadata } from "next";
import { requireModule } from "@/lib/auth/session";
import { getEmployeeFormOptions } from "@/lib/services/form-options.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmployeeForm } from "@/components/colaboradores/EmployeeForm";

export const metadata: Metadata = { title: "Novo colaborador" };

export default async function NovoColaboradorPage() {
  await requireModule("colaboradores", "create");
  const options = await getEmployeeFormOptions();

  return (
    <>
      <PageHeader title="Novo colaborador" description="Cadastre um novo colaborador na base." />
      <EmployeeForm mode="create" defaultValues={{}} options={options} />
    </>
  );
}
