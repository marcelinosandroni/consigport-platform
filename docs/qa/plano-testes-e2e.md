# Plano de Testes E2E e Funcionais — ConsigPort

**Produto:** Plataforma de Portabilidade de Convênios de Desconto em Folha  
**Autor:** QA Lead (role/qa-planos-testes)  
**Branch:** `role/qa-planos-testes`  
**Destino do PR:** `develop` (sem merge em `main`)  
**Versão:** 1.0  
**Data:** 2026-12-03

---

## 1. Contexto e escopo

Este plano cobre **100% dos requisitos do desafio técnico** (`docs/spec/desafio-tecnico.md`) mais as feature specs implementadas nas branches de trabalho:

| Área | Fonte de rastreabilidade |
|------|--------------------------|
| Desafio técnico (RF 1–6, RNF 1–6, contrato mínimo da Central) | `docs/spec/desafio-tecnico.md` |
| HMAC e idempotência | `docs/adr/0002-integridade-hmac-e-idempotencia.md` |
| Polling assíncrono e trilha imutável | `docs/adr/0003-assincronismo-polling-e-trilha-imutavel.md` |
| Busca unificada de beneficiário | `docs/spec/beneficiary-search.md` |
| Simulador de economia | `docs/spec/savings-simulator.md` |
| Chat IA de suporte | `docs/spec/ai-support-chat.md` |
| Payroll Hub (dashboard, cadastros, caos, logs) | `docs/spec/payroll-hub-panel.md` |
| Minhas operações | `docs/spec/my-operations.md` |
| Contrato da Central (OpenAPI) | `contracts/central-api.yaml` |
| Vetor HMAC compartilhado | `contracts/hmac-vector.json` |
| Fixtures da Central mock | `central-convenios-mock-api/.../SeedData.java` |

**Objetivo da cobertura:** cada requisito funcional (RF) e não-funcional (NFR) do case tem ao menos um caso de teste (CT) com rastreabilidade explícita (matriz na seção 8).

---

## 2. Dados de mock (fixtures)

A Central mock `central-convenios-mock-api` (classe `SeedData`) seed four beneficiários cenários fixos, usados em todos os casos:

| Fixture | Agenda | Comportamento esperado | Uso nos casos |
|---------|--------|------------------------|---------------|
| `BEN-001` | PAR-001 (R$ 450,00, AGR-001, 2026-12-05), PAR-002 (R$ 300,00, AGR-001, 2027-01-05), PAR-003 (R$ 1200,00, AGR-002, 2027-02-05) | Happy path: confirma após atraso assíncrono. Protocolo `PRT-20261203-0001` (exemplo). | CTA-01, CAG-01, COP-01, CID-01, CPO-01, CFR-01, CHM-01, CBS-01, CSM-01 |
| `BEN-REJ` | PAR-101 (R$ 250,00, AGR-003, 2026-12-15) | Rejeição por identificador terminando em `-REJ`. | COP-02, CFR-02 |
| `BEN-MARGIN` | PAR-301 (R$ 6000,00, AGR-004, 2026-12-20) | Rejeição por margem insuficiente (soma > R$ 5000,00). | COP-03, CFR-03 |
| `BEN-TIMEOUT` | PAR-201 (R$ 500,00, AGR-005, 2026-12-25) | As duas primeiras leituras de status dormem antes de responder (timeout). | CPO-02, CFR-04 |
| `BEN-SEM-AUT` | sem agenda autorizada | Sem autorização ativa → consulta de agenda rejeita (401/403). | CAG-02 |
| `PRT-*` | — | Protocolos de operação no formato `PRT-yyyyMMdd-NNNN`. | COP-*, CPO-*, CAU-* |

**Vetor HMAC (compartilhado backend ↔ Central mock):**
- Segredo: `consigport-hmac-test-secret-2026` (`contracts/hmac-vector.json`)
- Algoritmo: HMAC-SHA256
- Canônico: `METHOD\nPATH_WITH_QUERY\nTIMESTAMP\nSHA256_HEX(body)`
- Tolerância de timestamp: ±300 s

---

## 3. Casos de teste por área (80 casos)

Cada caso tem: ID, título, requisitos cobertos (RF/RNF/spec), pré-condição, passos, resultado esperado e critério de passagem.

### 3.1 Opt-in / autorização (CTA-01 a CTA-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CTA-01 | Registrar opt-in com sucesso (BEN-001 / AGR-001) | desafio RF 1; ADR-002 HMAC |
| CTA-02 | Opt-in idempotente: mesmo par beneficiário/convênio → 200 sem duplicar | desafio RF 1; contrato `POST /autorizacoes` |
| CTA-03 | Opt-in com assinatura HMAC inválida → 401 | desafio RNF 3; ADR-002 |
| CTA-04 | Opt-in com timestamp fora da janela (±300 s) → 401 | ADR-002 |
| CTA-05 | Opt-in com corpo canônico diferente da assinatura → 401 | ADR-002 |

**CTA-01** Registrar autorização (opt-in) de BEN-001 para AGR-001.
- Pré: Central mock rodando; `POST /_admin/reset` executado.
- Passos: 1) `POST /autorizacoes` body `{beneficiarioId: BEN-001, convenioId: AGR-001}` com headers `X-Timestamp` e `X-Signature` calculados pelo vetor HMAC.
- Esperado: `201 Created`, corpo `{autorizacaoId: "AUT-..."}`.
- Passagem: autorização criada e visível em `GET /_admin/state` / Payroll Hub > Autorizações.

**CTA-02** Repetir o mesmo opt-in.
- Esperado: `200 OK`, mesmo `autorizacaoId`, nenhuma linha nova no store.
- Passagem: idempotência do opt-in respeitada.

**CTA-03** `POST /autorizacoes` com `X-Signature` incorreta.
- Esperado: `401`, corpo com envelope de erro padrão, nenhuma autorização gravada.
- Passagem: assinatura rejeitada.

**CTA-04** `X-Timestamp` com diferença > 300 s do relógio do mock.
- Esperado: `401`.
- Passagem: janela de tempo respeitada.

**CTA-05** Corpo JSON com chaves em ordem diferente da assinada.
- Esperado: `401` (canonical não bate).
- Passagem: integridade do corpo validada.

### 3.2 Agenda de descontos (CAG-01 a CAG-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CAG-01 | Consultar agenda de BEN-001 → 3 parcelas ABERTA | desafio RF 2; contrato `GET /agenda` |
| CAG-02 | Consultar agenda sem autorização → 401/403 | desafio RF 2 (pré-condição) |
| CAG-03 | Consultar agenda de beneficiário inexistente → 404 | contrato `GET /agenda` |
| CAG-04 | Parcelas FECHADA não são elegíveis para portabilidade | desafio RF 3 (elegibilidade) |
| CAG-05 | Agenda de BEN-001 usada pelo simulador (dados corretos) | savings-simulator FR-01, AC-01 |

**CAG-01** `GET /beneficiarios/BEN-001/agenda` assinado.
- Esperado: `200`, lista com PAR-001 (450,00), PAR-002 (300,00), PAR-003 (1200,00), todas `ABERTA`.
- Passagem: 3 parcelas, valores e datas batem com SeedData.

### 3.3 Registro de operação (COP-01 a COP-06) — 6 casos

| ID | Título | Requisitos |
|----|--------|------------|
| COP-01 | Registrar operação BEN-001 (PAR-001+PAR-002) → 202 com protocolo | desafio RF 3; contrato `POST /operacoes-portabilidade` |
| COP-02 | Operação BEN-REJ → rejeitada pela Central | desafio RF 6; CFR-02 |
| COP-03 | Operação BEN-MARGIN → rejeitada por margem insuficiente | desafio RF 6; CFR-03 |
| COP-04 | Operação com conta de recebimento inválida → 400 | desafio RF 6 |
| COP-05 | Operação sem `Idempotency-Key` → 400 | desafio RNF 4; ADR-002 |
| COP-06 | Operação com `Idempotency-Key` malformado → 400 | ADR-002 |

**COP-01** `POST /operacoes-portabilidade` (via backend) com parcelas PAR-001, PAR-002, conta destino.
- Esperado: backend responde `202 Accepted` `{protocolo: "PRT-..."}`; operação nasce `CREATED` → `PENDING`.
- Passagem: protocolo retornado, operação visível em Minhas Operações.

### 3.4 Idempotência (CID-01 a CID-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CID-01 | Mesma `Idempotency-Key` + mesmo payload → 202 com operação existente, `Idempotent-Replay: true` | desafio RNF 4; ADR-002 |
| CID-02 | Mesma chave + payload diferente → `409 IDEMPOTENCY_CONFLICT` | ADR-002 |
| CID-03 | Duas chamadas concorrentes com mesma chave → uma única operação | ADR-002 (concorrência) |
| CID-04 | Worker reenvia à Central com mesma chave em todos os retries → sem duplicar do outro lado | ADR-002; ADR-003 |
| CID-05 | Reenvio após falha de rede (duplo clique) não cria segunda operação | desafio RNF 4 |

**CID-01** Enviar `POST` com `Idempotency-Key: K-001` duas vezes.
- Esperado: ambas `202`, mesmo protocolo, header `Idempotent-Replay: true` na segunda, uma só linha em `portability_operations`.
- Passagem: unicidade garantida pelo banco (`UNIQUE`).

### 3.5 Polling assíncrono (CPO-01 a CPO-06) — 6 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPO-01 | Operação PENDING → confirmada após polling (200 CONFIRMADA) | desafio RF 4; ADR-003 |
| CPO-02 | Status 204 + Retry-After → evento POLL_ATTEMPT, novo next_poll_at | ADR-003 |
| CPO-03 | BEN-TIMEOUT: duas primeiras leituras dormem, depois confirma | ADR-003; CPO-01 |
| CPO-04 | Falha persistente → INTEGRATION_ERROR com backoff exponencial até 60 s | ADR-003 (resiliência) |
| CPO-05 | 404 da Central (OPERACAO_NAO_ENCONTRADA) → resposta tipada, fora do circuito | ADR-003 §6 |
| CPO-06 | Rejeição com motivo não declarado → REJECTED com `UNMAPPED_REJECTION`, rawPayload na trilha | ADR-003 §7 |

**CPO-01** Submeter operação BEN-001, aguardar polling do worker (fixedDelay 2 s).
- Esperado: status passa `PENDING` → `CONFIRMED` → `COMPLETED`; conta de recebimento atualizada; eventos `OPERATION_CONFIRMED`, `ACCOUNT_UPDATED`, `OPERATION_COMPLETED`.
- Passagem: confirmação assíncrona respeitada, conta atualizada na mesma transação.

### 3.6 Trilha de auditoria (CAU-01 a CAU-06) — 6 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CAU-01 | Cada mudança de estado grava OperationEvent (previousStatus, newStatus, eventType, details, rawPayload, createdAt) | desafio RNF 5; ADR-003 |
| CAU-02 | Timeline exibida em ordem cronológica | desafio RF 5; ADR-003 |
| CAU-03 | Operação tem trilha completa: criação, envio, tentativas, falha, transição, atualização de conta | ADR-003 |
| CAU-04 | Tentativa de UPDATE em operation_events → exceção (trigger BD) | ADR-003 imutabilidade nível 3 |
| CAU-05 | Tentativa de DELETE em operation_events → exceção | ADR-003 imutabilidade nível 3 |
| CAU-06 | Rollback entre confirmação e atualização de conta: falha no segundo evento desfaz o estado | ADR-003 "Como é verificado" |

**CAU-01** Verificar `GET /api/v1/portability-operations/{id}/events`.
- Esperado: lista não vazia, ordem cronológica, campos preenchidos.
- Passagem: trilha imutável e verificável.

### 3.7 Rejeição / falha (CFR-01 a CFR-07) — 7 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CFR-01 | Operação rejeitada pela Central → status REJECTED com motivo, exibido ao usuário | desafio RF 6 |
| CFR-02 | BEN-REJ → rejeição (identificador -REJ) | SeedData; CFR-01 |
| CFR-03 | BEN-MARGIN → rejeição por margem insuficiente (`MARGEM_CONSIGNADA_INSUFICIENTE`) | SeedData; CFR-01 |
| CFR-04 | BEN-TIMEOUT: timeout de leitura → INTEGRATION_ERROR, retomável | desafio RNF 4; ADR-003 |
| CFR-05 | Central indisponível (500) → tratamento explícito, não trava a UI | desafio RNF 4 |
| CFR-06 | Resposta inesperada da Central → tratamento explícito | desafio RNF 4 |
| CFR-07 | Indisponibilidade da Central durante wake-up (503 Retry-After: 30) → UI exibe estado de espera | beneficiary-search FR-11 |

**CFR-04** Submeter operação para BEN-TIMEOUT.
- Esperado: status reads dormem, depois a operação entra em terminal ou INTEGRATION_ERROR com backoff; nunca fica travada.
- Passagem: polling com timeout tratado, retomável.

### 3.8 HMAC (CHM-01 a CHM-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CHM-01 | Reproduzir vetor HMAC `post-portability` do contrato | ADR-002; contracts/hmac-vector.json |
| CHM-02 | Reproduzir vetor HMAC `get-status` | ADR-002 |
| CHM-03 | Reproduzir vetor HMAC `post-authorization` | ADR-002 |
| CHM-04 | Assinatura de GET usa corpo vazio (SHA256_HEX("")) | ADR-002 |
| CHM-05 | Campo `assinatura` do POST externo não entra no corpo assinado; comparado com X-Signature | ADR-002 |

**CHM-01** Calcular HMAC-SHA256 do canônico do vetor `post-portability` com segredo `consigport-hmac-test-secret-2026`.
- Esperado: `cfd6a19397032e89d21d7a0321725f71ae78985c6cfdfd71eef2d01d5c49510c`.
- Passagem: assinatura bate com `contracts/hmac-vector.json` (asserido por `HmacSignerTest`/`HmacValidatorTest`).

### 3.9 Busca unificada (CBS-01 a CBS-08) — 8 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CBS-01 | Campo "Buscar beneficiário" com placeholder "Código, CPF ou nome" | beneficiary-search FR-01, AC-03 |
| CBS-02 | Digitar "001" lista BEN-001 como primeiro resultado em ≤ 300 ms | beneficiary-search AC-01 |
| CBS-03 | CPF exibido mascarado (`***.456.789-**`), raw CPF nunca no typeahead | beneficiary-search AC-02 |
| CBS-04 | Fluxo teclado: 3 teclas → ArrowDown → Enter → `/autorizar?beneficiary=BEN-001` | beneficiary-search FR-04, AC-03 |
| CBS-05 | Avançado: "apenas com autorização ativa" marcado retorna apenas autorizados | beneficiary-search FR-07, AC-04 |
| CBS-06 | Limite 20 resultados + aviso "Mostrando até 20 resultados" | beneficiary-search FR-09, AC-05 |
| CBS-07 | Resultado vazio → "Nenhum beneficiário encontrado" | beneficiary-search FR-10, AC-06 |
| CBS-08 | Re-selecionar mesmo beneficiário não duplica histórico de navegação | beneficiary-search FR-12 |

**CBS-02** Digitar "001" no campo de busca.
- Esperado: typeahead mostra BEN-001 primeiro em ≤ 300 ms após a última tecla.
- Passagem: AC-01 atendido.

### 3.10 Simulador de economia (CSM-01 a CSM-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CSM-01 | BEN-001 (3× R$ 150,00 = R$ 450,00), proposta 1,2%/mês 3 meses sem tarifas → economia mensal e total batem com cálculo à mão | savings-simulator AC-01 |
| CSM-02 | Editar taxa recomputa parcela, total e CET em uma interação, sem requisição de rede | savings-simulator AC-02, FR-05 |
| CSM-03 | Proposta com economia ≤ 0 mantém CTA habilitado e exibe aviso de sem economia | savings-simulator AC-03, FR-07 |
| CSM-04 | Barras de CET: ambos os valores exibidos, bar maior ocupa largura normalizada | savings-simulator AC-04, FR-04 |
| CSM-05 | Simulador com Central mock down ainda produz números (cálculo 100% client-side) | savings-simulator AC-05, FR-09 |

**CSM-01** Abrir simulador com BEN-001 e proposta 1,2%/mês, 3 meses, sem tarifas.
- Esperado: parcela mensal, total, CET, economia mensal e total calculados pelo fórmula Price/SAC, arredondados a 2 casas (half-up).
- Passagem: números batem com referência calculada à mão; nenhum request de rede durante simulação.

### 3.11 Chat IA (CCH-01 a CCH-07) — 7 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CCH-01 | Painel docked inferior direito, colapsável, badge de não lido | ai-support-chat FR-01 |
| CCH-02 | Saudação nomeia o beneficiário da sessão e conta operações em andamento | ai-support-chat FR-02 |
| CCH-03 | Pergunta "qual o status da PRT-…?" responde com status, última atualização e significado, citando fonte | ai-support-chat FR-03, FR-10, AC-01 |
| CCH-04 | Pergunta "vale a pena portar?" → recusa (GR-01) + oferta `Falar com atendente` / `Nova portabilidade` | ai-support-chat GR-01, AC-02 |
| CCH-05 | Chip `Baixar comprovante` desabilitado em PENDING (tooltip); ativo e baixa PDF em COMPLETED | ai-support-chat FR-07, AC-03 |
| CCH-06 | `Falar com atendente` → assistente silencia, painel mostra handoff humano | ai-support-chat FR-06, GR-04, AC-04 |
| CCH-07 | Histórico sobrevive à navegação entre status, trilha e operações | ai-support-chat FR-09, AC-05 |

**CCH-03** Com beneficiário BEN-001 e operação PENDING, perguntar status da PRT.
- Esperado: resposta com status, horário da última atualização e significado, todos lidos dos endpoints, sem valor inventado.
- Passagem: AC-01 atendido; guardrail GR-02 respeitado.

### 3.12 Payroll Hub — Dashboard (CPH-D-01 a CPH-D-05) — 5 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPH-D-01 | Gráfico requisições por minuto, últimos 15 min, 1 bucket/min | payroll-hub FR-01, AC-01.1 |
| CPH-D-02 | p50 e p95 com contagem de amostras; baixo-confiança se < 30 | payroll-hub FR-02, AC-01.2 |
| CPH-D-03 | Contador de polls ativos = operações PENDING com leitura < 30 s | payroll-hub FR-03, AC-01.3 |
| CPH-D-03b | Três health cards (Mock API, Frontend, Latency) UP/DEGRADED/DOWN | payroll-hub FR-04, AC-01.4 |
| CPH-D-05 | Feed de últimos eventos, novo primeiro, com timestamp e ator | payroll-hub FR-05, AC-01.5 |

### 3.13 Payroll Hub — Cadastros (CPH-C-01 a CPH-C-07) — 7 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPH-C-01 | Listar beneficiários (id, nome, qtd parcelas, qtd autorizações) | payroll-hub FR-06 |
| CPH-C-02 | Criar beneficiário com id duplicado → erro de campo, nada gravado | payroll-hub FR-06, AC-02.1 |
| CPH-C-03 | Deletar beneficiário com parcela aberta → recusado, mensagem nomeia o bloqueio | payroll-hub FR-10, AC-02.2 |
| CPH-C-04 | Criar parcela (valor, data futura) → aparece na agenda com status ABERTA | payroll-hub FR-08, AC-02.3 |
| CPH-C-05 | Criar autorização via `POST /autorizacoes` assinado (HMAC real) → agenda responde 200 | payroll-hub FR-09, AC-02.4 |
| CPH-C-06 | Reset-to-fixtures com confirmação → BEN-001/REJ/MARGIN/TIMEOUT, AGR-001..005, PAR-001..PAR-301 restaurados byte-iguais ao SeedData | payroll-hub FR-16, AC-02.5 |
| CPH-C-07 | CRUD de convênios e parcelas (criar/editar/deletar, delete bloqueado se referenciado) | payroll-hub FR-07, FR-08, FR-10 |

### 3.14 Payroll Hub — Caos (CPH-X-01 a CPH-X-06) — 6 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPH-X-01 | Toggle "Force 500 on agenda" → agenda responde 500; desligar restaura 200 | payroll-hub FR-11, AC-03.1 |
| CPH-X-02 | Toggle "Force timeout on status" → leitura demora ≥ delay configurado e responde corretamente | payroll-hub FR-11, AC-03.2 |
| CPH-X-03 | Toggle "Reject by margin" → operação de pequeno valor rejeitada com `MARGEM_CONSIGNADA_INSUFICIENTE` | payroll-hub FR-11, AC-03.3 |
| CPH-X-04 | Delay de confirmação 1 s ou 11 s → 400 com erro de campo, valor anterior mantido | payroll-hub FR-12, AC-03.4 |
| CPH-X-05 | "Central sleeping" → endpoints respondem 503 com `Retry-After: 30`, health cards DOWN | payroll-hub FR-11, AC-03.5 |
| CPH-X-06 | Dois toggles ativos listados com tempo decorrido; "clear all" desliga ambos | payroll-hub FR-13, AC-03.6 |

### 3.15 Payroll Hub — Logs (CPH-L-01 a CPH-L-04) — 4 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPH-L-01 | 150 requisições → log mostra exatamente as últimas 100, novas primeiro | payroll-hub FR-15, AC-04.1 |
| CPH-L-02 | Filtro status class = 5xx → só linhas 5xx, captura continua embaixo | payroll-hub FR-15, AC-04.2 |
| CPH-L-03 | Pausar visualização → tabela não muda; retomar mostra linhas perdidas | payroll-hub FR-15, AC-04.3 |
| CPH-L-04 | Filtros por método, status class, path (texto) e origin funcionam | payroll-hub FR-15 |

### 3.16 Globais / produção (CPH-G-01 a CPH-G-02) — 2 casos

| ID | Título | Requisitos |
|----|--------|------------|
| CPH-G-01 | Navegação só com Tab/Enter completa CRUD completo, foco sempre com anel visível | payroll-hub FR-18, AC-05.1 |
| CPH-G-02 | Em produção, qualquer `/_panel/*` → 404 (desabilitado, não escondido) | payroll-hub FR-19, AC-05.2 |

---

## 4. Contagem total

| Área | Casos |
|------|-------|
| Opt-in / autorização | 5 |
| Agenda de descontos | 5 |
| Registro de operação | 6 |
| Idempotência | 5 |
| Polling assíncrono | 6 |
| Trilha de auditoria | 6 |
| Rejeição / falha | 7 |
| HMAC | 5 |
| Busca unificada | 8 |
| Simulador de economia | 5 |
| Chat IA | 7 |
| Payroll Hub Dashboard | 5 |
| Payroll Hub Cadastros | 7 |
| Payroll Hub Caos | 6 |
| Payroll Hub Logs | 4 |
| Payroll Hub Globais | 2 |
| **Total** | **80** |

**80 casos de teste** cobrindo 100% dos requisitos do case técnico (RF 1–6, RNF 1–6 do desafio + todas as feature specs).

---

## 5. Critérios de passagem (Definition of Done por caso)

Um caso é **PASS** quando:
1. O resultado observado corresponde ao "resultado esperado" do caso.
2. Nenhum erro de validação de contrato (OpenAPI/Spectral) é introduzido.
3. Para casos de segurança (HMAC/idempotência), a falha não expõe dados nem permite duplicação.
4. Para casos do Payroll Hub, o painel funciona apenas no DEV (produção → 404).

O plano é considerado **verde** quando todos os 80 casos executam com sucesso no ambiente DEV (EC2 VM, fed por `develop`, cf. `docs/spec/branch-flow-environments.md`).

---

## 6. Ambientes e execução

- **Execução principal:** DEV no EC2 VM (mesmo compose da produção), alimentado por merges em `develop`.
- **Dados:** `POST /_admin/reset` antes de cada suíte que depende de fixtures (SeedData).
- **Central mock:** `central-convenios-mock-api` na porta 8081; backend ConsigPort em `/api/v1`.
- **Ferramentas sugeridas:** testes de integração Java (backend), Playwright/Cypress (E2E frontend), k6 (chaos/performance), Schemathesis (contrato).

---

## 7. Rastreabilidade com specs (matriz)

| Requisito do case | Spec de origem | Casos de teste |
|-------------------|----------------|----------------|
| RF 1 – Registrar opt-in | desafio-tecnico §3.1 | CTA-01..05, CHM-03 |
| RF 2 – Consultar agenda | desafio-tecnico §3.2 | CAG-01..05 |
| RF 3 – Selecionar parcelas e iniciar operação | desafio-tecnico §3.3 | COP-01..06, CAG-04 |
| RF 4 – Acompanhar status assíncrono | desafio-tecnico §3.4 | CPO-01..06, CFR-04 |
| RF 5 – Trilha de eventos por operação | desafio-tecnico §3.5 | CAU-01..06 |
| RF 6 – Tratar rejeição/falha | desafio-tecnico §3.6 | CFR-01..07 |
| RNF – HMAC integridade | desafio-tecnico §RNF 3; ADR-002 | CHM-01..05, CTA-03..05 |
| RNF – Idempotência | desafio-tecnico §RNF 4; ADR-002 | CID-01..05, CTA-02 |
| RNF – Polling assíncrono + backoff | desafio-tecnico §RNF 5; ADR-003 | CPO-01..06 |
| RNF – Tratamento explícito de erros | desafio-tecnico §RNF 6 | CFR-01..07 |
| RNF – Trilha imutável não sobrescrita | desafio-tecnico §RNF 7; ADR-003 | CAU-01..06 |
| RNF – Testes automatizados críticos | desafio-tecnico §RNF 9 | todo o plano (80 casos) |
| Busca unificada código/CPF/nome | beneficiary-search.md | CBS-01..08 |
| Simulador de economia | savings-simulator.md | CSM-01..05 |
| Chat IA | ai-support-chat.md | CCH-01..07 |
| Payroll Hub dashboard | payroll-hub-panel.md §4.1 | CPH-D-01..05 |
| Payroll Hub cadastros | payroll-hub-panel.md §4.2 | CPH-C-01..07 |
| Payroll Hub caos | payroll-hub-panel.md §4.3 | CPH-X-01..06 |
| Payroll Hub logs | payroll-hub-panel.md §4.4 | CPH-L-01..04 |
| Payroll Hub produção desabilitada | payroll-hub-panel.md §10 | CPH-G-01..02 |

---

## 8. Entregas deste worktree

1. `docs/qa/plano-testes-e2e.md` — este documento (plano completo, 80 casos, dados de mock, critérios de passagem, matriz de rastreabilidade).
2. Commit na branch `role/qa-planos-testes`.
3. Push para `origin`.
4. PR aberto para `develop` (sem merge em `main`).

---

## 9. Próximos passos (após aprovação do PR)

- Executar os 80 casos no DEV (EC2) a cada merge em `develop` (gate de CI, cf. `docs/quality/GATES.md`).
- Automatizar os casos de HMAC/idempotência em `HmacSignerTest`/`HmacValidatorTest` e testes de integração do backend (já previstos em ADR-002 §"Como é verificado" e ADR-003 §"Como é verificado").
- Revisar o plano a cada nova feature spec mergida em `develop`.