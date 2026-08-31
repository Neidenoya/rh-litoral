import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireModule } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { getEmployeeFormOptions } from "@/lib/services/form-options.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmployeeForm, type EmployeeFormValues } from "@/components/colaboradores/EmployeeForm";
import { format } from "date-fns";

export const metadata: Metadata = { title: "Editar colaborador" };

const iso = (d: Date | null | undefined) => (d ? format(d, "yyyy-MM-dd") : "");

export default async function EditarColaboradorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireModule("colaboradores", "edit");
  const { id } = await params;

  const e = await prisma.employee.findUnique({ where: { id } });
  if (!e) notFound();

  const options = await getEmployeeFormOptions();

  const defaults: Partial<EmployeeFormValues> = {
    firstName: e.firstName,
    lastName: e.lastName,
    preferredName: e.preferredName ?? "",
    employeeNumber: e.employeeNumber,
    birthDate: iso(e.birthDate),
    corporateEmail: e.corporateEmail,
    phone: e.phone ?? "",
    cpf: "", // não pré-preenche o CPF; informe apenas para alterá-lo
    photoUrl: e.photoUrl ?? "",
    hireDate: iso(e.hireDate),
    employmentType: e.employmentType,
    jobFunction: e.jobFunction ?? "",
    workSchedule: e.workSchedule ?? "",
    status: e.status,
    companyId: e.companyId,
    unitId: e.unitId ?? "",
    departmentId: e.departmentId ?? "",
    areaId: e.areaId ?? "",
    positionId: e.positionId,
    costCenterId: e.costCenterId ?? "",
    managerId: e.managerId ?? "",
  };

  return (
    <>
      <PageHeader title={`Editar — ${e.fullName}`} description="Atualize os dados do colaborador." />
      <EmployeeForm mode="edit" id={id} defaultValues={defaults} options={options} />
    </>
  );
}
