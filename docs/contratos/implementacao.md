# Contrato de Implementação — ConsigPort

> **Produto:** ConsigPort (plataforma de portabilidade de convênios de desconto em folha)
> **Autor:** PO ConsigPort · **Data:** 2026-12-03 · **Versão:** 1.0
> **Branch de origem:** `role/po-refinamento` (worktree `/home/ec2-user/consigport-worktrees/role-po`)
> **Destino do PR:** `develop` (sem merge em `main`)
>
> Este documento consolida, para cada uma das 8 specs SDD já em `develop`, o contrato de
> implementação: histórias de usuário, critérios de aceitação, fluxo de dados e regras de negócio.
> As specs refinadas vivem em `docs/spec/*`; este documento é a matriz única feature → aceitação
> e o contrato detalhado por feature.

---

## 1. Contexto, escopo e convenções

### 1.1 Escopo
As 8 specs refinadas (todas já existentes em `docs/spec/` na branch `develop`):

| # | Feature | Spec |
|---|---|---|
| 1 | Beneficiary Search | `docs/spec/beneficiary-search.md` |
| 2 | My Operations (Minhas operações) | `docs/spec/my-operations.md` |
| 3 | AI Support Chat | `docs/spec/ai-support-chat.md` |
| 4 | Savings Simulator | `docs/spec/savings-simulator.md` |
| 5 | Payroll Hub Panel | `docs/spec/payroll-hub-panel.md` |
| 6 | Naming and Domains | `docs/spec/naming-domains.md` |
| 7 | Branch Flow and Environments | `docs/spec/branch-flow-environments.md` |
| 8 | Desafio Técnico (rastreabilidade) | `docs/spec/desafio-tecnico.md` |

`desafio-tecnico.md` recebeu apenas um adendo de rastreabilidade; seu texto original permanece inalterado.

### 1.2 Convenções de ID
- Histórias: `US-<feature>-NN` (ex: `US-BS-01`). Formato: "Como <papel>, quero <ação> para <valor>".
- Critérios de aceitação: `AC-<feature>-NN`, forma Given/When/Then. Os ACs originais das specs foram mantidos e renomeados com este prefixo para rastreabilidade na matriz (§2).
- Regras de negócio: `BR-<feature>-NN`, imperativas e verificáveis.
- Guardrails do chat: `GR-01` a `GR-06` (mantidos da spec).
- Linguagem: UI em pt-BR; identificadores de código e rotas em inglês (regra do repo).

### 1.3 Como usar este documento
A implementação de cada feature deve cobrir **todos** os AC listados para ela. Uma história é considerada completa quando seus ACs passam nos testes de aceitação (e2e quando houver UI) e as regras de negócio vinculadas estão implementadas.

---

## 2. Matriz Feature → Aceitação

| Feature | Spec | Histórias de usuário | Critérios de aceitação | Regras de negócio | Fluxo de dados |
|---|---|---|---|---|---|
| Beneficiary Search | `docs/spec/beneficiary-search.md` | US-BS-01 … US-BS-04 | AC-BS-01 … AC-BS-07 | BR-BS-01 … BR-BS-07 | §3.1.3 |
| My Operations | `docs/spec/my-operations.md` | US-MO-01 … US-MO-03 | AC-MO-01 … AC-MO-07 | BR-MO-01 … BR-MO-06 | §3.2.3 |
| AI Support Chat | `docs/spec/ai-support-chat.md` | US-CH-01 … US-CH-03 | AC-CH-01 … AC-CH-05 | BR-CH-01 … BR-CH-06 (GR-01 … GR-06) | §3.3.3 |
| Savings Simulator | `docs/spec/savings-simulator.md` | US-SS-01 … US-SS-03 | AC-SS-01 … AC-SS-05 | BR-SS-01 … BR-SS-07 | §3.4.3 |
| Payroll Hub Panel | `docs/spec/payroll-hub-panel.md` | US-PH-01 … US-PH-04 | AC-PH-01.1 … AC-PH-05.2 | BR-PH-01 … BR-PH-07 | §3.5.3 |
| Naming and Domains | `docs/spec/naming-domains.md` | — | AC-ND-01 … AC-ND-04 | BR-ND-01 … BR-ND-04 | §3.6.3 |
| Branch Flow and Environments | `docs/spec/branch-flow-environments.md` | — | AC-BF-01 … AC-BF-07 | BR-BF-01 … BR-BF-05 | §3.7.3 |
| Desafio Técnico | `docs/spec/desafio-tecnico.md` | — | RF1 … RF6 + NFRs (adendo) | — | §3.8 |

Legenda: "—" = não se aplica (specs de nomeação/domínio e branch flow definem regras e aceitação, não histórias de usuário de tela).

---

## 3. Contratos por feature

### 3.1 Beneficiary Search (`docs/spec/beneficiary-search.md`)

#### 3.1.1 Histórias de usuário

- **US-BS-01** — Como operador, quero digitar código, CPF ou nome no campo "Buscar beneficiário" e ver sugestões atualizadas à medida que digito, para encontrar o beneficiário rapidamente sem usar o mouse.
- **US-BS-02** — Como operador, quero percorrer a lista de sugestões com as setas do teclado e confirmar com Enter, para operar o balcão 100% pelo teclado.
- **US-BS-03** — Como operador, quero abrir a "Pesquisa avançada", preencher código/CPF/nome e marcar "apenas com autorização ativa", para localizar beneficiários habilitados para portabilidade.
- **US-BS-04** — Como operador, quero que ao selecionar um beneficiário a sessão lembre dele nas telas seguintes (agenda, status, minhas operações), para não ter que buscá-lo novamente.

#### 3.1.2 Critérios de aceitação

- **AC-BS-01** — Dado o fixture `BEN-001` no Central mock, quando o operador digita `"001"` no campo de busca, então `BEN-001` aparece como primeiro resultado em ≤ 300 ms após a última tecla.
- **AC-BS-02** — Quando um resultado é exibido no typeahead, então o CPF aparece mascarado (ex: `***.456.789-**`) e o CPF bruto nunca está presente no typeahead nem na URL.
- **AC-BS-03** — Dado o campo de busca preenchido, quando o operador navega com `ArrowDown` e confirma com `Enter` sem usar o mouse, então a aplicação navega para `/autorizar?beneficiary=BEN-001`.
- **AC-BS-04** — Dado "Pesquisa avançada" com `"apenas com autorização ativa"` marcado, quando a pesquisa é submetida, então retornam apenas beneficiários com autorização ativa; desmarcado, retornam todos que correspondem.
- **AC-BS-05** — Quando a consulta retorna 20 itens, então a lista é limitada a 20 e o aviso "Mostrando até 20 resultados — refine a busca" é exibido.
- **AC-BS-06** — Dado um beneficiário selecionado na busca, quando o operador navega para as telas de agenda e status, então o beneficiário da sessão é mantido (contexto de sessão preservado).
- **AC-BS-07** — Quando o operador re-seleciona o mesmo beneficiário já na sessão, então a seleção reusa o valor da sessão e não duplica entrada no histórico de navegação além de uma.

#### 3.1.3 Fluxo de dados

```text
Landing (CTA "Encontrar beneficiário")
  → input "Buscar beneficiário"
       └─ (debounce 300 ms, ≥ 2 caracteres) ─→ GET /api/v1/beneficiaries?query=...&size=20
       ← Page<BeneficiarySummary> (máx. 20; CPF mascarado; campos: beneficiaryId, name, cpfMasked, agreementId, activeAuthorization, openInstallments)
  → typeahead (nome + código + CPF mascarado + convênio)
       └─ ArrowDown/ArrowUp/Enter/Esc/Tab ─ navegação por teclado, foco nunca preso
       └─ Enter na linha ─→ salva beneficiário na sessão ─→ navega /autorizar?beneficiary=<code>
  └─ "Pesquisa avançada" (modal: code, cpf, name, activeAuthorizationOnly)
       → GET /api/v1/beneficiaries?code=&cpf=&name=&activeAuthorizationOnly=
       └─ mesma lista de resultados
Erros de rede/500 → estado padrão com retry; 502/503 durante wake-up → "plataforma despertando" (não é falha nomeada)
```

#### 3.1.4 Regras de negócio

- **BR-BS-01** — Debounce de 300 ms após a última tecla; consultas com menos de 2 caracteres não disparam requisição.
- **BR-BS-02** — Máximo de 20 resultados por consulta; aviso de limite exibido quando a página está cheia.
- **BR-BS-03** — CPF exibido apenas mascarado; CPF bruto nunca no typeahead nem na URL.
- **BR-BS-04** — Seleção define o beneficiário da sessão e navega para `/autorizar?beneficiary=<code>`; persiste nas telas seguintes.
- **BR-BS-05** — Re-seleção do mesmo beneficiário é idempotente (reusa o valor da sessão; no máximo uma entrada de histórico).
- **BR-BS-06** — 502/503 durante wake-up da plataforma são tratados como "plataforma despertando" (estado padrão), não como falha nomeada; retry disponível.
- **BR-BS-07** — `query`/`name` = prefix/contains; `code` e `cpf` = match exato no backend.

#### 3.1.5 Dependências e Definition of Done
- Depende de: `SDD/APP.md` §7 (login fora de escopo); sessão IA d002c60 (beneficiário como contexto de sessão por query params).
- DoD: AC-BS-01 a AC-BS-07 verificadas; input com label/placeholder pt-BR; máscara de CPF; navegação por teclado sem ciclo de foco; sessão sobrevivendo à navegação search → agenda → status; nenhum dado sensível (CPF bruto, tokens) exposto no frontend.

---

### 3.2 My Operations (Minhas operações) (`docs/spec/my-operations.md`)

#### 3.2.1 Histórias de usuário

- **US-MO-01** — Como operador, quero listar as operações do beneficiário da sessão com protocolo, parcelas, total, status e data de atualização, para acompanhar o histórico do beneficiário em um só painel.
- **US-MO-02** — Como operador, quero filtrar por status e período e buscar por prefixo de protocolo (`PRT-…`), para localizar rapidamente uma operação específica sem recarregar a tela.
- **US-MO-03** — Como operador, quero abrir a trilha de eventos de uma operação e baixar o comprovante em PDF quando ela estiver concluída, para evidenciar o andamento e entregá-lo ao beneficiário.

#### 3.2.2 Critérios de aceitação

- **AC-MO-01** — Com o beneficiário semeado (`BEN-001`) e uma operação, a linha exibe protocolo `PRT-yyyyMMdd-NNNN`, 3 parcelas, o total em BRL e o badge de status.
- **AC-MO-02** — O filtro `Rejeitadas` exibe apenas operações com status `REJECTED`; o motivo da rejeição aparece no hover/título.
- **AC-MO-03** — Digitar um prefixo de protocolo reduz a lista às linhas correspondentes sem nova requisição quando o conjunto carregado já é suficiente.
- **AC-MO-04** — `Ver trilha` leva à trilha de eventos da operação exata (`GET /api/v1/portability-operations/{id}/events`).
- **AC-MO-05** — `Baixar comprovante` em operação `COMPLETED` baixa um PDF cujo cabeçalho repete protocolo, beneficiário e total.
- **AC-MO-06** — Combinação de filtros que exclui tudo renderiza o estado vazio com CTA "Buscar outro beneficiário".
- **AC-MO-07** — Sem beneficiário da sessão, a tela exibe o prompt "Selecione um beneficiário para ver as operações" e nunca uma lista vazia enganosa.

#### 3.2.3 Fluxo de dados

```text
Beneficiário da sessão (beneficiary-search)
  → GET /api/v1/portability-operations?beneficiaryId=<id>&status=&page=&size=
  ← lista de operações (protocolo, beneficiário, parcelas, total, status, updatedAt)
  → filtros (status, período) + busca por protocolo (prefix, client-side)  [espelhado na query string da URL]
  → linha: "Ver trilha" ────────→ GET /api/v1/portability-operations/{id}/events ───→ tela de trilha de eventos
  → linha: "Baixar comprovante" ─→ GET /api/v1/portability-operations/{id}
                                   └─→ GET /api/v1/beneficiaries/{id}/agenda (snapshot de parcelas)
                                   └─→ PDF composto client-side (cabeçalho: protocolo, beneficiário, total)
Refresh no foco da tela; polling opcional de 30 s, nunca mais rápido que o polling da tela de status.
```

#### 3.2.4 Regras de negócio

- **BR-MO-01** — Sem beneficiário da sessão: prompt de seleção, nunca lista vazia enganosa.
- **BR-MO-02** — Filtros de status/período e busca por protocolo espelhados na query string da URL (tela compartilhável, sobrevive a recarga).
- **BR-MO-03** — Busca por protocolo é prefix-match sobre a lista já carregada; sem nova requisição enquanto o conjunto carregado bastar.
- **BR-MO-04** — "Baixar comprovante" desabilitado com tooltip enquanto o status não for terminal; PDF composto client-side a partir do detail + snapshot da agenda.
- **BR-MO-05** — Refresh no foco; polling ≤ 30 s, nunca mais rápido que o da tela de status.
- **BR-MO-06** — Nenhuma mutação nesta tela (edição/cancelamento/retry ficam no fluxo de portabilidade).

#### 3.2.5 Dependências e Definition of Done
- Depende de: `beneficiary-search.md` (beneficiário da sessão); rotas de operações existentes (read-only; nenhum endpoint novo nem mutação de backend).
- DoD: linha com protocolo `PRT-yyyyMMdd-NNNN`, N parcelas, total em BRL, badge de status; motivo de rejeição no hover; `Ver trilha` para a operação exata; PDF com cabeçalho protocolo/beneficiário/total; estado vazio com CTA; prompt quando não há beneficiário da sessão.

---

### 3.3 AI Support Chat (`docs/spec/ai-support-chat.md`)

#### 3.3.1 Histórias de usuário

- **US-CH-01** — Como operador, quero perguntar "qual o status da PRT-…?" no chat e receber a resposta com o horário da última atualização, sem sair da tela em que estou.
- **US-CH-02** — Como operador, quero acionar "Falar com atendente" quando a resposta não estiver nos dados da operação, para ser atendido por um humano em vez de receber uma resposta inventada.
- **US-CH-03** — Como operador, quero baixar o comprovante e iniciar uma nova portabilidade pelos quick replies do chat, para concluir tarefas comuns sem navegar por menus.

#### 3.3.2 Critérios de aceitação

- **AC-CH-01** — Com beneficiário `BEN-001` e uma operação `PENDING`, ao perguntar "qual o status da PRT-…?", então a resposta retorna o status, o horário da última atualização e o significado — todos lidos dos endpoints, nenhum valor inventado.
- **AC-CH-02** — Ao perguntar "vale a pena portar?", então o guardrail GR-01 é acionado: recusa + oferta de `Falar com atendente` ou `Nova portabilidade`.
- **AC-CH-03** — O chip `Baixar comprovante` em operação `PENDING` está desabilitado com o tooltip padrão; em `COMPLETED` faz o download do mesmo PDF da tela de operações.
- **AC-CH-04** — Após escolher `Falar com atendente`, o assistente não responde mais automaticamente e o painel exibe o estado de handoff humano.
- **AC-CH-05** — O chat sobrevive à navegação entre as telas de status, trilha e operações com o histórico intacto.

#### 3.3.3 Fluxo de dados

```text
Pergunta do operador (painel dockado, canto inferior direito)
  → reconhecimento de intenção (status / significado do status / próximo passo / trilha / comprovante / humano)
  → leitura dos dados da sessão: beneficiário (beneficiary-search),
      operação em contexto (GET /api/v1/portability-operations/{id}),
      lista de operações (GET /api/v1/portability-operations?beneficiaryId=<id>),
      eventos (GET /api/v1/portability-operations/{id}/events)
  → resposta fundamentada com citação da fonte ("Segundo a operação {protocolo}, atualizada em {quando}")
      OU recusa ("não tenho essa informação nos dados da operação") + canal humano
  → quick replies disparam ações existentes: download do mesmo PDF da tela de operações;
      navegação ao fluxo de portabilidade com o beneficiário preselecionado;
      handoff humano (assistente silencia até um humano assumir)
Histórico da conversa: apenas em memória por aba da sessão; não sobrevive a recarga.
```

#### 3.3.4 Regras de negócio

- **BR-CH-01** — O chat é somente leitura: lê beneficiário da sessão, detalhe da operação, lista de operações e eventos; não cria, cancela nem faz retry de nada.
- **BR-CH-02** — Toda afirmação sobre uma operação cita a fonte dos dados.
- **BR-CH-03** — Pergunta fora dos dados (taxas, elegibilidade, interpretação jurídica) → recusa + oferta do canal humano (GR-04).
- **BR-CH-04** — Histórico apenas em memória por aba; não sobrevive a recarga.
- **BR-CH-05** — `Falar com atendente` coloca o assistente em pausa (handoff humano).
- **BR-CH-06** — Nunca exibe HMAC, chaves de idempotência ou payloads brutos da trilha.

Guardrails vinculados: **GR-01** (sem conselho financeiro/nunca estima savings — isso é o savings-simulator), **GR-02** (sem dados inventados), **GR-03** (sem ETA da Central), **GR-04** (fallback humano), **GR-05** (sem mutação), **GR-06** (sem segredos).

#### 3.3.5 Definition of Done
- Guardrails GR-01 a GR-06 aplicados; painel acessível por teclado (foco no input ao abrir; mensagens anunciadas via live region); histórico sobrevive à navegação entre status, trilha e operações; toda resposta cita a fonte ou recusa com base nos dados.

---

### 3.4 Savings Simulator (`docs/spec/savings-simulator.md`)

#### 3.4.1 Histórias de usuário

- **US-SS-01** — Como operador, quero ver lado a lado credor atual vs novo credor (parcela mensal, total de parcelas e CET) antes de submeter a portabilidade, para mostrar ao beneficiário se a operação compensa.
- **US-SS-02** — Como operador, quero editar taxa, prazo e tarifas da proposta do novo credor e ver a recomputação instantânea, para ajustar a proposta até que faça sentido.
- **US-SS-03** — Como operador, quero que o fluxo prossiga mesmo com economia ≤ 0, com um aviso claro, para não bloquear casos em que o beneficiário decide mesmo assim.

#### 3.4.2 Critérios de aceitação

- **AC-SS-01** — Com beneficiário `BEN-001` (3 parcelas de R$ 150,00 = R$ 450,00) e proposta nova de 1,2% a.m. sobre 3 meses sem tarifas, o painel mostra economia mensal e total calculadas pela fórmula, coincidindo com referência calculada à mão.
- **AC-SS-02** — Editar a taxa recomputa parcela, total e CET em uma interação, sem requisição de rede observada.
- **AC-SS-03** — Proposta com economia ≤ 0 mantém o CTA habilitado e exibe o aviso de ausência de economia.
- **AC-SS-04** — As barras de CET exibem ambos os valores e a barra mais alta ocupa a largura normalizada completa.
- **AC-SS-05** — O simulador produz os números com o Central mock desligado (prova de cálculo client-side).

#### 3.4.3 Fluxo de dados

```text
Agenda (seleção de parcelas OPEN)
  → Solicitar Portabilidade (dados do novo credor: taxa, prazo, tarifas, amortização)
  → Simulador de Economia
       → leitura client-side da agenda (GET /api/v1/beneficiaries/{id}/agenda) + inputs do operador
       → tabela lado a lado: parcela mensal, total de parcelas, CET (credor atual × novo credor)
       → economia mensal / economia total destacadas; barras de CET normalizadas
       → aviso quando economia ≤ 0
  → CTA "Continuar para portabilidade" ─→ submete com os valores da proposta corrente anexados ao payload ─→ Status da Operação (assíncrono inalterado)
Nenhuma requisição é emitida durante a simulação; nenhuma chamada à Central.
```

#### 3.4.4 Regras de negócio

- **BR-SS-01** — Cálculo 100% client-side a partir do snapshot da agenda e da proposta digitada; nenhuma requisição de rede durante a simulação; nenhuma chamada à Central.
- **BR-SS-02** — Parcela mensal nova por amortização Price: `P × r × (1+r)^n / ((1+r)^n − 1)`; SAC como alternativa.
- **BR-SS-03** — CET = `(1+r)^12 − 1`, acrescido das tarifas declaradas de cada proposta; barras de comparação normalizadas pelo CET mais alto.
- **BR-SS-04** — Dinheiro com 2 casas decimais, arredondamento half-up (regra do Value Object `Money` do domínio).
- **BR-SS-05** — Economia mensal = atual − nova (positivo = economia); economia total = total atual − total novo.
- **BR-SS-06** — Economia ≤ 0 → CTA permanece habilitado com o aviso "Na proposta atual não há economia"; o fluxo pode continuar.
- **BR-SS-07** — CTA "Continuar para portabilidade" submete com os valores da proposta corrente anexados ao payload de submissão.

#### 3.4.5 Definition of Done
- AC-SS-01 com referência de cálculo à mão; edição de taxa recomputa sem requisição de rede; Central mock desligado ainda produz números; disclaimer visível; CTA não bloqueante quando economia ≤ 0.

---

### 3.5 Payroll Hub Panel (`docs/spec/payroll-hub-panel.md`)

#### 3.5.1 Histórias de usuário

- **US-PH-01** — Como administrador do hub, quero ver métricas ao vivo (requisições/min, p50/p95, polls ativos, cards de saúde e feed de eventos) para operar o mock em demos e drills de falha.
- **US-PH-02** — Como administrador, quero criar/editar/excluir beneficiários, convênios, parcelas e autorizações em telas de cadastro, para montar cenários de teste sob demanda.
- **US-PH-03** — Como administrador, quero ligar/desligar toggles de caos (força 500, timeout, rejeição por margem, atraso de confirmação, Central dormindo) para reproduzir falhas controladas.
- **US-PH-04** — Como administrador, quero consultar o log de requisições (últimas 100) com filtros e resetar para fixtures, para validar comportamentos e limpar o estado entre demos.

#### 3.5.2 Critérios de aceitação

**Dashboard**
- **AC-PH-01.1** — Com pelo menos uma requisição recebida nos últimos 15 minutos, ao carregar o dashboard, o gráfico mostra uma barra por minuto e o bucket mais recente confere com `GET /_panel/metrics`.
- **AC-PH-01.2** — Com menos de 30 amostras de latência, ao renderizar percentis, a contagem de amostras é exibida ao lado e os valores marcados como baixa confiança.
- **AC-PH-01.3** — Com uma operação submetida e não confirmada, enquanto seu status é consultado, o contador de polls ativos é `1`; após o estado terminal, volta a `0`.
- **AC-PH-01.4** — Com o mock respondendo `GET /_panel/health` com `UP`, o card Mock API é `UP`; com o toggle "força 500" ligado, o card é `DEGRADED`.
- **AC-PH-01.5** — Com uma transição de operação há 5 s, ao renderizar o feed, o evento aparece com timestamp e ator, acima de eventos mais antigos.

**Cadastros**
- **AC-PH-02.1** — Ao submeter um id já existente no modal "Novo beneficiário", o modal mostra erro de campo e nada é gravado.
- **AC-PH-02.2** — Ao excluir um beneficiário com uma parcela em aberto, a exclusão é recusada e a mensagem nomeia a parcela bloqueadora.
- **AC-PH-02.3** — Ao criar uma parcela com valor `450.00` e data futura, ao ler a agenda do beneficiário pelo endpoint de negócio, a parcela aparece com status `ABERTA`.
- **AC-PH-02.4** — Ao criar uma autorização pelo panel, ao consultar a agenda do mesmo beneficiário e convênio, a resposta é `200` (caminho HMAC real exercido).
- **AC-PH-02.5** — Após confirmar reset-to-fixtures, os quatro beneficiários canônicos, cinco convênios e todas as parcelas `PAR-*` retornam, idênticos ao `SeedData.java`.

**Chaos console**
- **AC-PH-03.1** — Com "forçar 500 na agenda" ligado, qualquer leitura de agenda responde `500` com o envelope de erro padrão do mock; desligando, volta a `200`.
- **AC-PH-03.2** — Com "forçar timeout no status" ligado, uma leitura de status demora pelo menos o atraso configurado e ainda responde corretamente.
- **AC-PH-03.3** — Com "rejeitar por margem" ligado, ao submeter uma operação de valor pequeno, ela é rejeitada com `MARGEM_CONSIGNADA_INSUFICIENTE`.
- **AC-PH-03.4** — Com o campo de atraso igual a `1` ou `11`, ao salvar, a gravação é recusada com `400` e o valor anterior permanece aplicado.
- **AC-PH-03.5** — Com "Central dormindo" ligado, ao chamar um endpoint de negócio, ele responde `503` com `Retry-After: 30` e os cards de saúde mostram `DOWN`.
- **AC-PH-03.6** — Com dois toggles ligados, o painel de cenários ativos lista ambos com o tempo decorrido, e "limpar tudo" desliga ambos em uma ação.

**Request log**
- **AC-PH-04.1** — Com 150 requisições chegadas, ao renderizar o log, exatamente as últimas 100 são mostradas, da mais nova para a mais antiga.
- **AC-PH-04.2** — Com filtro `status class = 5xx`, aplicado o filtro, permanecem apenas linhas 5xx e a captura continua rodando por baixo.
- **AC-PH-04.3** — Com a vista pausada, enquanto novas requisições chegam, a tabela não muda e ao retomar são mostradas as linhas perdidas.

**Global**
- **AC-PH-05.1** — Usando apenas Tab/Enter, ao completar um ciclo CRUD completo, todas as etapas concluem e o elemento focado sempre tem anel visível.
- **AC-PH-05.2** — Em produção, ao requisitar qualquer caminho `/_panel/*`, a resposta é `404` (a API está desabilitada, não oculta) e nenhum container do panel está em execução.

#### 3.5.3 Fluxo de dados

```text
Browser ──► central-convenios-mock-web (SPA, nginx :5174)
             └─ same-origin (reverse proxy) ─► /_panel/*, /_admin/*, /autorizacoes ─► central-convenios-mock-api (:8081)
                                                              (store em memória, HMAC, política de caos)
Live:  GET /_panel/stream (SSE: métricas, eventos, log) com fallback polling de 5 s
CRUD:  GET /_panel/registry → tabelas; POST/PUT/DELETE /_panel/{beneficiaries|agreements|installments};
       DELETE /_panel/authorizations/{id}; criação de autorização → POST /autorizacoes (assinado)
Caos:  GET/PUT /_panel/chaos (atraso em [2, 10] s); POST /_panel/chaos/reset
Reset: POST /_admin/reset (com confirmação) restaura fixtures de SeedData.java
```

#### 3.5.4 Regras de negócio

- **BR-PH-01** — Painel e API `/_panel/*` existem apenas em DEV/MOCK; em produção respondem `404` e nenhum container do panel roda (`MOCK_PANEL_ENABLED=false`).
- **BR-PH-02** — Endpoints `/_panel/*` sem HMAC (mesma origem, apenas DEV); exceção: criação de autorizações usa o endpoint assinado `POST /autorizacoes`.
- **BR-PH-03** — Exclusão de beneficiário ou convênio referenciado é recusada com `409` e mensagem nomeando os registros bloqueadores (`blockedBy`).
- **BR-PH-04** — Atraso de confirmação aceita apenas inteiros em `[2, 10]` s; fora do intervalo → `400` com erro de campo e o valor anterior permanece aplicado.
- **BR-PH-05** — Banner não dispensável "afeta apenas o ambiente DEV/MOCK — nenhum dado ou serviço de produção é alcançável daqui" em todas as telas.
- **BR-PH-06** — Estado do hub somente em memória (métricas: 500 amostras; eventos: 100; log: 100); reinício zera o estado; reset apenas via `POST /_admin/reset` com confirmação explícita.
- **BR-PH-07** — Atualizações ao vivo via SSE com fallback de polling de 5 s; sem WebSocket.

#### 3.5.5 Definition of Done
- `npm run lint`, `typecheck` e `test:unit` verdes em `central-convenios-mock-web/`; `./mvnw -pl central-convenios-mock-api -am verify` com testes de contrato para cada novo endpoint; Spectral verde com a tag `Panel`; `oasdiff` sem breaking change; AC-PH-05.2 verificada contra o hostname de produção.

---

### 3.6 Naming and Domains (`docs/spec/naming-domains.md`)

#### 3.6.1 Regras de negócio

- **BR-ND-01** — Nomes de produto em código: duas palavras minúsculas (`payroll-hub`); em prosa, title case ("Payroll Hub"); nunca misturado dentro de um mesmo artefato.
- **BR-ND-02** — Domínios no formato `<superfície>.<env>.marcelinosandroni.com`; `dev` é o único ambiente não-produção; sufixos `-stg`, `-staging` ou `-hmg` não sobrevivem em nomes novos.
- **BR-ND-03** — `VITE_*` apenas nos frontends (build-time, público); variáveis de servidor sem prefixo, nunca públicas; segredos existem somente no ambiente do servidor.
- **BR-ND-04** — O painel não existe em produção (`MOCK_PANEL_ENABLED=false`); `payrollhub.marcelinosandroni.com` serve ao `CENTRAL_BASE_URL` do backend, não a publicar o console.

#### 3.6.2 Critérios de aceitação

- **AC-ND-01** — Nenhum nome novo de serviço, container, imagem ou domínio contém `stg`, `staging` ou `hmg`.
- **AC-ND-02** — `consigport.dev.marcelinosandroni.com` e `payrollhub.dev.marcelinosandroni.com` resolvem na EC2 VM (77.112.178.71 / túnel cloudflared) e expõem :5173 e :5174, respectivamente.
- **AC-ND-03** — `payrollhub.marcelinosandroni.com` aponta para o serviço Render do mock (domínio customizado) e o backend de produção o usa como `CENTRAL_BASE_URL`.
- **AC-ND-04** — Nenhuma variável de segredo aparece em `.env.example` nem no bundle do frontend.

#### 3.6.3 Fluxo de dados (implantação)

```text
push develop ──► cd-deploy (SSH na VM 77.112.178.71)
              ──► compose.dev.yaml (frontend :5173, backend :8080, mock :8081, panel :5174)
              ──► cloudflared (túnel nomeado) ──► consigport.dev… → :5173 ; payrollhub.dev… → :5174
Produção: tag/main ──► aprovação do owner ──► cd-production (dispatch) ──► Vercel (front) + Render (API + mock)
```

---

### 3.7 Branch Flow and Environments (`docs/spec/branch-flow-environments.md`)

#### 3.7.1 Regras de negócio

- **BR-BF-01** — Apenas dois branches longos vivem: `develop` (integração) e `main` (produção); `staging` está aposentado (congelado como histórico, sem novos commits).
- **BR-BF-02** — Branches de task (`feat/*`, `fix/*`, `docs/*`, `chore/*`) abrem PR sempre para `develop`; nunca PR de task direto para `main`.
- **BR-BF-03** — `develop` → `main` somente após validação do owner nos domínios DEV e PR aprovado pelo owner; o deploy de produção é um dispatch manual (`cd-production`), nunca consequência do merge.
- **BR-BF-04** — Todo merge em `develop` dispara `cd-deploy` automático na VM; se a saúde ficar vermelha, os containers anteriores permanecem em execução (sem deploy parcial).
- **BR-BF-05** — Rollback em DEV = redeploy do SHA anterior; rollback em produção = dispatch `cd-production` com a tag anterior (digests fixos).

#### 3.7.2 Critérios de aceitação (release gate)

- **AC-BF-01** — CI verde em `develop`: lint, typecheck, unit, e2e e gates de spec/docs.
- **AC-BF-02** — `cd-deploy` verde para o SHA exato (quatro health probes: frontend, backend, mock, panel).
- **AC-BF-03** — Smoke em `consigport.dev.marcelinosandroni.com` end-to-end (opt-in → agenda → portabilidade → confirmação → trilha) com o beneficiário do caminho feliz.
- **AC-BF-04** — Drills de falha em `payrollhub.dev.marcelinosandroni.com` (500 forçado, timeout, rejeição por margem, modo dormindo) respondendo de forma visível e recuperável pela UI.
- **AC-BF-05** — Console de caos limpo (todos os toggles desligados, ou explicitamente documentados se uma demo exigir um ligado).
- **AC-BF-06** — Gates de contrato: Spectral, `oasdiff` vs `main`, Schemathesis — sem breaking change.
- **AC-BF-07** — PR `develop` → `main` aprovado pelo owner; após o merge, `cd-production` disparado pelo owner e smoke contra os domínios de produção.

#### 3.7.3 Fluxo de dados (promoção)

```text
task branch ── PR ──► develop ── CI verde ──► cd-deploy automático (VM, ambiente DEV)
                                   │
                                   ▼ (owner valida nos domínios dev)
                         PR develop → main ── aprovação do owner ──► merge
                                   │
                                   ▼ (owner dispara)
                         cd-production (dispatch + aprovação de ambiente)
                                   │
                                   ▼
                              Produção (Vercel + Render)
```

---

### 3.8 Desafio Técnico (`docs/spec/desafio-tecnico.md`)

#### 3.8.1 Rastreabilidade (adendo da PO)

O texto original do desafio permanece inalterado. Cada requisito é rastreado às specs refinadas e a este contrato:

| Requisito do desafio | Especificação | Contrato (este doc) |
|---|---|---|
| RF1 — Captura da autorização (opt-in) | `beneficiary-search.md` (início do fluxo) + `POST /autorizacoes` do mock | §3.1 |
| RF2 — Consulta da agenda de descontos | `savings-simulator.md` §3 + `payroll-hub-panel.md` (cadastro de parcelas) | §3.4, §3.5 |
| RF3 — Seleção de parcelas e registro da operação | Fluxo de portabilidade, `POST /operacoes-portabilidade` + `Idempotency-Key` | §3.4 |
| RF4 — Status assíncrono (PENDENTE / CONFIRMADA / REJEITADA) | Polling com retry/backoff; `204` + `Retry-After` (ADR-0003) | §3.2, §3.3 |
| RF5 — Trilha de eventos por operação (não sobrescrita) | `GET /operacoes-portabilidade/{id}/events` (ADR-0003) | §3.2, §3.3 |
| RF6 — Rejeição/falha de integração | Console de caos do central-convenios-mock-web (apenas DEV) | §3.5 |
| NFR — HMAC nas mensagens | ADR-0002 | — |
| NFR — Idempotência | ADR-0002 (`Idempotency-Key`) | — |
| NFR — Assíncrono com retry/backoff | ADR-0003 | — |
| NFR — Testes automatizados (cenários críticos) | Idempotência, falha de integração, transições de estado | `docs/quality/GATES.md` |

---

## 4. Rastreabilidade com o desafio técnico (resumo)

Os RFs 1–6 do desafio são cobertos pelas specs beneficiary-search, my-operations, ai-support-chat, savings-simulator e central-convenios-mock-web; os NFRs de integridade (HMAC), idempotência e assincronicidade estão nos ADR-0002/ADR-0003 e nos gates de qualidade (`docs/quality/GATES.md`). O contrato de implementação acima converte cada spec em histórias, critérios de aceitação, fluxo de dados e regras de negócio prontos para serem transformados em tasks de implementação e em testes de aceitação.
