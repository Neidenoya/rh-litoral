import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { authConfig } from "./auth.config";
import { verifyCredentials } from "./verify-credentials";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  token: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
        token: { label: "Código 2FA", type: "text" },
      },
      authorize: async (raw) => {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password, token } = parsed.data;
        const result = await verifyCredentials(email, password, token);
        if (result.status !== "ok" || !result.user) return null;

        // Registra o último acesso (não bloqueia o login em caso de falha).
        await prisma.user
          .update({ where: { id: result.user.id }, data: { lastLoginAt: new Date() } })
          .catch(() => undefined);

        return result.user;
      },
    }),
  ],
});
