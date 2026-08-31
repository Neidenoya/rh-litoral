# Arquitetura — Litoral Plaza

## Visão geral

Aplicação **Next.js (App Router)** full-stack: a mesma base entrega a interface
(React Server/Client Components) e o backend (Route Handlers e Server Actions).
O acesso a dados usa **Prisma** sobre **PostgreSQL**.

## Camadas

```
Componentes (app/, components/)
        ↓            ↑
Server Actions (actions/)  /  Route Handlers (app/api/)
        ↓
Services (lib/services/)        ← regras de negócio
        ↓
Repositories (lib/repositories/) ← acesso a dados
        ↓
Prisma (lib/db/prisma.ts)
        ↓
PostgreSQL
```

**Regra:** regras de negócio ficam nos *services*, nunca nos componentes. Os
*repositories* concentram as consultas Prisma. Componentes chamam *Server Actions*
(mutações) ou consomem *services* diretamente em Server Components (leitura).

## Estrutura de pastas

```
app/                 Rotas (App Router)
  (app)/             Grupo autenticado (layout com menu + proteção)
  api/               Route Handlers (auth, download de documentos)
  login/             Tela de login
actions/             Server Actions (mutações): auth, employees, vacations, ...
components/           Componentes de UI, layout, gráficos e por módulo
lib/
  auth/              Configuração NextAuth, sessão e helpers de permissão
  db/                Cliente Prisma (singleton)
  permissions/       Matriz RBAC e escopo de dados
  repositories/      Acesso a dados (Prisma)
  services/          Regras de negócio
  utils/             Datas, férias, criptografia, formatação, rótulos
  validations/       Esquemas Zod
prisma/              schema.prisma, migrações e seed
tests/               Testes (Vitest)
docs/                Documentação
```

## Autenticação e autorização

- **NextAuth (Auth.js)** com provider **Credentials** e sessão **JWT**.
- `lib/auth/auth.config.ts` é *edge-safe* (sem Prisma) e usado pelo `middleware.ts`
  para proteger rotas; `lib/auth/auth.ts` adiciona o provider (runtime Node).
- **RBAC** em `lib/permissions/permissions.ts`: matriz perfil × módulo × ação,
  além do **escopo de dados** (`ALL` / `TEAM` / `SELF`).
- Helpers em `lib/auth/session.ts`: `requireUser`, `requireModule`,
  `assertPermission`.

## Escopo de dados

`EmployeeService.resolveScopeIds(user)` retorna os IDs que o usuário pode enxergar:

- **ADMIN / RH / DIRETORIA** → todos (`undefined`).
- **GESTOR** → o próprio colaborador + toda a subárvore (CTE recursiva).
- **COLABORADOR** → apenas o próprio registro.

Todos os módulos aplicam esse escopo nas consultas e agregações.

## Organograma

Projeção derivada da relação `Employee.managerId` (auto-relacionamento). A
subárvore de um gestor é obtida por **CTE recursiva** no PostgreSQL
(`OrganizationRepository.descendantIds`), o que também previne ciclos ao trocar
o gestor de um colaborador.

## Auditoria

`AuditService` registra ações sensíveis (`AuditLog`): usuário, ação, entidade,
identificador e um *diff* dos campos relevantes. Nunca interrompe a operação
principal.
