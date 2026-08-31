import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma como singleton.
 *
 * Em desenvolvimento, o hot-reload do Next.js recria os módulos a cada
 * alteração; sem o singleton, várias instâncias do PrismaClient seriam
 * criadas e o pool de conexões estouraria. Guardamos a instância no escopo
 * global para reutilizá-la.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
