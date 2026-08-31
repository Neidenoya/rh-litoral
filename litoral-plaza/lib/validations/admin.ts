import { z } from "zod";

export const orgEntityTypes = [
  "company",
  "unit",
  "department",
  "area",
  "position",
  "costCenter",
] as const;
export type OrgEntityType = (typeof orgEntityTypes)[number];

const base = {
  name: z.string().min(2, "Informe o nome."),
  code: z.string().min(1, "Informe o código."),
};

export const orgSchemas = {
  company: z.object({
    ...base,
    legalName: z.string().optional().or(z.literal("")),
    cnpj: z.string().optional().or(z.literal("")),
  }),
  unit: z.object({
    ...base,
    companyId: z.string().min(1, "Selecione a empresa."),
    city: z.string().optional().or(z.literal("")),
    state: z.string().optional().or(z.literal("")),
  }),
  department: z.object({
    ...base,
    companyId: z.string().min(1, "Selecione a empresa."),
  }),
  area: z.object({
    ...base,
    departmentId: z.string().min(1, "Selecione o departamento."),
  }),
  position: z.object({
    ...base,
    companyId: z.string().min(1, "Selecione a empresa."),
    level: z.coerce.number().int().min(0).max(20).default(0),
  }),
  costCenter: z.object({
    ...base,
    companyId: z.string().min(1, "Selecione a empresa."),
  }),
} satisfies Record<OrgEntityType, z.ZodType>;

// --- Usuários ---
export const userRoleEnum = z.enum(["ADMIN", "RH", "DIRETORIA", "GESTOR", "COLABORADOR"]);

export const userCreateSchema = z.object({
  name: z.string().min(2, "Informe o nome."),
  email: z.string().email("E-mail inválido."),
  role: userRoleEnum,
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres."),
  employeeId: z.string().optional().or(z.literal("")),
});

export const userUpdateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).optional(),
  role: userRoleEnum.optional(),
  isActive: z.boolean().optional(),
  employeeId: z.string().optional().or(z.literal("")),
});

export const passwordResetSchema = z.object({
  id: z.string().min(1),
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres."),
});
