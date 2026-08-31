import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth/auth.config";

// Instância edge-safe (sem provider de Credentials/Prisma) apenas para o
// middleware de proteção de rotas. A verificação usa o token JWT.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // Protege tudo, exceto assets estáticos, imagens e as rotas internas da API
  // de autenticação (que precisam ser públicas).
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|logo.svg|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)",
  ],
};
