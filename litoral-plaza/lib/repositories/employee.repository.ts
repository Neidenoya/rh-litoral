import { prisma } from "@/lib/db/prisma";
import type { EmployeeStatus, EmploymentType, Prisma } from "@prisma/client";

export interface EmployeeFilters {
  search?: string;
  companyId?: string;
  unitId?: string;
  departmentId?: string;
  areaId?: string;
  positionId?: string;
  managerId?: string;
  status?: EmployeeStatus;
  employmentType?: EmploymentType;
  /** Restringe a um conjunto de IDs (escopo de dados do perfil). */
  restrictToIds?: string[];
}

export interface Pagination {
  page: number;
  pageSize: number;
}

const listInclude = {
  company: { select: { id: true, name: true } },
  unit: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  area: { select: { id: true, name: true } },
  position: { select: { id: true, name: true } },
  costCenter: { select: { id: true, name: true } },
  manager: { select: { id: true, fullName: true } },
} satisfies Prisma.EmployeeInclude;

function buildWhere(filters: EmployeeFilters): Prisma.EmployeeWhereInput {
  const where: Prisma.EmployeeWhereInput = {};

  if (filters.restrictToIds) where.id = { in: filters.restrictToIds };
  if (filters.companyId) where.companyId = filters.companyId;
  if (filters.unitId) where.unitId = filters.unitId;
  if (filters.departmentId) where.departmentId = filters.departmentId;
  if (filters.areaId) where.areaId = filters.areaId;
  if (filters.positionId) where.positionId = filters.positionId;
  if (filters.managerId) where.managerId = filters.managerId;
  if (filters.status) where.status = filters.status;
  if (filters.employmentType) where.employmentType = filters.employmentType;

  if (filters.search) {
    const q = filters.search.trim();
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { preferredName: { contains: q, mode: "insensitive" } },
      { employeeNumber: { contains: q, mode: "insensitive" } },
      { corporateEmail: { contains: q, mode: "insensitive" } },
    ];
  }
  return where;
}

export const EmployeeRepository = {
  async list(filters: EmployeeFilters, pagination: Pagination) {
    const where = buildWhere(filters);
    const [items, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: listInclude,
        orderBy: { fullName: "asc" },
        skip: (pagination.page - 1) * pagination.pageSize,
        take: pagination.pageSize,
      }),
      prisma.employee.count({ where }),
    ]);
    return { items, total };
  },

  findById(id: string) {
    return prisma.employee.findUnique({
      where: { id },
      include: {
        ...listInclude,
        subordinates: {
          select: { id: true, fullName: true, position: { select: { name: true } } },
          where: { status: { not: "DESLIGADO" } },
          orderBy: { fullName: "asc" },
        },
        movements: { orderBy: { effectiveDate: "desc" }, take: 50 },
        vacationBalances: { orderBy: { acquisitionStart: "desc" } },
        probationPeriods: { orderBy: { startDate: "desc" } },
        documents: { orderBy: { createdAt: "desc" } },
      },
    });
  },

  create(data: Prisma.EmployeeCreateInput) {
    return prisma.employee.create({ data, include: listInclude });
  },

  update(id: string, data: Prisma.EmployeeUpdateInput) {
    return prisma.employee.update({ where: { id }, data, include: listInclude });
  },

  /** Contagens agregadas por dimensão (para dashboards). */
  countByStatus() {
    return prisma.employee.groupBy({ by: ["status"], _count: { _all: true } });
  },
};
