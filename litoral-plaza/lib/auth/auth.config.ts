import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@prisma/client";

/**
 * Configuração compartilhada do NextAuth (Auth.js).
 *
 * Este arquivo NÃO importa Prisma nem outras dependências de runtime Node,
 * para poder ser usado também no middleware (Edge Runtime). O provider de
 * Credentials, que usa o banco, é adicionado apenas em auth.ts (runtime Node).
 */

const PUBLIC_ROUTES = ["/login"];

export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8, // 8 horas
  },
  callbacks: {
    /** Protege as rotas no middleware. */
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const path = nextUrl.pathname;
      const isPublic = PUBLIC_ROUTES.some((r) => path.startsWith(r));

      if (isPublic) {
        // Já autenticado tentando acessar /login → manda para o dashboard.
        if (isLoggedIn && path.startsWith("/login")) {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
        return true;
      }

      // Rotas protegidas exigem sessão.
      return isLoggedIn;
    },

    /** Injeta dados do usuário no token JWT. */
    jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: UserRole }).role;
        token.employeeId = (user as { employeeId?: string | null }).employeeId ?? null;
      }
      return token;
    },

    /** Expõe role e employeeId na sessão do cliente/servidor. */
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as UserRole;
        session.user.employeeId = (token.employeeId as string | null) ?? null;
      }
      return session;
    },
  },
  providers: [], // preenchido em auth.ts
} satisfies NextAuthConfig;
