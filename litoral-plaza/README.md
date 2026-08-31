# LITORAL PLAZA — Gestão Integrada de Pessoas

Plataforma corporativa de gestão de pessoas para a administração de um shopping
center. Centraliza o cadastro de colaboradores como **fonte única de verdade** e
oferece organograma automático, férias, aniversários, tempo de empresa,
experiência, vagas, movimentações, documentos, calendário, alertas, dashboards e
indicadores — com controle de acesso por perfil (RBAC), auditoria e cuidados de LGPD.

> Aplicação construída conforme a especificação dos documentos do projeto
> (Modo Autônomo, Regras de Negócio, Arquitetura Técnica e Execução).

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend/Backend | **Next.js 15** (App Router) + **React 19** + **TypeScript** |
| Estilo | **Tailwind CSS** (tema claro/escuro, Inter + Manrope) |
| Banco | **PostgreSQL** + **Prisma** ORM |
| Autenticação | **NextAuth (Auth.js)** — Credentials + JWT |
| Validação | **Zod** + **React Hook Form** |
| Organograma | **React Flow** (`@xyflow/react`) |
| Gráficos | **Recharts** |
| Tabelas | **TanStack Table** |
| Testes | **Vitest** + **Testing Library** |
| Container | **Docker** + **docker-compose** |

Arquitetura em camadas: `Componentes → Server Actions/API → Services → Repositories → Prisma → PostgreSQL`.
As regras de negócio ficam nos **services**, nunca nos componentes.

---

## Como executar (desenvolvimento)

Pré-requisitos: **Node.js 20+** e um **PostgreSQL** acessível (local ou via Docker).

### Opção A — Banco via Docker (recomendado)

```bash
# 1) Sobe apenas o PostgreSQL (volume persistente)
docker compose up -d db

# 2) Configura o ambiente
cp .env.example .env
# edite o .env se necessário (o padrão já aponta para o Postgres do compose)

# 3) Instala dependências, aplica o schema e popula dados de demonstração
npm install
npm run prisma:deploy      # cria as tabelas
npm run db:seed            # popula dados fictícios de demonstração

# 4) Sobe a aplicação
npm run dev
```

Acesse **http://localhost:3000**.

### Opção B — Tudo via Docker

```bash
cp .env.example .env
docker compose up -d          # sobe banco + aplicação
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed
```

### Acessos de demonstração

Após o seed, use a senha **`Litoral@2026`** com qualquer um dos e-mails:

| Perfil | E-mail | O que enxerga |
|--------|--------|---------------|
| Administrador | `admin@litoralplaza.com.br` | Tudo |
| RH | `rh@litoralplaza.com.br` | Gestão completa de pessoas |
| Diretoria | `diretoria@litoralplaza.com.br` | Indicadores (somente leitura) |
| Gestor | `gestor@litoralplaza.com.br` | Apenas a própria equipe |
| Colaborador | `colaborador@litoralplaza.com.br` | Apenas os próprios dados |

> ⚠️ Dados e senhas são **de demonstração**. Troque-os antes de usar em produção.

---

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Ambiente de desenvolvimento |
| `npm run build` / `npm start` | Build e execução de produção |
| `npm run lint` | ESLint |
| `npm test` | Testes (Vitest) |
| `npm run prisma:migrate` | Cria/aplica migração (dev) |
| `npm run prisma:deploy` | Aplica migrações (produção) |
| `npm run db:seed` | Popula dados de demonstração |
| `npm run db:reset` | Recria o banco e popula (apaga tudo) |
| `npm run prisma:studio` | Abre o Prisma Studio |

---

## Módulos

Dashboard · Colaboradores · Organograma · Férias · Aniversariantes ·
Tempo de Empresa · Experiência · Vagas · Movimentações · Documentos ·
Calendário · Alertas · Indicadores · Administração.

---

## Documentação técnica

- [`docs/architecture.md`](docs/architecture.md) — arquitetura e organização do código
- [`docs/database.md`](docs/database.md) — modelo de dados
- [`docs/api.md`](docs/api.md) — endpoints e Server Actions
- [`docs/sql-queries.md`](docs/sql-queries.md) — consultas SQL dos indicadores
- [`docs/deployment.md`](docs/deployment.md) — implantação
- [`docs/STATUS.md`](docs/STATUS.md) — estado atual, decisões e próximos passos

---

## Segurança e LGPD

- Autenticação com hash **bcrypt** e sessão **JWT**; rotas protegidas por middleware.
- **RBAC** com 5 perfis e **escopo de dados** (Diretoria/RH veem tudo; Gestor vê a
  equipe; Colaborador vê a si).
- **CPF cifrado em repouso** (AES-256-GCM) e exibido mascarado para perfis sem
  autorização.
- **Auditoria** de ações sensíveis (criação/edição de colaborador, aprovações,
  download de documentos, etc.).
