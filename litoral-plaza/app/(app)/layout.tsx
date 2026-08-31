import { requireUser } from "@/lib/auth/session";
import { accessibleModules } from "@/lib/permissions/permissions";
import { EmployeeService } from "@/lib/services/employee.service";
import { AlertRepository } from "@/lib/repositories/alert.repository";
import { AppShell } from "@/components/layout/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const scopeIds = await EmployeeService.resolveScopeIds(user);
  const alertCount = await AlertRepository.countOpen(scopeIds);

  return (
    <AppShell
      user={{ name: user.name ?? "Usuário", email: user.email ?? "", role: user.role }}
      allowedModules={accessibleModules(user.role)}
      alertCount={alertCount}
    >
      {children}
    </AppShell>
  );
}
