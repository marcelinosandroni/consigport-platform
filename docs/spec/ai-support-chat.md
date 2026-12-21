# Feature Spec — AI Support Chat (atendimento por IA)

## 1. Context

The operator works the portability flow inside the app and needs orientation without leaving the screen: what the current status means, what the next step is, and how to reach a human when the answer is not in the data. This spec defines an integrated **AI support chat** — a docked panel that answers from the operation data the frontend already has, explains steps, and escalates to a human attendant instead of inventing answers.

The chat is an **assistant over data**, not a new source of truth: it reads the same endpoints the screens already read and performs **no backend mutation**. Anything that changes state (submit, retry, download) happens through the existing actions the assistant only points to.

## 2. Goals

- The assistant answers questions about operation status and explains steps using the session's real data (beneficiary + operations).
- Quick replies cover the three most common intents: talk to a human, download the receipt, start a new portability.
- Guardrails keep the assistant inside data: no financial advice, no promises about the Central, human fallback when confidence is low.

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | A chat panel is docked at the bottom-right of the app shell, collapsible, with an unread badge when closed and a reply arrives. |
| FR-02 | Opening the chat shows a greeting naming the session beneficiary and the count of their operations in progress. |
| FR-03 | The assistant answers: (a) status of a specific operation by protocol, (b) what each status means, (c) what the next step in the flow is, (d) how to reach the audit trail or download the receipt. |
| FR-04 | The assistant knows the **current beneficiary** and the **current operation in context** (the one on the status/audit screen), not just the latest one. |
| FR-05 | Quick replies are offered as chips: `Falar com atendente`, `Baixar comprovante`, `Nova portabilidade` — plus contextual ones (`Ver trilha desta operação`, `O que significa PENDENTE?`). |
| FR-06 | Quick reply `Falar com atendente` hands the conversation to the human channel (contact/queue display) and the assistant stops answering until a human takes over. |
| FR-07 | Quick reply `Baixar comprovante` triggers the same receipt download as the operations screen (disabled chip when the operation is not terminal, with the same tooltip). |
| FR-08 | Quick reply `Nova portabilidade` navigates to the portability flow with the session beneficiary preselected. |
| FR-09 | The conversation history survives navigation within the session (in-memory per tab; not persisted across reloads). |
| FR-10 | The assistant states the data source of each claim ("Segundo a operação PRT-…, atualizada às 14:32"). |
| FR-11 | When the question is outside data (rates, eligibility math, legal interpretation) the assistant declines and offers the human channel. |
| FR-12 | The panel is keyboard accessible: focus moves to the input on open, messages are announced via a live region. |

## 4. Guardrails

| ID | Guardrail |
|---|---|
| GR-01 | No financial advice beyond the data: the assistant never suggests whether to port, never estimates savings (that is the [`savings-simulator`](./savings-simulator.md)) and never interprets margin rules. |
| GR-02 | No fabricated data: every statement about an operation cites the fields read from the API; no status, date, protocol or value may be invented. |
| GR-03 | No promises about the Central: asynchronous confirmation is described by its states and the polling interval, never with an ETA the system does not compute. |
| GR-04 | Human fallback: any question the assistant cannot ground in data, any request for changes/mutations, and any explicit attendant request go to the human channel. |
| GR-05 | No mutation: the chat cannot create, cancel or retry operations; it only links to the existing actions. |
| GR-06 | No secrets: the assistant never displays HMAC material, idempotency keys or raw payloads from the audit trail. |

## 5. Acceptance criteria

- AC-01 — With beneficiary `BEN-001` and one `PENDING` operation, asking "qual o status da PRT-…?" returns the status, the last update time and the meaning — all read from the endpoints, no invented value.
- AC-02 — Asking "vale a pena portar?" triggers guardrail GR-01: decline + offer `Falar com atendente` or `Nova portabilidade`.
- AC-03 — `Baixar comprovante` chip on a `PENDING` operation is disabled with the standard tooltip; on `COMPLETED` it downloads the same PDF as the operations screen.
- AC-04 — After choosing `Falar com atendente`, the assistant no longer replies automatically and the panel shows the human-handoff state.
- AC-05 — Chat survives navigation between status, trail and operations screens with history intact.

## 6. How the assistant reads operation data

Same API as the screens, **no new backend mutation and no Central call**:

| Data | Route |
|---|---|
| Session beneficiary | selected in [`beneficiary-search`](./beneficiary-search.md) (session state) |
| Operation detail (status, protocol, total, updatedAt) | `GET /api/v1/portability-operations/{id}` |
| Operation list of the beneficiary | `GET /api/v1/portability-operations?beneficiaryId=<id>` |
| Audit trail (for "what happened") | `GET /api/v1/portability-operations/{id}/events` |

The generator composes answers from these payloads; when a needed field is absent, the answer is "não tenho essa informação" + human fallback (GR-04) — never a guess. If a future server-side assistant is added, it must respect the same contract (read-only, same endpoints, same guardrails) — this spec deliberately does not introduce a backend endpoint.

## 7. User flow

```text
qualquer tela do app
  └── painel de chat (docked, canto inferior direito)
        ├── pergunta sobre status/trilha ──→ resposta citando a operação
        ├── "Falar com atendente" ─────────→ canal humano (assistente silencia)
        ├── "Baixar comprovante" ──────────→ mesmo PDF da tela de operações
        └── "Nova portabilidade" ──────────→ fluxo de portabilidade com o beneficiário da sessão
```

Screen-level journey: [`../design/stitch/app-screen-inventory.md`](../design/stitch/app-screen-inventory.md) (Chat de Atendimento IA row).

## 8. UI texts (pt-BR)

| Key | Text |
|---|---|
| `chat.title` | Atendimento |
| `chat.greeting` | Olá! Estou aqui para ajudar com as operações de {beneficiary}. |
| `chat.noOperations` | Não encontrei operações em andamento para {beneficiary}. |
| `chat.input.placeholder` | Escreva sua dúvida… |
| `chat.quick.human` | Falar com atendente |
| `chat.quick.receipt` | Baixar comprovante |
| `chat.quick.newPortability` | Nova portabilidade |
| `chat.quick.trail` | Ver trilha desta operação |
| `chat.quick.meaningPending` | O que significa PENDENTE? |
| `chat.handoff.title` | Atendimento humano |
| `chat.handoff.body` | Um atendente assumiu esta conversa. O assistente de IA está em pausa. |
| `chat.refusal.financial` | Não posso orientar decisões financeiras. Posso mostrar os dados da operação ou te encaminhar a um atendente. |
| `chat.refusal.noData` | Não tenho essa informação nos dados da operação. |
| `chat.source` | Segundo a operação {protocol}, atualizada em {when}. |

## 9. Out of scope

- A server-side LLM endpoint, prompts engineering or model choice (future work, contract unchanged).
- Writing to any resource: no operation creation, cancellation or retry from the chat.
- Multi-beneficiary chats, history export, attachments.

## 10. Histórias de usuário

| ID | História | Valor |
|---|---|---|
| US-CH-01 | Como operador, quero perguntar "qual o status da PRT-…?" no chat e receber a resposta com o horário da última atualização, sem sair da tela em que estou. | Orientação no contexto |
| US-CH-02 | Como operador, quero acionar "Falar com atendente" quando a resposta não estiver nos dados da operação, para ser atendido por um humano em vez de receber uma resposta inventada. | Escalonamento seguro |
| US-CH-03 | Como operador, quero baixar o comprovante e iniciar uma nova portabilidade pelos quick replies do chat, para concluir tarefas comuns sem navegar por menus. | Atalhos frequentes |

## 11. Regras de negócio (BR-CH-xx)

- **BR-CH-01** — O chat é somente leitura: lê o beneficiário da sessão, o detalhe da operação, a lista de operações e os eventos; não cria, cancela nem faz retry de nada.
- **BR-CH-02** — Toda afirmação sobre uma operação cita a fonte dos dados: "Segundo a operação {protocolo}, atualizada em {quando}".
- **BR-CH-03** — Pergunta fora dos dados (taxas, elegibilidade, interpretação jurídica) → recusa + oferta do canal humano (GR-04).
- **BR-CH-04** — Histórico da conversa é apenas em memória por aba da sessão; não sobrevive a recarga.
- **BR-CH-05** — "Falar com atendente" coloca o assistente em pausa (handoff humano): sem resposta automática até um humano assumir.
- **BR-CH-06** — Nunca exibe material sensível: HMAC, chaves de idempotência ou payloads brutos da trilha de auditoria.

## 12. Fluxo de dados

```text
Pergunta do operador (painel dockado, canto inferior direito)
  → reconhecimento de intenção (status / significado do status / próximo passo / trilha / comprovante / humano)
  → leitura dos dados da sessão: beneficiário (beneficiary-search),
      operação em contexto (GET /api/v1/portability-operations/{id}),
      lista de operações (GET /api/v1/portability-operations?beneficiaryId=<id>),
      eventos (GET /api/v1/portability-operations/{id}/events)
  → resposta fundamentada com citação da fonte ("Segundo a operação …")
      OU recusa ("não tenho essa informação") + canal humano
  → quick replies disparam ações existentes: download do mesmo PDF da tela de operações;
      navegação ao fluxo de portabilidade com o beneficiário preselecionado;
      handoff humano (assistente silencia)
Histórico da conversa: apenas na memória da aba da sessão.
```

## 13. Definition of Done (implementação)

- Guardrails GR-01 a GR-06 aplicados; painel acessível por teclado (foco no input ao abrir; mensagens anunciadas via live region); histórico sobrevive à navegação entre status, trilha e operações; toda resposta cita a fonte ou recusa com base nos dados.

## 14. Rastreabilidade

- Origem: requerimento do desafio técnico (orientação ao operador durante o fluxo de portabilidade); guarda GR-01 evita sobreposição com o [`savings-simulator`](./savings-simulator.md).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.3).
