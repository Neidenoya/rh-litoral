# Estado atual — Litoral Plaza

Última atualização: fase de construção autônoma.

## O que está pronto e funcionando (dados reais)

| Área | Situação |
|------|----------|
| Fundação (Next.js + Prisma + PostgreSQL + Docker) | ✅ |
| Autenticação (NextAuth, bcrypt, JWT) + middleware | ✅ |
| RBAC (5 perfis) + escopo de dados (ALL/TEAM/SELF) | ✅ |
| Banco completo + migração + seed de demonstração (49 colaboradores) | ✅ |
| **Dashboard Executivo** (cards + gráficos, escopo por perfil) | ✅ |
| **Colaboradores** (lista, filtros, busca, paginação, cadastro, edição, perfil) | ✅ |
| **Organograma** (React Flow, expandir/recolher, busca, minimapa) | ✅ |
| **Férias** (fluxo Colaborador→Gestor→RH→Confirmação, saldos) | ✅ |
| **Aniversariantes** (hoje/semana/mês) | ✅ |
| **Tempo de Empresa** (marcos + ranking) | ✅ |
| **Experiência** (alertas 30/15/7 + decisão) | ✅ |
| **Vagas** (painel + lista) | ✅ (leitura) |
| **Movimentações** (linha do tempo, registro automático) | ✅ |
| **Documentos** (upload real + download com permissão/auditoria) | ✅ |
| **Calendário** (grade mensal consolidada) | ✅ |
| **Alertas** (central, resolver, regenerar idempotente) | ✅ |
| **Indicadores** (headcount, turnover, distribuições, tempo de empresa) | ✅ |
| **Administração** (estrutura, usuários, auditoria) | ✅ (leitura) |
| Auditoria de ações sensíveis | ✅ |
| CPF cifrado em repouso (AES‑256‑GCM) + máscara por perfil | ✅ |
| Testes (Vitest) das regras de negócio | ✅ 33 testes |
| Documentação técnica | ✅ |

## Próximos passos (documentados, não implementados)

Nenhuma funcionalidade foi simulada com dados falsos ou botões sem função. Os
itens abaixo são evoluções previstas:

1. **CRUD pela interface** da estrutura organizacional (empresas, unidades,
   departamentos, áreas, cargos, centros de custo) e dos **usuários** — hoje
   definidos via seed/carga inicial; as telas de Administração já exibem tudo.
2. **Vagas**: criação/edição pela interface (hoje leitura + geração de alertas).
3. **Movimentações manuais** pela interface (as automáticas já são registradas).
4. **Pesquisa inteligente** (doc 01 §18): a base de dados já é estruturada para
   respondê-las; a interface de perguntas em linguagem natural (IA) é evolução.
5. **Segurança adicional**: MFA para Diretoria/RH, rate limiting e refresh token.
6. **Integrações futuras**: folha, ponto, importação de Excel, Microsoft 365,
   e-mail/notificações — a arquitetura modular já está preparada.

## Decisões técnicas e de negócio registradas

- **Stack Next.js** (App Router) conforme especificação obrigatória, construída em
  `litoral-plaza/` preservando o conteúdo anterior do repositório.
- **RBAC por matriz em código** (perfis fixos) em vez de tabelas Role/Permission
  dinâmicas — mais simples de manter e auditar, evitando flexibilidade sem
  interface de gestão.
- **Prisma 6 (linha estável)** e **TanStack Table v8 (estável)** escolhidos por
  maturidade e compatibilidade; **Next.js** atualizado para versão corrigida do
  CVE‑2025‑66478. `npm audit` sem vulnerabilidades.
- **Cenário fictício "Litoral Plaza Shopping Center"** adotado para os dados de
  demonstração (não havia dados reais). Tudo deve ser substituído em produção.
