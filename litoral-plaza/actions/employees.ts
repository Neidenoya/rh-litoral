"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { employeeCreateSchema, employeeUpdateSchema } from "@/lib/validations/employee";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";

function zodToFields(error: import("zod").ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    (fields[key] ??= []).push(issue.message);
  }
  return fields;
}

export async function createEmployee(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("colaboradores", "create");
    const parsed = employeeCreateSchema.safeParse(input);
    if (!parsed.success) {
      return fail(ErrorCodes.VALIDATION, "Verifique os campos destacados.", zodToFields(parsed.error));
    }
    const employee = await EmployeeService.create(user, parsed.data);
    revalidatePath("/colaboradores");
    revalidatePath("/organograma");
    return ok({ id: employee.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    const msg = e instanceof Error ? e.message : "Erro ao cadastrar colaborador.";
    return fail(ErrorCodes.INTERNAL, msg);
  }
}

export async function updateEmployee(input: unknown): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("colaboradores", "edit");
    const parsed = employeeUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return fail(ErrorCodes.VALIDATION, "Verifique os campos destacados.", zodToFields(parsed.error));
    }
    const employee = await EmployeeService.update(user, parsed.data);
    revalidatePath("/colaboradores");
    revalidatePath(`/colaboradores/${employee.id}`);
    revalidatePath("/organograma");
    return ok({ id: employee.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    const msg = e instanceof Error ? e.message : "Erro ao atualizar colaborador.";
    return fail(ErrorCodes.BUSINESS_RULE, msg);
  }
}
