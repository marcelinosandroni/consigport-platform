# Roteiro de Demo — 5 Minutos

> O caminho mais curto do código até a tela: consentimento, agenda, portabilidade,
> acompanhamento e trilha de auditoria. Cinco minutos, um beneficiário, uma
> operação.
>
> Referências: [`../quality/GATES.md`](../quality/GATES.md) (o que garante que a
> demo funciona), [`../../README.md`](../../README.md) (como subir a stack) e
> [ADR-0003](../../docs/adr/0003-assincronismo-polling-e-trilha-imutavel.md)
> (o porquê do `202` e do polling).

---

## 0. Antes de abrir o navegador (2 min)

```bash
# Sobe a stack inteira: PostgreSQL, mock da Central, backend e frontend
docker compose up -d --build --wait --wait-timeout 300

# Os quatro precisam estar healthy
docker compose ps
```

```text
NAME                              STATUS
consigport-postgres               healthy
consigport-central-convenios-mock-api healthy
consigport-backend                healthy
consigport-frontend               healthy
```

Abra `http://localhost:5173`. A home é o ponto de partida:

```text
Plataforma de portabilidade
Portabilidade de convênios sem fricção
[ Nova portabilidade ]  [ Ver auditoria ]
```

> **Atalho:** o idioma vive num cookie (`consigport-locale`). O seletor no
> canto superior alterna entre **Português (Brasil)**, **English** e **Español** —
> a troca é na hora, sem recarregar a página.

---

## 1. Consentimento — 0:30

Clique em **Nova portabilidade** (ou vá direto em `/autorizacao`).

A tela **Autorizar o convênio** pede dois campos:

| Campo | Valor | O que é |
|---|---|---|
| Beneficiário | `BEN-001` | o beneficiário na Central |
| Convênio | `AGR-001` | o convênio de desconto |

Clique em **Autorizar**.

```text
Convênio autorizado.
```

E a tela muda sozinha para a agenda de `BEN-001`. Sem perguntar nada.

> **O que está acontecendo:** o backend grava o opt-in, avisa a Central
> (assinado em HMAC-SHA256) e devolve `201 Created`. Se o mesmo beneficiário for
> autorizado de novo, a resposta é `200 OK` com a mensagem **“O consentimento já
> estava registrado.”** — o opt-in é idempotente por beneficiário e convênio.

---

## 2. Agenda — 1:15

A tela **Agenda de descontos** lista as parcelas elegíveis de `BEN-001`:

| Seleção | Parcela | Convênio | Valor | Desconto | Situação |
|---|---|---|---:|---|---|
| ☐ | `PAR-001` | AGR-001 | R$ 450,00 | 05/12/2026 | Elegível |
| ☐ | `PAR-002` | AGR-001 | R$ 300,00 | 05/01/2027 | Elegível |
| ☐ | `PAR-003` | AGR-002 | R$ 1.200,00 | 05/02/2027 | Elegível |

Marque **PAR-001** (e **PAR-002**, se quiser mostrar o total de duas parcelas).
O **Resumo da seleção** mostra o total; clique em **Continuar para a portabilidade**.

> **O que está acontecendo:** a agenda vem da Central, filtrada pelas parcelas
> `OPEN`. O `beneficiaryId` viaja na URL — a tela é endereçável
> (`/agenda?beneficiaryId=BEN-001`), e o consentimento é o que autoriza a
> consulta: sem ele, a API devolve `403 AUTHORIZATION_REQUIRED` e a tela oferece
> o atalho **Autorizar convênio**.

---

## 3. Solicitação — 2:00

A tela **Solicitar portabilidade** mostra as parcelas selecionadas e pede a
conta de recebimento:

| Campo | Valor |
|---|---|
| Banco | `001` |
| Agência | `1234` |
| Conta | `56789-0` |
| Credor | `ConsigPort` |

Clique em **Enviar operação**.

```text
Operação criada
Protocolo: PRT-20261129-0001
Total: R$ 450,00
[ Acompanhar operação ]
```

> **O que está acontecendo:** a operação nasce `CREATED`, a Central responde
> `202 Accepted` com o protocolo, e a resposta da API é `202` — o frontend não
> espera a confirmação para mostrar o resultado. A chave `Idempotency-Key` é
> gerada no navegador (UUID) e viaja no cabeçalho: apertar **Enviar operação**
> duas vezes com a mesma conta **não** cria duas operações.

---

## 4. Acompanhamento — 2:45

Clique em **Acompanhar operação**.

```text
Status da operação
[ Em andamento ]  PRT-20261129-0001
Total: R$ 450,00   Parcelas: 1 parcela   Credor: ConsigPort
Consultando a Central…
```

A tela consulta a API a cada 2 segundos. Em alguns segundos:

```text
[ Concluída ]  PRT-20261129-0001
Operação encerrada.
```

> **O que está acontecendo:** o backend segue a operação por polling, honrando
> o `Retry-After: 2` da Central. Cada transição vira um evento na trilha
> imutável. A confirmação muda a **conta de recebimento** da operação — é a
> portabilidade acontecendo.

---

## 5. Trilha de auditoria — 3:45

Clique em **Ver a trilha de auditoria**.

```text
Trilha de eventos
Operação criada          29/11/2026 00:12:03
Operação enviada         29/11/2026 00:12:03
Tentativa de consulta    29/11/2026 00:12:05
Operação confirmada      29/11/2026 00:12:07
Conta atualizada         29/11/2026 00:12:07
Operação concluída       29/11/2026 00:12:07
```

Cada item abre a **Resposta da Central** — o payload bruto, sem tradução.

> **O que está acontecendo:** a tabela `operation_events` tem um trigger de
> banco que bloqueia `UPDATE` e `DELETE`. A trilha não é um log que alguém pode
> reescrever; é uma restrição do PostgreSQL.

---

## 6. O caminho da rejeição — 4:30 (opcional)

O caminho feliz esconde uma parte importante do domínio: a Central também
recusa. Volte para `/autorizacao` e autorize **`BEN-REJ`** com o convênio
**`AGR-003`**, selecione a parcela `PAR-101` e envie a operação.

```text
[ Rejeitada ]  PRT-20261129-0002
Motivo da rejeição: MARGIN_INSUFFICIENT
```

O motivo é traduzido pela camada anticorrupção: a Central diz
`MARGEM_CONSIGNADA_INSUFICIENTE`, o domínio diz `MARGIN_INSUFFICIENT`.

> **Outro cenário pronto:** `BEN-MARGIN` com `AGR-004` traz a parcela `PAR-301`
> de R$ 6.000,00 — acima do limite de R$ 5.000,00 da Central simulada, e
> rejeitada pela mesma regra.

---

## 7. Fechamento — 5:00

Para encerrar:

```bash
docker compose down -v     # derruba a stack e apaga o volume local
```

---

## Roteiro em uma tela

| Tempo | Tela | Ação | O que aparece |
|---|---|---|---|
| 0:00 | `/` | — | “Portabilidade de convênios sem fricção” |
| 0:30 | `/autorizacao` | `BEN-001` + `AGR-001` → **Autorizar** | “Convênio autorizado.” → agenda |
| 1:15 | `/agenda?beneficiaryId=BEN-001` | marcar `PAR-001` → **Continuar para a portabilidade** | R$ 450,00 selecionado |
| 2:00 | `/portabilidade?…&installments=PAR-001` | `001` / `1234` / `56789-0` → **Enviar operação** | “Operação criada” + `PRT-…` |
| 2:45 | `/operacoes?operationId=…` | — | “Em andamento” → “Concluída” |
| 3:45 | `/auditoria?operationId=…` | — | seis eventos, com a resposta da Central |
| 4:30 | `/autorizacao` | `BEN-REJ` + `AGR-003` → `PAR-101` | “Rejeitada” + `MARGIN_INSUFFICIENT` |

## Homologação no staging (o mesmo roteiro, na nuvem)

> O staging é o roteiro acima rodando contra a stack de homologação na nuvem
> (Render + preview da Vercel), criada e destruída por comando — ver
> [`../process/DEPLOY.md`](../process/DEPLOY.md) § "Staging de homologação"
> para subir (`scripts/render-staging-up.sh`) e derrubar
> (`scripts/render-staging-down.sh`).

### Ordem da validação

| # | O que testar | Onde | O que constitui aprovação |
|---|---|---|---|
| 1 | Os três recursos existindo | saída do `up` + `render services -o json` | `api-stg`, `mock-stg` e `db-stg` criados, banco `available` |
| 2 | Saúde dos serviços | `curl <api-stg>/actuator/health` e o mesmo no mock | `{"status":"UP"}` nos dois |
| 3 | O preview abre | `https://consigport-git-staging-marcelinosandronis-projects.vercel.app` (SSO: entra com a conta do responsável) | a home carrega em pt-BR |
| 4 | O front fala com o api-stg | a home mostra os dados do backend (não o estado "sem backend") | `VITE_API_BASE_URL` do Preview aponta para o api-stg do ciclo |
| 5 | O caminho feliz | seções 1–5 acima, no preview | `PRT-…` criado, `Concluída`, trilha completa — a Central mock respondeu pela URL pública (o HMAC fez o acordo) |
| 6 | O caminho da rejeição | seção 6 (`BEN-REJ` + `AGR-003`) | `Rejeitada` + `MARGIN_INSUFFICIENT` |
| 7 | Os três idiomas | seletor de idioma | as telas trocam sem recarregar |
| 8 | Destruição | `scripts/render-staging-down.sh` | o workspace volta a ter só os 3 recursos de produção |

### O que constitui a aprovação da homologação

- Itens 1–8 verdes, com o **print do preview** no item 5 (protocolo + trilha)
  e a saída do `down` no item 8.
- Qualquer divergência abre evidência antes de virar tarefa: URL, protocolo e
  o corpo da resposta da Central (a trilha guarda o payload bruto).
- Aprovado: `scripts/render-staging-down.sh` **imediatamente** — o staging
  divide a cota free de 750 h/mês com a produção.

## O que a demo prova

- **O consentimento vem primeiro.** A agenda de um beneficiário sem opt-in é
  `403`, e a tela oferece o caminho para autorizar.
- **A operação é assíncrona de verdade.** O `202` volta antes da confirmação; o
  polling acompanha e a tela muda sozinha.
- **A idempotência é do servidor.** A chave `Idempotency-Key` vai no cabeçalho e
  o banco tem a constraint única — o duplo clique não vira operação duplicada.
- **A trilha é imutável.** Os eventos estão lá, na ordem, com o payload bruto da
  Central, e o banco recusa a tentativa de reescrever qualquer um deles.
- **A Central é externa.** O vocabulário dela (português, `MARGEM_CONSIGNADA_
  INSUFICIENTE`) não entra no domínio: a camada anticorrupção traduz.
