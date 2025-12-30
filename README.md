# Pagamentos API

API REST em Node.js/TypeScript para gerenciar pagamentos via PIX ou cartao de credito, com integracao ao Mercado Pago usando arquitetura em camadas.

## Como rodar
- Instale dependencias: `npm install`
- Copie `.env.example` para `.env` e preencha `MERCADO_PAGO_ACCESS_TOKEN` (obrigatorio para cartoes).
- Desenvolvimento: `npm run dev`
- Build: `npm run build`
- Producao: `npm start`
- Testes rapidos: `npm test` (veja testes de integracao abaixo).

## Docker
- Build da imagem: `docker build -t pagamentos-api .`
- Rodar com variaveis do `.env`: `docker run --rm -p 3000:3000 --env-file .env pagamentos-api`
- Rodar passando variaveis manualmente: `docker run --rm -p 3000:3000 -e PORT=3000 -e MERCADO_PAGO_ACCESS_TOKEN=seu-token pagamentos-api`
- Docker Compose: `docker compose up --build`

## Endpoints
- `POST /api/payment` - cria pagamento (`cpf`, `description`, `amount`, `paymentMethod` = `PIX` ou `CREDIT_CARD`). Para cartao retorna `preference.id` e `initPoint`.
- `PUT /api/payment/:id` - atualiza `status` (`PENDING` | `PAID` | `FAIL`) e/ou `description`.
- `GET /api/payment/:id` - detalhes de um pagamento.
- `GET /api/payment?cpf=&paymentMethod=` - lista com filtros opcionais.
- `POST /api/payment/mercado-pago/webhook` - recebe callbacks do Mercado Pago (`external_reference` identifica o pagamento e atualiza `status`).

## Arquitetura
- `src/domain` - entidades e contratos.
- `src/application` - casos de uso e portas (Mercado Pago).
- `src/infra` - repositorios in-memory, cliente HTTP Mercado Pago e camada HTTP (Express).
- `src/main.ts` - composicao da aplicacao.

## Observacoes
- Repositorio atual pode usar armazenamento em memoria para simplificar; configure `DATABASE_URL` para usar Prisma/Postgres.
- Validacoes de entrada usam Zod (CPF com 11 digitos numericos, `amount` > 0).
- Callback do Mercado Pago mapeia `approved` -> `PAID`, `rejected/cancelled` -> `FAIL`.
- Garanta que `APP_BASE_URL` seja acessivel publicamente pelo Mercado Pago para receber o webhook (use tunel ou dominio).

## Banco de Dados (Postgres)
- Configure `DATABASE_URL` (ex.: `postgresql://postgres:postgres@localhost:5432/payments?schema=public`).
- Criar/atualizar schema local: `npm run prisma:migrate:dev` (gera migrations em `prisma/migrations/`).
- Gerar cliente Prisma: `npm run prisma:generate`.
- Aplicar migracoes em producao/CI: `npm run prisma:migrate:deploy`.
- Com Docker Compose (`docker compose up --build`), o container aplica `prisma migrate deploy` antes de subir a API.

## Temporal (opcional)
- Habilite com `TEMPORAL_ENABLED=true` e configure `TEMPORAL_ADDRESS`, `TEMPORAL_NAMESPACE`, `TEMPORAL_TASK_QUEUE`.
- Rode o worker: `npm run temporal:worker` (requer servidor Temporal rodando).
- Quando habilitado, pagamentos de cartao sao orquestrados via workflow que cria a preferencia do Mercado Pago de forma duravel.

## Testes
- Unitarios (repo em memoria): `npm test`.
- Integracao com Prisma/Postgres: defina `TEST_DATABASE_URL` e rode `npm test` (os testes em `tests/prisma.integration.test.ts` aplicam `prisma migrate deploy` automaticamente). Sem a variavel, os testes sao pulados.
