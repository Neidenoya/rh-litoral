# Implantação — Litoral Plaza

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `DATABASE_URL` | Conexão PostgreSQL (`postgresql://usuario:senha@host:5432/litoral_plaza?schema=public`) |
| `AUTH_SECRET` | Segredo do NextAuth. Gere com `openssl rand -base64 48` |
| `NEXTAUTH_URL` | URL pública da aplicação |
| `FIELD_ENCRYPTION_KEY` | Chave AES‑256 do CPF (64 hex). Gere com `openssl rand -hex 32` |

Modelo completo em [`.env.example`](../.env.example).

## Docker (servidor próprio) — recomendado para produção interna

```bash
cp .env.example .env
# defina AUTH_SECRET e FIELD_ENCRYPTION_KEY com valores fortes
docker compose up -d --build
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed   # opcional: dados de demonstração
```

- `docker-compose.yml` sobe **PostgreSQL** (volume persistente `db_data`) e a
  **aplicação** (imagem *standalone* do Next.js).
- A aplicação aplica as migrações no boot (`prisma migrate deploy`).

## Node.js direto (sem Docker)

```bash
npm ci
npm run build
npm run prisma:deploy
npm start           # porta 3000 (ajuste PORT se necessário)
```

Mantenha o processo ativo com um gerenciador (pm2, systemd) e um proxy reverso
(nginx) para HTTPS.

## Primeiro acesso

1. Aplique as migrações (`prisma migrate deploy`).
2. (Opcional) rode o seed apenas em ambientes de teste.
3. Em produção, **crie os usuários reais** e **remova os de demonstração**;
   troque a senha padrão.

## Checklist de produção

- [ ] `AUTH_SECRET` e `FIELD_ENCRYPTION_KEY` fortes e exclusivos.
- [ ] Banco com **backup diário** (ex.: `pg_dump`).
- [ ] Usuários de demonstração removidos e senha padrão trocada.
- [ ] Seed desativado em produção.
- [ ] HTTPS habilitado (proxy reverso).
- [ ] Diretório `uploads/` em volume persistente e incluído no backup.

## Backup

```bash
# Banco
pg_dump -U litoral -d litoral_plaza -F c -f backup_$(date +%F).dump
# Documentos
tar czf uploads_$(date +%F).tgz uploads/
```
