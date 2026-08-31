import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import { AuditService } from "./audit.service";
import type { SessionUser } from "@/lib/auth/session";
import type { UserRole } from "@prisma/client";

class BusinessError extends Error {}

const nn = (v?: string | null) => (v && v.trim() !== "" ? v.trim() : null);

export class UserAdminService {
  static list() {
    return prisma.user.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      include: { employee: { select: { fullName: true } } },
    });
  }

  static async create(
    actor: SessionUser,
    input: { name: string; email: string; role: UserRole; password: string; employeeId?: string },
  ) {
    const email = input.email.toLowerCase().trim();
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) throw new BusinessError("Já existe um usuário com este e-mail.");

    const employeeId = nn(input.employeeId);
    if (employeeId) {
      const linked = await prisma.user.findUnique({ where: { employeeId } });
      if (linked) throw new BusinessError("Este colaborador já está vinculado a outro usuário.");
    }

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        role: input.role,
        passwordHash: await bcrypt.hash(input.password, 10),
        employeeId,
      },
    });
    await AuditService.record({ userId: actor.id, userEmail: actor.email, action: "CREATE", entity: "User", entityId: user.id });
    return user;
  }

  static async update(
    actor: SessionUser,
    input: { id: string; name?: string; role?: UserRole; isActive?: boolean; employeeId?: string },
  ) {
    const current = await prisma.user.findUnique({ where: { id: input.id } });
    if (!current) throw new BusinessError("Usuário não encontrado.");

    // Trava: não remover o último ADMIN ativo (por rebaixamento ou desativação).
    const demoting = current.role === "ADMIN" && input.role && input.role !== "ADMIN";
    const deactivating = current.role === "ADMIN" && input.isActive === false;
    if (demoting || deactivating) {
      const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
      if (activeAdmins <= 1) {
        throw new BusinessError("Não é possível remover o último administrador ativo do sistema.");
      }
    }

    const employeeId = input.employeeId !== undefined ? nn(input.employeeId) : undefined;
    if (employeeId) {
      const linked = await prisma.user.findFirst({ where: { employeeId, NOT: { id: input.id } } });
      if (linked) throw new BusinessError("Este colaborador já está vinculado a outro usuário.");
    }

    const user = await prisma.user.update({
      where: { id: input.id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.role ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.employeeId !== undefined ? { employeeId } : {}),
      },
    });
    await AuditService.record({ userId: actor.id, userEmail: actor.email, action: "UPDATE", entity: "User", entityId: user.id });
    return user;
  }

  static async resetPassword(actor: SessionUser, id: string, password: string) {
    await prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
    await AuditService.record({ userId: actor.id, userEmail: actor.email, action: "PASSWORD_RESET", entity: "User", entityId: id });
  }

  static isBusinessError(e: unknown): e is BusinessError {
    return e instanceof BusinessError;
  }
}
