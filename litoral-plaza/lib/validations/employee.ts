import { z } from "zod";

/** Valida CPF brasileiro (dígitos verificadores). */
export function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (base: string, factor: number) => {
    let sum = 0;
    for (const d of base) sum += Number(d) * factor--;
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  const d1 = calc(cpf.slice(0, 9), 10);
  const d2 = calc(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

export const employmentTypeEnum = z.enum([
  "CLT",
  "PJ",
  "ESTAGIO",
  "TEMPORARIO",
  "APRENDIZ",
  "TERCEIRIZADO",
]);

export const employeeStatusEnum = z.enum(["ATIVO", "EXPERIENCIA", "AFASTADO", "DESLIGADO"]);

export const employeeCreateSchema = z.object({
  firstName: z.string().min(2, "Informe o primeiro nome."),
  lastName: z.string().min(2, "Informe o sobrenome."),
  preferredName: z.string().optional().or(z.literal("")),
  employeeNumber: z.string().min(1, "Informe a matrícula."),
  birthDate: z.coerce.date({ message: "Data de nascimento inválida." }),
  corporateEmail: z.string().email("E-mail corporativo inválido."),
  phone: z.string().optional().or(z.literal("")),
  cpf: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || isValidCpf(v), "CPF inválido."),
  photoUrl: z.string().url().optional().or(z.literal("")),

  hireDate: z.coerce.date({ message: "Data de admissão inválida." }),
  employmentType: employmentTypeEnum.default("CLT"),
  jobFunction: z.string().optional().or(z.literal("")),
  workSchedule: z.string().optional().or(z.literal("")),
  status: employeeStatusEnum.default("ATIVO"),

  companyId: z.string().min(1, "Selecione a empresa."),
  unitId: z.string().optional().or(z.literal("")),
  departmentId: z.string().optional().or(z.literal("")),
  areaId: z.string().optional().or(z.literal("")),
  positionId: z.string().min(1, "Selecione o cargo."),
  costCenterId: z.string().optional().or(z.literal("")),
  managerId: z.string().optional().or(z.literal("")),
});

export const employeeUpdateSchema = employeeCreateSchema.partial().extend({
  id: z.string().min(1),
});

export type EmployeeCreateInput = z.infer<typeof employeeCreateSchema>;
export type EmployeeUpdateInput = z.infer<typeof employeeUpdateSchema>;
