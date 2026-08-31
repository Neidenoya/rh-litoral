# API e Server Actions — Litoral Plaza

A aplicação usa principalmente **Server Actions** (mutações) e **Server
Components** (leitura via *services*). Há **Route Handlers** para autenticação e
para o download autenticado de documentos.

## Padrão de resposta (Server Actions)

Sucesso:
```json
{ "success": true, "data": { }, "meta": { } }
```
Erro:
```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Mensagem clara", "fields": {} } }
```

Códigos: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`,
`CONFLICT`, `BUSINESS_RULE`, `INTERNAL_ERROR`.

## Route Handlers

| Método | Rota | Descrição |
|--------|------|-----------|
| GET/POST | `/api/auth/[...nextauth]` | Fluxo NextAuth (login, sessão, logout) |
| GET | `/api/documentos/[id]` | Download de documento (valida sessão, permissão de escopo e protege contra *path traversal*; registra auditoria) |

## Server Actions

### Autenticação (`actions/auth.ts`)
- `authenticate(state, formData)` — login por credenciais.
- `logout()` — encerra a sessão.

### Colaboradores (`actions/employees.ts`)
- `createEmployee(input)` — valida (Zod), cifra o CPF, cria o colaborador,
  registra movimentação de admissão e auditoria. Requer `colaboradores:create`.
- `updateEmployee(input)` — atualiza dados; detecta mudanças de cargo/área/gestor/
  situação e gera movimentações; previne ciclos na hierarquia. Requer
  `colaboradores:edit`.

### Férias (`actions/vacations.ts`)
- `requestVacation(input)` — cria solicitação (colaborador para si; RH para
  qualquer um) validando saldo e datas.
- `actOnVacation(requestId, action, comment?)` — executa a ação do fluxo
  (`APROVAR`, `REPROVAR`, `SOLICITAR_ALTERACAO`, `CONFIRMAR`, `CANCELAR`) conforme
  o perfil e a etapa.

### Experiência (`actions/probation.ts`)
- `decideProbation(id, decision)` — `EFETIVAR`, `PRORROGAR` ou `DESLIGAR`,
  refletindo na situação do colaborador. Requer `experiencia:approve`.

### Documentos (`actions/documents.ts`)
- `uploadDocument(formData)` — recebe o arquivo (até 10 MB), grava no
  armazenamento e cria o registro. Requer `documentos:create`.

### Alertas (`actions/alerts.ts`)
- `resolveAlert(id)` — marca como resolvido.
- `regenerateAlerts()` — regera os alertas a partir do estado atual (idempotente).

## Serviços de leitura (Server Components)

`EmployeeService`, `DashboardService`, `PeopleInsightsService`,
`OrganizationChartService`, `VacationCalculationService`, `ProbationService`,
`CalendarService`, `AlertRepository`, `AuditService` — todos aplicam o **escopo de
dados** do perfil quando recebem `restrictToIds`.
