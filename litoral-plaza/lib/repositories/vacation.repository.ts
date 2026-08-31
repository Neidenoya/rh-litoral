import { prisma } from "@/lib/db/prisma";
import type { Prisma, VacationRequestStatus } from "@prisma/client";

export const VacationRepository = {
  balancesOfEmployee(employeeId: string) {
    return prisma.vacationBalance.findMany({
      where: { employeeId },
      orderBy: { acquisitionStart: "desc" },
    });
  },

  requestById(id: string) {
    return prisma.vacationRequest.findUnique({
      where: { id },
      include: {
        employee: {
          select: { id: true, fullName: true, managerId: true, employeeNumber: true },
        },
        balance: true,
        approvalHistory: { orderBy: { createdAt: "asc" } },
      },
    });
  },

  listRequests(params: {
    status?: VacationRequestStatus;
    employeeIds?: string[];
    limit?: number;
  }) {
    const where: Prisma.VacationRequestWhereInput = {};
    if (params.status) where.status = params.status;
    if (params.employeeIds) where.employeeId = { in: params.employeeIds };
    return prisma.vacationRequest.findMany({
      where,
      include: {
        employee: { select: { id: true, fullName: true, area: { select: { name: true } } } },
      },
      orderBy: { startDate: "asc" },
      take: params.limit ?? 200,
    });
  },

  /** Solicitações confirmadas que abrangem a data (quem está de férias). */
  onVacationAt(ref: Date, employeeIds?: string[]) {
    return prisma.vacationRequest.findMany({
      where: {
        status: "CONFIRMADA",
        startDate: { lte: ref },
        endDate: { gte: ref },
        ...(employeeIds ? { employeeId: { in: employeeIds } } : {}),
      },
      include: { employee: { select: { id: true, fullName: true, photoUrl: true } } },
    });
  },
};
