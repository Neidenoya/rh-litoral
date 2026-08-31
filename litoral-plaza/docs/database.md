# Modelo de dados — Litoral Plaza

Banco **PostgreSQL**, modelado com **Prisma** (`prisma/schema.prisma`). O
**Employee** (colaborador) é a fonte única de verdade; os demais módulos se
relacionam a ele.

## Entidades

### Autenticação / RBAC
- **User** — login do sistema. `email`, `passwordHash` (bcrypt), `role`
  (`UserRole`), `isActive`, vínculo opcional 1‑1 com `Employee`.

### Estrutura organizacional
- **Company** (empresa) → **Unit** (unidade), **Department** (departamento),
  **Position** (cargo), **CostCenter** (centro de custo).
- **Department** → **Area** (área).

### Colaborador
- **Employee** — dados pessoais (nome, nome social, matrícula, nascimento, e‑mail,
  telefone, foto, **CPF cifrado**) e profissionais (admissão, desligamento, tipo de
  contrato, função, jornada, situação). FKs para toda a estrutura e
  `managerId` (auto‑relacionamento para o organograma).

### Movimentações / histórico
- **EmployeeMovement** — admissão, promoção, transferência, mudanças de
  cargo/área/gestor, afastamento, retorno e desligamento. Nunca apagado.

### Férias
- **VacationBalance** — período aquisitivo, período concessivo, dias de direito,
  gozados e agendados.
- **VacationRequest** — solicitação e situação no fluxo.
- **VacationApprovalHistory** — trilha das ações de aprovação.

### Experiência
- **ProbationPeriod** — contrato de experiência, prorrogação e decisão.

### Vagas
- **JobVacancy** — cargo, área, gestor, motivo, previsão e situação.

### Documentos
- **EmployeeDocument** — metadados do arquivo (tipo, validade, chave de
  armazenamento). Arquivos ficam fora do banco (diretório `uploads/`).

### Alertas e auditoria
- **Alert** — alertas gerados de forma idempotente (chave de deduplicação).
- **AuditLog** — trilha de auditoria.

## Enums principais

`UserRole`, `EmployeeStatus`, `EmploymentType`, `MovementType`,
`VacationRequestStatus`, `VacationApprovalAction`, `VacancyStatus`,
`ProbationStatus`, `ProbationDecision`, `AlertType`, `AlertPriority`,
`AlertStatus`, `DocumentType`.

## Índices

Índices em `Employee` (`managerId`, `status`, `companyId`, `departmentId`,
`areaId`, `positionId`, `hireDate`, `birthDate`) e nas chaves de consulta dos
demais modelos (situação de férias, prazos, tipos de alerta, auditoria).

## Relações-chave

- `User.employeeId → Employee.id` (1‑1 opcional)
- `Employee.managerId → Employee.id` (hierarquia / organograma)
- `Employee.{companyId,unitId,departmentId,areaId,positionId,costCenterId}` →
  estrutura organizacional
- `VacationRequest.employeeId → Employee.id`, `VacationRequest.balanceId →
  VacationBalance.id`

O diagrama completo e os tipos estão em `prisma/schema.prisma`.
