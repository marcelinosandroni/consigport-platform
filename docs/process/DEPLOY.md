# Deploy — Vercel (front) + Render (back)

> Registro de como a stack pública roda fora do Docker local: o frontend na
> Vercel, o backend e o mock da Central no Render, ambos com deploy a partir
> do repositório. O caminho local (compose) continua igual — ele não muda.

## URLs de produção

| Onde | O quê | URL |
|---|---|---|
| Vercel | Frontend (React 19 RSC + Nitro) | https://consigport.vercel.app |
| Render | API do backend (Spring Boot) | https://consigport-api-2mdv.onrender.com |
| Render | Mock da Central (Spring MVC) | https://consigport-central-mock-2mdv.onrender.com |
| Render | Postgres gerenciado (PG 18, ohio) | interno: `dpg-dc6621ijnfac73dpk980-a:5432` |

## Como o deploy acontece

- **Frontend:** push na `main` → Vercel builda (`npm run build` dentro de
  `frontend/`, com `VERCEL=1` o adapter Nitro emite a Build Output API) →
  deploy de produção no domínio estável. O projeto Vercel é o `consigport`,
  conectado ao repositório, com **Root Directory = `frontend`**.
- **Backend + mock + banco:** blueprint `render.yaml` na raiz do repositório.
  Mudanças no blueprint **não** aplicam sozinhas: o sync é manual —
  `render ea blueprints plan <id>` → `render ea blueprints approve <id>`
  (o `--auto-sync` ficou desligado de propósito: nada na infra muda sem
  aprovação explícita). Push na `main` reconstroi a imagem do serviço quando
  o CÓDIGO muda (auto-deploy do serviço), sem tocar na infraestrutura.

## Variáveis que não são segredo e por isso estão no blueprint

- `SERVER_PORT=10000` — o Spring lê `SERVER_PORT`; o Render escaneia a 10000.
- `DATABASE_URL=jdbc:postgresql://<host-interno>:5432/consigport` — **sem
  credenciais na URL**: o driver do PostgreSQL trata `user:senha@` como host
  e falha com `UnknownHostException`. `POSTGRES_USER`/`POSTGRES_PASSWORD`
  entram via `fromDatabase`.
- `CORS_ALLOWED_ORIGINS=https://consigport.vercel.app,http://localhost:5173`.
- `CENTRAL_BASE_URL` — hoje a URL **pública** do mock (ver abaixo).

Segredos: `HMAC_SECRET` é gerado pelo Render (`generateValue: true`) e o mock
herda o mesmo valor via `fromService` — enquanto o mock faz o papel da
Central, uma assinatura que ele não reproduz vira `401` e a operação cai.

## particularidades do plano free (vigente)

- O mock **não pode receber tráfego da rede privada** no plano free (só
  serviços pagos recebem). Por isso `CENTRAL_BASE_URL` aponta para a URL
  pública do mock — o HMAC continua válido. Para voltar à rede privada:
  subir o mock para um plano pago e trocar o valor para
  `http://consigport-central-mock-<sufixo>:10000` — o hostname interno do
  Render **leva o sufixo** do serviço (`-2mdv`), e o blueprint referencia o
  endereço via `fromService: {property: host}` ou `{property: hostport}`.
- Serviços free dormem após 15 min sem tráfego. O job do Hermes
  `consigport-keepwarm` pinga os dois `/actuator/health` a cada 10 minutos e
  avisa neste chat só quando algum falhar.
- O Postgres free **expira em 29/12/2026**; upgrade para um plano pago
  preserva os dados (o Flyway recria o schema no boot, de toda forma).

## O que falta para a produção "de verdade"

1. Deletar o serviço órfão `consigport-backend-2mdv` (primeira tentativa de
   nome, antes de `consigport-api`) no dashboard — ele reconstruía a cada
   push e falhava. Sem CLI de delete de serviço: a ação é do dashboard.
2. Cartão de pagamento + planos starter (≈ US$ 21/mês): fim do spin-down,
   mock recebendo rede privada, banco sem expiração.
3. Depois do upgrade: `CENTRAL_BASE_URL` de volta ao hostname privado.