import { prisma } from "@/lib/db/prisma";
import { EmployeeRepository, type EmployeeFilters, type Pagination } from "@/lib/repositories/employee.repository";
import { OrganizationRepository } from "@/lib/repositories/organization.repository";
import { AuditService } from "./audit.service";
import { dataScope } from "@/lib/permissions/permissions";
import { encryptField, decryptField, maskCpf, formatCpf } from "@/lib/utils/crypto";
import type { SessionUser } from "@/lib/auth/session";
import type { EmployeeCreateInput, EmployeeUpdateInput } from "@/lib/validations/employee";
import type { MovementType, Prisma } from "@prisma/client";

/** Converte string vazia em null (para campos opcionais). */
const nn = (v?: string | null) => (v && v.trim() !== "" ? v.trim() : null);

export class EmployeeService {
  /**
   * IDs aos quais o usuário tem acesso conforme o escopo do perfil.
   * `undefined` = acesso total (ALL).
   */
  static async resolveScopeIds(user: SessionUser): Promise<string[] | undefined> {
    const scope = dataScope(user.role);
    if (scope === "ALL") return undefined;
    if (!user.employeeId) return []; // sem colaborador vinculado → nada
    if (scope === "SELF") return [user.employeeId];
    // TEAM: o próprio gestor + toda a subárvore
    const descendants = await OrganizationRepository.descendantIds(user.employeeId);
    return [user.employeeId, ...descendants];
  }

  static async canView(user: SessionUser, employeeId: string): Promise<boolean> {
    const ids = await this.resolveScopeIds(user);
    if (ids === undefined) return true;
    return ids.includes(employeeId);
  }

  static async list(user: SessionUser, filters: EmployeeFilters, pagination: Pagination) {
    const scopeIds = await this.resolveScopeIds(user);
    if (scopeIds !== undefined && scopeIds.length === 0) {
      return { items: [], total: 0 };
    }
    return EmployeeRepository.list({ ...filters, restrictToIds: scopeIds }, pagination);
  }

  /**
   * Detalhe do colaborador. O CPF só é decifrado para perfis autorizados
   * (ADMIN/RH) — caso contrário é mascarado (LGPD, doc 01 §20).
   */
  static async getById(user: SessionUser, id: string) {
    const canSee = await this.canView(user, id);
    if (!canSee) return null;
    const employee = await EmployeeRepository.findById(id);
    if (!employee) return null;

    const canSeeCpf = user.role === "ADMIN" || user.role === "RH";
    const cpf = employee.cpfEncrypted ? decryptField(employee.cpfEncrypted) : null;
    return {
      ...employee,
      cpf: canSeeCpf ? formatCpf(cpf) : maskCpf(cpf),
      cpfEncrypted: undefined,
    };
  }

  static async create(user: SessionUser, input: EmployeeCreateInput) {
    const fullName = `${input.firstName} ${input.lastName}`.trim();

    const data: Prisma.EmployeeCreateInput = {
      employeeNumber: input.employeeNumber,
      firstName: input.firstName,
      lastName: input.lastName,
      fullName,
      preferredName: nn(input.preferredName),
      birthDate: input.birthDate,
      corporateEmail: input.corporateEmail.toLowerCase(),
      phone: nn(input.phone),
      photoUrl: nn(input.photoUrl),
      cpfEncrypted: input.cpf ? encryptField(input.cpf.replace(/\D/g, "")) : null,
      hireDate: input.hireDate,
      employmentType: input.employmentType,
      jobFunction: nn(input.jobFunction),
      workSchedule: nn(input.workSchedule),
      status: input.status,
      company: { connect: { id: input.companyId } },
      position: { connect: { id: input.positionId } },
      ...(nn(input.unitId) ? { unit: { connect: { id: input.unitId! } } } : {}),
      ...(nn(input.departmentId) ? { department: { connect: { id: input.departmentId! } } } : {}),
      ...(nn(input.areaId) ? { area: { connect: { id: input.areaId! } } } : {}),
      ...(nn(input.costCenterId) ? { costCenter: { connect: { id: input.costCenterId! } } } : {}),
      ...(nn(input.managerId) ? { manager: { connect: { id: input.managerId! } } } : {}),
      movements: {
        create: {
          type: "ADMISSAO",
          effectiveDate: input.hireDate,
          description: `Admissão de ${fullName}.`,
          registeredById: user.id,
        },
      },
    };

    const employee = await EmployeeRepository.create(data);
    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: "CREATE",
      entity: "Employee",
      entityId: employee.id,
      changes: { after: { fullName, employeeNumber: input.employeeNumber } },
    });
    return employee;
  }

  static async update(user: SessionUser, input: EmployeeUpdateInput) {
    const current = await prisma.employee.findUnique({ where: { id: input.id } });
    if (!current) throw new Error("Colaborador não encontrado.");

    // Ciclo de gestão: impede que o gestor seja subordinado do colaborador.
    if (nn(input.managerId) && input.managerId !== current.managerId) {
      const cycle = await OrganizationRepository.wouldCreateCycle(input.id, input.managerId!);
      if (cycle) {
        throw new Error("O gestor selecionado geraria um ciclo na hierarquia.");
      }
    }

    const movements: { type: MovementType; description: string; previousValue?: string; newValue?: string }[] = [];
    if (nn(input.positionId) && input.positionId !== current.positionId) {
      movements.push({
        type: "MUDANCA_CARGO",
        description: "Alteração de cargo.",
        previousValue: current.positionId,
        newValue: input.positionId!,
      });
    }
    if (input.areaId !== undefined && nn(input.areaId) !== current.areaId) {
      movements.push({
        type: "MUDANCA_AREA",
        description: "Alteração de área.",
        previousValue: current.areaId ?? undefined,
        newValue: nn(input.areaId) ?? undefined,
      });
    }
    if (input.managerId !== undefined && nn(input.managerId) !== current.managerId) {
      movements.push({
        type: "MUDANCA_GESTOR",
        description: "Alteração de gestor.",
        previousValue: current.managerId ?? undefined,
        newValue: nn(input.managerId) ?? undefined,
      });
    }
    if (input.status && input.status !== current.status) {
      const map: Partial<Record<string, MovementType>> = {
        AFASTADO: "AFASTAMENTO",
        DESLIGADO: "DESLIGAMENTO",
        ATIVO: "RETORNO",
      };
      const t = map[input.status];
      if (t) movements.push({ type: t, description: `Mudança de situação para ${input.status}.` });
    }

    const fullName =
      input.firstName || input.lastName
        ? `${input.firstName ?? current.firstName} ${input.lastName ?? current.lastName}`.trim()
        : undefined;

    const data: Prisma.EmployeeUpdateInput = {
      ...(input.firstName ? { firstName: input.firstName } : {}),
      ...(input.lastName ? { lastName: input.lastName } : {}),
      ...(fullName ? { fullName } : {}),
      ...(input.preferredName !== undefined ? { preferredName: nn(input.preferredName) } : {}),
      ...(input.phone !== undefined ? { phone: nn(input.phone) } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: nn(input.photoUrl) } : {}),
      ...(input.cpf ? { cpfEncrypted: encryptField(input.cpf.replace(/\D/g, "")) } : {}),
      ...(input.hireDate ? { hireDate: input.hireDate } : {}),
      ...(input.birthDate ? { birthDate: input.birthDate } : {}),
      ...(input.employmentType ? { employmentType: input.employmentType } : {}),
      ...(input.jobFunction !== undefined ? { jobFunction: nn(input.jobFunction) } : {}),
      ...(input.workSchedule !== undefined ? { workSchedule: nn(input.workSchedule) } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.status === "DESLIGADO" ? { terminationDate: new Date() } : {}),
      ...(nn(input.positionId) ? { position: { connect: { id: input.positionId! } } } : {}),
      ...(input.unitId !== undefined
        ? nn(input.unitId)
          ? { unit: { connect: { id: input.unitId! } } }
          : { unit: { disconnect: true } }
        : {}),
      ...(input.departmentId !== undefined
        ? nn(input.departmentId)
          ? { department: { connect: { id: input.departmentId! } } }
          : { department: { disconnect: true } }
        : {}),
      ...(input.areaId !== undefined
        ? nn(input.areaId)
          ? { area: { connect: { id: input.areaId! } } }
          : { area: { disconnect: true } }
        : {}),
      ...(input.costCenterId !== undefined
        ? nn(input.costCenterId)
          ? { costCenter: { connect: { id: input.costCenterId! } } }
          : { costCenter: { disconnect: true } }
        : {}),
      ...(input.managerId !== undefined
        ? nn(input.managerId)
          ? { manager: { connect: { id: input.managerId! } } }
          : { manager: { disconnect: true } }
        : {}),
      ...(movements.length
        ? {
            movements: {
              create: movements.map((m) => ({
                type: m.type,
                description: m.description,
                previousValue: m.previousValue,
                newValue: m.newValue,
                registeredById: user.id,
              })),
            },
          }
        : {}),
    };

    const updated = await EmployeeRepository.update(input.id, data);
    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: "UPDATE",
      entity: "Employee",
      entityId: input.id,
      changes: { before: { status: current.status }, after: { status: input.status ?? current.status } },
    });
    return updated;
  }
}
