# Consultas SQL — Indicadores de RH

Consultas de referência (PostgreSQL) usadas pelos indicadores. Os nomes de tabela
seguem o padrão do Prisma (identificadores entre aspas duplas). Na aplicação, os
mesmos cálculos são feitos nos *services* (`DashboardService`), mas estas versões
SQL servem para relatórios e conferência.

> Observação: colaborador **ativo** = `status <> 'DESLIGADO'` e sem `terminationDate`
> anterior à data de referência.

## Headcount atual

```sql
SELECT count(*) AS headcount
FROM "Employee"
WHERE status <> 'DESLIGADO'
  AND "hireDate" <= now()
  AND ("terminationDate" IS NULL OR "terminationDate" > now());
```

## Headcount por departamento

```sql
SELECT d.name AS departamento, count(*) AS headcount
FROM "Employee" e
JOIN "Department" d ON d.id = e."departmentId"
WHERE e.status <> 'DESLIGADO'
GROUP BY d.name
ORDER BY headcount DESC;
```

## Admissões nos últimos 12 meses (por mês)

```sql
SELECT date_trunc('month', "hireDate") AS mes, count(*) AS admissoes
FROM "Employee"
WHERE "hireDate" >= (now() - interval '12 months')
GROUP BY 1
ORDER BY 1;
```

## Desligamentos nos últimos 12 meses (por mês)

```sql
SELECT date_trunc('month', "terminationDate") AS mes, count(*) AS desligamentos
FROM "Employee"
WHERE "terminationDate" >= (now() - interval '12 months')
GROUP BY 1
ORDER BY 1;
```

## Turnover (12 meses)

`turnover = média(admissões, desligamentos) / headcount médio do período`.

```sql
WITH periodo AS (
  SELECT
    (SELECT count(*) FROM "Employee"
       WHERE "hireDate" >= now() - interval '12 months') AS admissoes,
    (SELECT count(*) FROM "Employee"
       WHERE "terminationDate" >= now() - interval '12 months') AS desligamentos,
    (SELECT count(*) FROM "Employee"
       WHERE status <> 'DESLIGADO') AS hc_atual
)
SELECT round(((admissoes + desligamentos) / 2.0) / NULLIF(hc_atual, 0) * 100, 1) AS turnover_pct
FROM periodo;
```

## Tempo de empresa (distribuição por faixa)

```sql
SELECT
  CASE
    WHEN age(now(), "hireDate") < interval '1 year'  THEN '< 1 ano'
    WHEN age(now(), "hireDate") < interval '3 years' THEN '1 a 3 anos'
    WHEN age(now(), "hireDate") < interval '5 years' THEN '3 a 5 anos'
    WHEN age(now(), "hireDate") < interval '10 years' THEN '5 a 10 anos'
    ELSE '10+ anos'
  END AS faixa,
  count(*) AS colaboradores
FROM "Employee"
WHERE status <> 'DESLIGADO'
GROUP BY 1
ORDER BY min("hireDate") DESC;
```

## Próximos marcos de empresa (aniversário de admissão nos próximos 30 dias)

```sql
SELECT "fullName",
       date_part('year', age(now(), "hireDate")) AS anos_completos
FROM "Employee"
WHERE status <> 'DESLIGADO'
  AND to_char("hireDate", 'MM-DD') BETWEEN to_char(now(), 'MM-DD')
                                       AND to_char(now() + interval '30 days', 'MM-DD')
ORDER BY to_char("hireDate", 'MM-DD');
```

## Aniversariantes do mês

```sql
SELECT "fullName", "birthDate"
FROM "Employee"
WHERE status <> 'DESLIGADO'
  AND date_part('month', "birthDate") = date_part('month', now())
ORDER BY date_part('day', "birthDate");
```

## Férias vencidas ou próximas do vencimento

```sql
SELECT e."fullName",
       (b."entitledDays" - b."usedDays" - b."scheduledDays") AS saldo,
       b."concessiveDeadline"
FROM "VacationBalance" b
JOIN "Employee" e ON e.id = b."employeeId"
WHERE (b."entitledDays" - b."usedDays" - b."scheduledDays") > 0
  AND b."concessiveDeadline" <= now() + interval '90 days'
ORDER BY b."concessiveDeadline";
```

## Quem está de férias hoje

```sql
SELECT e."fullName", r."startDate", r."endDate"
FROM "VacationRequest" r
JOIN "Employee" e ON e.id = r."employeeId"
WHERE r.status = 'CONFIRMADA'
  AND now() BETWEEN r."startDate" AND r."endDate";
```

## Subárvore de um gestor (organograma / escopo)

```sql
WITH RECURSIVE subtree AS (
  SELECT id FROM "Employee" WHERE "managerId" = $1
  UNION ALL
  SELECT e.id FROM "Employee" e
  JOIN subtree s ON e."managerId" = s.id
)
SELECT id FROM subtree;
```
