import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function SemPermissaoPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-warning/10 text-warning">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <h1 className="font-heading text-2xl font-bold text-foreground">Acesso não autorizado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seu perfil não tem permissão para acessar esta área. Se você acredita que isso é um
          engano, fale com o RH ou com o administrador do sistema.
        </p>
        <Link href="/dashboard" className="btn-primary mt-6 inline-flex">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
