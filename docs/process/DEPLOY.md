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
- **Dockerfiles no Render:** o Render constrói a imagem direto do checkout do
  git (sem jar/dist pré-compilados). Por isso `backend/Dockerfile` e
  `central-convenios-mock-api/Dockerfile` são **autocontidos** (multi-stage:
  Maven compila o jar dentro do build) — o mesmo Dockerfile serve GHCR e
  Render. O caminho legado `central-convenios-mock/Dockerfile` existe só como
  compatibilidade até o sync do blueprint (o dashboard do serviço
  `consigport-central-mock` ainda aponta para ele).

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
- **Sem keep-warm, por decisão de produto.** O Render free dá **750 h de
  instância por workspace/mês** — dois serviços 24/7 (~1.488 h) estourariam a
  cota e o Render suspenderia os dois até o mês seguinte. Serviços free dormem
  após 15 min sem tráfego e acordam em ~1 min: o front trata o despertar como
  estado da experiência (aviso, ETA aprendido, navegação sem backend, fila de
  reexecução — tarefas 5.2–5.5 do backlog).
- O Postgres free **expira em 29/12/2026**; upgrade para um plano pago
  preserva os dados (o Flyway recria o schema no boot, de toda forma).

## O que falta para a produção "de verdade"

1. Cartão de pagamento + planos starter (≈ US$ 21/mês): fim do spin-down,
   mock recebendo rede privada, banco sem expiração.
2. Depois do upgrade: `CENTRAL_BASE_URL` de volta ao hostname privado.

(O serviço órfão da primeira tentativa de nome, `consigport-backend-2mdv`,
já foi excluído via `DELETE /v1/services/<id>` — o workspace tem hoje
exatamente os três recursos acima.)

## DEV na VM (EC2) — o ambiente de homologação

O staging foi aposentado (07/12/2026). A homologação agora é o **DEV permanente
na VM**, alimentado por todo merge em `develop`:

- `cd-develop` publica as imagens `sha-<commit completo>` no GHCR (`images`) e
  roda `compose.dev.yaml` na VM (`deploy`).
- Antes do `up`, o job sincroniza o `compose.dev.yaml` do checkout para
  `/opt/consigport/compose.dev.yaml` (via `ssh`, conteúdo por stdin, troca
  atômica precedida de `docker compose config -q`); a cópia anterior vira
  backup em `~/.consigport/compose.dev.yaml.bak-<timestamp>` (últimas 5). O job
  confere o `sha256` do arquivo no host contra o do repo e falha se divergir —
  merge que mexe no compose entra no stack, não fica só no repositório.
- Quatro health probes depois do `up`: backend `:8080`, mock `:8081`, front
  `:5173`, painel `:5174`. **Probe que não responde derruba o job** — o deploy
  não passa com um serviço fora.
- O último passo confere que o container em execução roda exatamente a imagem
  `sha-<commit>`; se a VM tiver ficado com a tag anterior, o job falha.
- O owner valida em `consigport.dev.marcelinosandroni.com` e
  `payrollhub.dev.marcelinosandroni.com` antes de pedir uma release.
- Rollback: redisparar `cd-develop` no commit anterior (as imagens são
  `sha-<commit>`, então voltar é redeploy, não `git revert`).
- O TLS/domínio dos dois hosts é camada separada (proxy na frente das portas
  5173/5174); o workflow fala direto com o compose.

### 1. Pré-requisitos na VM

| Item | Valor |
|---|---|
| SO | Ubuntu 22.04/24.04 (ou Amazon Linux com Docker CE) |
| Docker | Engine + plugin `docker compose v2` |
| Usuário do deploy | aquele do secret `EC2_USER`, com acesso ao grupo `docker` |
| Diretório do stack | `/opt/consigport` com `compose.dev.yaml` (sincronizado do repo a cada deploy) |
| Segredos do stack | `/etc/consigport/dev.env` (modo `600`, dono `ec2-user`) |
| Portas liberadas no security group | `22` (do GitHub Actions), `8080`, `8081`, `5173`, `5174` (ou só do proxy) |
| Pacotes GHCR | privados → a VM precisa de `docker login ghcr.io` com PAT `read:packages` |

### 2. Bootstrap da VM (uma vez)

```bash
# Docker Engine + compose plugin (Ubuntu)
sudo apt-get update && sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

```bash
# O stack: só o compose.dev.yaml é necessário
sudo mkdir -p /opt/consigport /etc/consigport
sudo chown "$USER" /opt/consigport
git clone --depth 1 --branch develop https://github.com/marcelinosandroni/consigport-platform.git /opt/consigport
# (o clone completo não é necessário: o workflow envia compose.dev.yaml e faz `cd /opt/consigport`)
```

```bash
# /etc/consigport/dev.env — segredos do stack, nunca versionados
sudo install -d -m 700 /etc/consigport
sudo sh -c 'umask 077; cat > /etc/consigport/dev.env' <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 32)
HMAC_SECRET=$(openssl rand -hex 32)
MOCK_HMAC_SECRET=$(openssl rand -hex 32)
CORS_ALLOWED_ORIGINS=https://consigport.dev.marcelinosandroni.com,https://payrollhub.dev.marcelinosandroni.com
EOF
sudo chmod 600 /etc/consigport/dev.env && sudo chown root:root /etc/consigport/dev.env
```

```bash
# Acesso ao GHCR pelos job tokens: PAT classic com escopo APENAS read:packages
printf '%s' "$GHCR_PAT" | docker login ghcr.io -u marcelinosandroni --password-stdin
```

O PAT fica em `~/.docker/config.json` do usuário do deploy. Não use token com
`write:packages` na VM: ela só lê.

### 3. Registros no GitHub (uma vez)

```bash
# Chave de deploy dedicada (sem passphrase, só para este pipeline)
ssh-keygen -t ed25519 -C "github-actions:cd-develop" -f ~/.ssh/consigport_dev_deploy -N ""
ssh-copy-id -i ~/.ssh/consigport_dev_deploy.pub "$EC2_USER@$EC2_HOST"

gh secret set EC2_HOST --body "$EC2_HOST"
gh secret set EC2_USER --body "$EC2_USER"
gh secret set EC2_SSH_KEY < ~/.ssh/consigport_dev_deploy

# Opcional, recomendado: fixa a chave do host (sem trust-on-first-use)
ssh-keyscan -H "$EC2_HOST" | gh secret set EC2_SSH_HOST_KEY

# O environment guarda a aprovação humana, se você quiser exigir uma
gh api -X PUT repos/marcelinosandroni/consigport-platform/environments/dev

# Liga o deploy (desligado: sem a variável o job é pulado)
gh variable set DEV_DEPLOY_ENABLED --body true
```

### 4. Segurança das secrets

| Regra | Por quê |
|---|---|
| Secrets só em `env:` do step, nunca `${{ secrets.X }}` dentro de `run:` | um valor com aspas, `$()` ou quebra de linha não vira comando |
| `umask 077` e `chmod 600` na chave e no `known_hosts` | o arquivo existe só enquanto o step roda, e só o dono lê |
| `EC2_SSH_HOST_KEY` (secret) em vez de `ssh-keyscan` | sem TOFU: um DNS/host comprometido não vira MITM do deploy |
| `ssh -o BatchMode=yes` | falha em vez de pedir senha; o job não pendura |
| PAT do GHCR com `read:packages` só | vazamento na VM não publica imagem |
| `/etc/consigport/dev.env` modo 600, dono root | segredos do stack fora do git e fora do ubuntu user leitura livre |
| Nenhum segredo ecoado no log | o `pull`/`up` usa `--env-file`; o workflow não imprime o arquivo |
| Rotação | chave: gerar par novo, `ssh-copy-id`, trocar `EC2_SSH_KEY`, remover a chave antiga do `authorized_keys`. `dev.env`: trocar os valores e rodar `cd-develop` (`up -d` recria os containers) |

### 5. Verificação depois do deploy

```bash
gh run list --workflow=cd-develop.yml --limit 1
# job "Deploy the DEV stack" verde + "Report the deployed SHA" no summary
ssh "$EC2_USER@$EC2_HOST" 'docker compose --env-file /etc/consigport/dev.env -f /opt/consigport/compose.dev.yaml ps'
```

Se o job `deploy` aparecer como **skipped**, a variável `DEV_DEPLOY_ENABLED`
não está `true` ou o environment `dev` está esperando aprovação.

O deploy de produção continua manual: `cd-production` por `workflow_dispatch`,
com aprovação do environment `production`. Nenhuma tag dispara deploy.

---

## Histórico: staging (aposentado em 07/12/2026)

> `cd-staging.yml` foi removido e o branch `staging` está congelado. O texto
> abaixo fica como registro do ciclo que foi substituído pelo DEV na VM.

O staging era a **stack completa da produção, em recursos próprios**, criada e
destruída por comando: `render.staging.yaml` é o blueprint paralelo (nomes
`-stg`, branch `staging`) e `scripts/render-staging-up.sh` /
`scripts/render-staging-down.sh` sobem e derrubam os três recursos. O front do
staging era o **preview da Vercel do branch `staging`**.

```bash
git switch staging && git push   # o blueprint lê o arquivo do branch
scripts/render-staging-up.sh     # cria api-stg + mock-stg + db-stg
scripts/render-staging-down.sh   # destrói os três (idempotente)
```

### Como o `up` trabalha (duas passadas)

1. **Valida** `render.staging.yaml` (`render blueprints validate`).
2. **Reusa ou cria** o Blueprint `consigport-staging` (repo, branch `staging`,
   path `render.staging.yaml`, `--auto-sync=false`: nada muda sem aprovação).
   O id do Blueprint fica em `~/.cache/render-staging/blueprint-id`.
3. **Aprova a primeira sync** — cria `consigport-api-stg`,
   `consigport-central-mock-stg` e `consigport-db-stg`.
4. **Descobre o host do banco** (o host interno do Render Postgres é o próprio
   id `dpg-…-a`), regrava `DATABASE_URL` e a URL real do mock em
   `CENTRAL_BASE_URL`, **comita e pusha em `staging`** e aprova a segunda sync.
   O host só existe depois do banco — por isso a sincronização é em duas
   passadas, e o valor placeholder nunca sobrevive a um ciclo.
5. **Espera os dois `/actuator/health`** ficarem `UP` e imprime as URLs.
   Se a sync falhar, o script morre na hora apontando para o dashboard do
   Blueprint (uma sync com erro PAUSA o Blueprint).

Os nomes do Render **ganham sufixo quando o nome base já existe** (produção:
`-2mdv`; staging, em 30/11/2026: `-ilad` — `consigport-api-stg-ilad`,
`consigport-central-mock-stg-ilad`, `consigport-db-stg-ilad`). Os scripts
asseguram o match por prefixo; o `up` reescreve `CENTRAL_BASE_URL` com a URL
que o Render atribuiu de fato.

### ⚠ A parede do plano free: um único Postgres free por workspace

**Verificado em 30/11/2026.** O Render permite **apenas um Postgres `free`
ativo por workspace** ([docs do plano free](https://render.com/docs/free)) — e
a produção já ocupa essa vaga (`consigport-db-2mdv`). Consequência medida no
ciclo real de homologação:

```text
Blueprint consigport-staging (exs-dc6tsru1egvs73f6vo90)
sync exe-dc6tvgd9el5s73fn43a0  state=error  20:42:42 → 20:45:13
sync exe-dc6u4kkipgvc73ailg90  state=error  20:55:18 → 20:55:19
sync exe-dc6u6ol6e07s73b1j950  state=error  20:58:10 → 20:58:11
recursos criados pelo Blueprint: consigport-central-mock-stg-ilad (web)
status do Blueprint após as falhas: paused
```

A única sync que aplicou de fato (2min31s) criou o mock — que não depende do
banco — e **não criou o banco nem a api**. Ou seja: com a produção no ar, o
`db-stg` free é recusado e a sync para com erro. `up` aborta em segundos depois
dessa correção (antes esperava 10 minutos pelo banco que nunca viria).

**Decisão do responsável (01/12/2026): rota 2 — Postgres externo no Supabase.**
O projeto de staging (`consigport-stg`, região `sa-east-1`, plano free) foi
criado e a seção `databases:` saiu do `render.staging.yaml`. O ciclo completo
fica assim:

1. O responsável (ou o agente, com o token de gestão do Supabase CLI —
   `~/.supabase/access-token`, nunca pelo chat) cria o projeto Supabase e
   escreve três linhas em `~/.consigport-staging-supabase.env` (modo 600):

   ```text
   DATABASE_URL=jdbc:postgresql://db.<ref>.supabase.co:5432/postgres
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=<senha do projeto>
   ```

   Credenciais **nunca** no repo, no blueprint ou no chat — só nesse arquivo
   da máquina.
2. `scripts/render-staging-up.sh` cria `api-stg` + `mock-stg`, **injeta as três
   envs via `PUT /services/<id>/env-vars` da API do Render** (lendo o arquivo;
   uma env-var nova redeploya o serviço sozinho — o Flyway cria o schema no
   primeiro boot), regrava `CENTRAL_BASE_URL` com a URL real do mock, aprova a
   segunda sync e espera os dois `/actuator/health`.

O banco externo **não é destruído pelo `down`** (o script apaga só os dois
serviços Render): ao fim da homologação o responsável pausa o projeto Supabase
— ou o deleta — para não acumular uso do plano free dele. O Render só alcança
o Supabase pela internet pública: a conexão do Supabase exige SSL, que o driver
JDBC já usa por padrão (`jdbc:postgresql://...` sem `?ssl=true` — o Supabase
força SSL em todas as conexões).

### Preview da Vercel apontando para o api-stg

- `VITE_API_BASE_URL` existe no ambiente **Preview** do projeto `consigport`
  (criado em 30/11/2026; o valor aponta para a URL do api-stg do ciclo).
  Como a URL do api-stg pode mudar de sufixo a cada ciclo, o `up` imprime a URL
  real e o reajuste é:

  ```bash
  cd frontend
  vercel env rm VITE_API_BASE_URL --environment preview --yes   # remove o valor antigo
  printf '%s' "https://consigport-api-stg-ilad.onrender.com" | \
    vercel env add VITE_API_BASE_URL --environment preview --yes
  vercel redeploy consigport-8wnmdkn6f-marcelinosandronis-projects.vercel.app
  ```

  A variável é de **build** (o Vite a embute no bundle): sem o `redeploy`
  (ou um commit novo no branch) o preview continua com a URL antiga.
- **CORS:** `CORS_ALLOWED_ORIGINS` do api-stg lista o alias estável do preview
  (`https://consigport-git-staging-marcelinosandronis-projects.vercel.app`) —
  a lista é exata, sem padrões. Mudou o alias, edite `render.staging.yaml`,
  comite em `staging`, `plan` + `approve`.
- Os previews da Vercel ficam atrás da **proteção de deploy (SSO)**: só a conta
  do responsável abre o link — o suficiente para homologar.

### Cota e disciplina de uso

Staging e produção dividem as **750 h/workspace/mês** do plano free. O staging
**nasce e morre por comando**: depois de homologar, `down` — os wakes de 15 min
são por serviço, e dois serviços a mais sem uso viram horas queimadas.

### Evidência do ciclo real (30/11/2026)

```text
$ render blueprints validate ./render.staging.yaml
{ "plan": { "databases": ["consigport-db-stg"],
            "services": ["consigport-api-stg", "consigport-central-mock-stg"],
            "totalActions": 3 }, "valid": true }

$ scripts/render-staging-down.sh
==> deleting service srv-dc6tvglg1s2s739r49ig (mock)
    deleted
==> resources left in the workspace:
postgres consigport-db-2mdv available
service consigport-api-2mdv https://consigport-api-2mdv.onrender.com
service consigport-central-mock-2mdv https://consigport-central-mock-2mdv.onrender.com
```

Pendente por decisão do responsável: a vaga do Postgres free (as três opções
acima). Escolhida a opção 1 ou 2, um `up` completo sobe os três recursos e o
roteiro de validação do responsável roda contra o preview.

## Ambiente de desenvolvimento (develop) — CI local na VM EC2

- **`develop` é a linha de integração contínua.** Todo PR de `feat/*`,
  `fix/*`, `docs/*` e `chore/*` tem como destino obrigatório `develop` — nunca
  `main` (veja `docs/process/GITFLOW.md`, regra de ouro: feature → develop →
  staging → main).
- **O CI de develop roda localmente na VM EC2:** build das imagens Docker do
  backend e do mock (`central-convenios-mock-api`), execução da suíte de testes e
  validação do blueprint de develop (`render blueprints validate ./render.staging.yaml`).
  O `render.yaml` de produção não é tocado por este CI.
- `render.staging.yaml` (variante develop) aponta para a branch `develop` e
  declara no Render os serviços `consigport-api-dev` e
  `consigport-central-mock-dev` mais o banco `consigport-db-dev`, com CORS
  liberado para `https://consigport-dev.vercel.app` (preview do Vercel do
  branch develop) e `http://localhost:5173` (desenvolvimento local).

## Promoção para produção (main) — somente após aprovação

- `main` recebe código **apenas vindo de `staging`** (merge de release
  aprovado). Push direto é proibido e não se abre PR de feature para `main`.
- O caminho de promoção é `develop → staging → main`: depois de integrado e
  validado em develop, o release vai para `staging` (homologação da stack
  completa no Render, recursos `-stg`) e, somente após aprovação explícita do
  responsável, é mergado em `main`, o que dispara o deploy de produção.
- **Infra no Render não se aplica sozinha:** ambos os blueprints
  (`render.yaml` e `render.staging.yaml`) rodam com `--auto-sync=false`.
  Qualquer mudança de infraestrutura requer `render ea blueprints plan <id>`
  → `render ea blueprints approve <id>` (aprovação explícita). Um push em
  `main` reconstrói as imagens dos serviços quando o código muda, sem alterar
  a infraestrutura.