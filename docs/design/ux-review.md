# UX/UI Review — Protótipo Stitch ConsigPort

**Projeto Stitch:** `7464737624277572032` — "ConsigPort Beneficiary Search" (14 telas, DESKTOP 2560px)
**Design system:** ConsigPort Matrix (escuro apenas) — tokens declarados no `designMd` do projeto: fundo/superfície `#101412`, superfície mais baixa `#0b0f0c`, primário `#00ff66`, corpos Inter, rótulos JetBrains Mono, cantos vivos (0px) no documento de estilo.
**Branch:** `role/design-ux` (a partir de `develop`, sem commits ainda) — destino do PR: `develop`. Sem merge em `main`.
**Specs consultadas:** `docs/spec/beneficiary-search.md`, `docs/spec/my-operations.md`, `docs/spec/payroll-hub-panel.md`, `docs/spec/naming-domains.md`, `docs/spec/branch-flow-environments.md`, `frontend/src/app/router.tsx`, `docs/design/stitch/app-screen-inventory.md`, `SDD/DESIGN.md`.

---

## Veredito executivo

O protótipo cobre a jornada completa sem login (landing → busca → autorização → agenda → portabilidade → status → auditoria → operações → chat) e as 4 telas do Payroll Hub como app separado. A busca unificada código/CPF/nome, o autocomplete com CPF mascarado e o modal Pesquisa Avançada estão presentes e seguem o copy pt-BR das specs.

**Não está pronto para implementação como está.** Achados bloqueantes/alta: o input de busca vem pré-preenchido com dado fictício (`value="Maria"`), a seleção no autocomplete não dispara navegação (FR-05 ausente), o consentimento vem pré-marcado (opt-in não explícito, LGPD), e faltam estados vazio/erro/limite na busca. Em UI: logo com typo ("CONSIGPORRT"), cantos arredondados em desacordo com a regra 0px, e drift de tokens de superfície vs. brief (`#101412`/`#0b0f0c` vs `#050806`/`#0A0F0C`). O repositório ainda convive com um segundo design system em `SDD/DESIGN.md` (Manrope, `#BAF336`) — decisão de governança necessária antes de desenvolver.

---

## 1. Fluxo do usuário sem login (jornada do titular)

O fluxo não exige cadastro, senha ou token — o beneficiário é a sessão, escolhido por busca. Validação etapa a etapa contra o inventário (`docs/design/stitch/app-screen-inventory.md`) e a spec `beneficiary-search.md`.

| Etapa | Tela (Stitch) | Comportamento no protótipo | Espec | Veredito |
|---|---|---|---|---|
| 1. Entrada | Landing (`80f4b936`) | CTA "Encontrar meu benefício"; chip de status da plataforma; simulação embutida | `search.landing.cta` = "Encontrar beneficiário" | Parcial — cópia divergente da spec |
| 2. Busca | Busca de Beneficiário (`2a167988`) | Input unificado código/CPF/nome, autocomplete 4 linhas, CPF mascarado, teclado setas/Enter/Esc | FR-01..FR-06 | Parcial — veja gaps UX-01..UX-06 |
| 2b. Filtro | Modal Pesquisa Avançada | Código, CPF, nome, checkbox "apenas com autorização ativa" (marcado por padrão) | FR-07, FR-08 | Parcial — checkbox padrão e sem vinculo de resultado |
| 3. Seleção | Linha do typeahead | Apenas destaca a linha (`setActiveRow`); não navega | FR-05 (navega para `/autorizar?beneficiary=<code>`) | **Falta** |
| 4. Consentimento | Autorizar Convênio (`162429b4`) | BENEFICIÁRIO/CONVÊNIO pré-preenchidos, checkbox marcado por padrão, "Autorizar e continuar" | Opt-in explícito | **Não conforme** (pré-marcado) |
| 5. Escolha parcelas | Agenda de Descontos (`06271a7a`) | Tabela hairline de parcelas, chips ELEGÍVEL/NÃO ELEGÍVEL, total da seleção | Inventário §4 | Conforme (estático) |
| 6. Simulação | Simulador de Economia (`a18edd6b`) | Credor atual vs novo, CET, economia; CTA "Continuar para portabilidade" | `savings-simulator` spec | Conforme (estático), sem ligação definida com a tela de portabilidade |
| 7. Conta recebimento | Solicitar Portabilidade (`640f8f19`) | Banco/agência/conta, credor só-leitura, chave de idempotência estática | — | Parcial — sem máscara, validação ou estados de erro/sucesso |
| 8. Acompanhamento | Status da Operação (`03bd59e4`) | Protocolo, badge, polling 5s com countdown, banner "serviço está acordando", download de PDF | Inventário §6 | Parcial — feedback de PDF falso |
| 9. Auditoria | Trilha de Eventos (`900d50ab`) | Botão exportar JSON; linha de eventos não evidenciada no HTML | Inventário §7 | **Falta** o timeline |
| 10. Histórico | Minhas Operações (`87346bcc`) | Filtros status/período, busca por protocolo, seleção múltipla, download de PDFs | `my-operations` spec | Parcial — falta estado vazio, prompt sem beneficiário e "Ver trilha" por linha |
| 11. Suporte | Chat IA (`cc147b3b`) | Painel acoplado, quick replies, saudação com nome do beneficiário | `ai-support-chat` spec | Conforme (estático) |

**Navegação sem login:** não há tela de login nem seletor de conta — coerente com `SDD/APP.md` §7 (login fora de escopo). O ponto de entrada único é o campo de busca.

---

## 2. Busca unificada, autocomplete e modal Pesquisa Avançada

### Conforme
- Um único input aceita código (`BEN-001`), CPF ou nome; placeholder pt-BR ("Código do beneficiário, CPF ou nome…").
- Autocomplete com debounce visual, linhas com nome + código + CPF mascarado (`•••.456.789-••`) + convênio (INSS/GOV/FORÇAS ARMADAS) — nunca exibe CPF bruto (AC-02).
- Navegação de teclado implementada: ArrowDown/ArrowUp movem a linha ativa, Enter seleciona (apenas destaca), Esc fecha o dropdown; dica "↑↓ navegar · Enter selecionar · Esc fechar".
- Modal com os 3 campos da spec (código, CPF, nome) e checkbox "Apenas com autorização ativa"; fechamento por clique no backdrop e botão Fechar.

### Não conforme / faltando
| Spec | Requisito | Protótipo |
|---|---|---|
| FR-02 | Debounce 300 ms; mínimo 2 caracteres | Não implementado (estático) |
| FR-05 | Seleção navega para `/autorizar?beneficiary=<code>` e persiste a sessão | Seleção apenas destaca a linha |
| FR-06 | Nome acessível da linha (nome + código) | Sem `role`/`aria-label` explícitas nas linhas |
| FR-09 | Até 20 resultados + aviso "refine a busca" | Sem aviso de limite |
| FR-10 | Estado vazio "Nenhum beneficiário encontrado" | Ausente |
| FR-11 | Estado de erro com retry; 502/503 = plataforma acordando | Ausente |
| FR-08 | Resultado da avançada renderiza na mesma lista | Modal fecha ao submeter; não há ligação com a lista |

### Modal — acessibilidade
- Não há focus trap ao abrir nem retorno de foco ao fechar (clique no backdrop fecha, mas o foco não volta ao botão gatilho).
- IDs fixos (`close-modal-x`, `cancel-modal-btn`, `advanced-search-modal`) — colidem se o modal for renderizado mais de uma vez na página.

---

## 3. Payroll Hub e painel admin

**Telas do Payroll Hub separadas:** confirmado. `shell-type="web_dashboard"` nas 4 telas do hub, navegação própria (`dashboard`, `beneficiários`, `convênios`, `parcelas`, `autorizações`, `simulação-de-falhas`, `log-de-requisições`), app SPA separado (`central-convenios-mock-web`, porta :5174, próprio domínio `payrollhub.dev…` em DEV) — conforme `docs/spec/payroll-hub-panel.md` §3 e `naming-domains.md`. Não está montado dentro de `frontend/` e não tem rota no router do app do operador.

**Cobertura do painel (spec §4.2 prevê 4 CRUDs):**
| Tela spec | Protótipo Stitch |
|---|---|
| Dashboard (métricas, percentis com amostra, polls ativos, health cards, feed) | ✅ `0e00e8cb` |
| Beneficiários (tabela + modal "Novo beneficiário") | ✅ `f0b89688` (modal com id/nome/cpf; edit/delete por linha) |
| Convênios (CRUD com delete guardado) | ❌ ausente |
| Parcelas (CRUD, status ABERTA↔FECHADA) | ❌ ausente |
| Autorizações (criar via `POST /autorizacoes` assinado, revogar) | ❌ ausente |
| Chaos console (5 toggles, delay 2–10s, painel de cenários ativos, limpar todos) | ✅ `13c70560` |
| Log de requisições (filtros method/status/path/origem, pause/stream, 100 últimos) | ✅ `32f45672` (filtros e toggle de stream presentes; limitação a 100 não evidenciada no estático) |

**Gaps do admin:**
- Banner não dispensável "afeta apenas o ambiente DEV/MOCK" ausente em todas as telas (FR-14).
- Botão "Resetar fixtures" presente; confirmação explícita não evidenciada (FR-16).
- Nenhuma autenticação HMAC nos endpoints `/_panel/*` — conforme a spec (DEV-only, desligado em produção via `MOCK_PANEL_ENABLED=false`; AC-05.2 espera 404 em produção).

---

## 4. Conformidade com o Design System Matrix

### Conforme
- Tema escuro único; sem modo claro.
- `#00FF66` reservado para ação primária, estados ativos, focos e deltas positivos (botões, chips de status ativos, glow de foco).
- Inter para títulos e corpos; JetBrains Mono para rótulos, códigos (`BEN-001`, `PRT-20261202-0024`), chaves de idempotência e timestamps.
- Cabelos de 1px (`#1C2820` / `outline-variant`) para separação de superfícies; sem drop shadows.
- Números financeiros com `tabular-nums` (alinhamento de colunas de BRL e CET).

### Desvios (ajustar antes de desenvolver)
| Item | Brief / design system | Protótipo Stitch | Impacto |
|---|---|---|---|
| Cantos | 0px (vivos) em todos os componentes | `borderRadius` DEFAULT `0.25rem` no tema; `rounded`/`rounded-full` usados em avatar, pílulas e inputs | Quebra a identidade "terminal" |
| Superfícies | canvas `#050806`, elevada `#0A0F0C` (per brief) | `#101412` / `#0b0f0c` no `namedColors` | Drift de tom; alinhar tokens ou atualizar o brief |
| Marca | ConsigPort | Logo renderiza `CONSIGPORRT` (duplo R) em 14 telas | Typo de marca |
| Responsividade | Breakpoints 768 / 1024 px | Todas as 14 telas em DESKTOP 2560px; sem variantes mobile/tablet | Sem evidência de adaptação |
| Acessibilidade | Scrollbar visível com foco | `::-webkit-scrollbar { display: none }` global; foco-visible não padronizado; linhas do autocomplete sem `role` | Exclusão de teclado/leitor de tela |
| Governança | Um design system | `SDD/DESIGN.md` é um sistema distinto (Manrope, `#BAF336`, cantos 0.25rem–0.75rem) | Dois design systems no repo |

---

## 5. Mapeamento tela → rota

O router de `frontend/` usa slugs em inglês (`/autorizacao`, `/portabilidade`, `/operacoes`, `/agenda`, `/auditoria`); o Stitch usa `data-path` em português (`inicio`, `autorizar`, `portabilidade`, `operacoes`, `agenda`, `auditoria`). Há divergência no slug da autorização (`autorizar` vs `/autorizacao`) e o router não tem rota de busca nem de status autônoma.

| # | Tela (Stitch) | screenId | Rota proposta | Params | Observação |
|---|---|---|---|---|---|
| 1 | ConsigPort - Landing Page | `80f4b936` | `/` | — | HomePage; CTA aponta para a busca |
| 2 | Busca de Beneficiário | `2a167988` | `/busca` (nova) | `q` | Router não tem rota de busca; FR-05 navega a partir daqui |
| 3 | Autorizar Convênio | `162429b4` | `/autorizacao` | `beneficiary` | Slug Stitch: `autorizar` → alinhar com `/autorizacao` |
| 4 | Agenda de Descontos | `06271a7a` | `/agenda` | `beneficiaryId` | |
| 5 | Solicitar Portabilidade | `640f8f19` | `/portabilidade` | `beneficiaryId`, `agreementId`, `installments` | |
| 6 | Simulador de Economia | `a18edd6b` | (dentro de `/portabilidade`) | — | Sem rota própria no router; Stitch o trata como tela autônoma — definir transição |
| 7 | Status da Operação | `03bd59e4` | `/operacoes` | `operationId` | Router não tem `/status`; status é vista da operação |
| 8 | Trilha de Eventos | `900d50ab` | `/auditoria` | `operationId` | |
| 9 | Minhas Operações | `87346bcc` | `/operacoes` | (sem `operationId` = lista) | |
| 10 | Atendimento ConsigPort (IA) | `cc147b3b` | Painel acoplado | — | Sem rota própria; disponível em qualquer tela |
| 11 | Payroll Hub - Dashboard | `0e00e8cb` | App separado (`central-convenios-mock-web`) | — | Fora do router do frontend/ |
| 12 | Payroll Hub - Beneficiários | `f0b89688` | App separado | — | idem |
| 13 | Payroll Hub - Simulação de falhas | `13c70560` | App separado | — | idem |
| 14 | Payroll Hub - Log de requisições | `32f45672` | App separado | — | idem |

---

## 6. Gaps de UX

| ID | Severidade | Tela | Descrição | Correção sugerida |
|---|---|---|---|---|
| UX-01 | Alta | Busca de Beneficiário | Input pré-preenchido com `value="Maria"` (dado fictício hardcoded; viola a regra de fidelidade: UI mostra apenas o que a API prova) | Remover o `value`; manter apenas o placeholder |
| UX-02 | Alta | Busca de Beneficiário | Seleção no autocomplete não navega (FR-05 ausente); sessão do beneficiário não é persistida | Ao clicar/Enter: gravar beneficiário na sessão e navegar `/autorizacao?beneficiary=<code>` |
| UX-03 | Alta | Autorizar Convênio / modal avançado | Consentimento pré-marcado (`aria-checked="true"`); opt-in não é explícito (LGPD) | Checkbox desmarcado por padrão; habilitar o botão somente após marcação ativa |
| UX-04 | Média | Busca de Beneficiário | Sem estado vazio "Nenhum beneficiário encontrado" (FR-10) e sem aviso de limite de 20 resultados (FR-05/AC-05) | Adicionar estados vazio e aviso de limitação |
| UX-05 | Média | Busca de Beneficiário | Sem debounce de 300 ms, mínimo de 2 caracteres (FR-02), sem estado de erro/retry (FR-11) | Implementar debounce, gate de caracteres, erro com retry e tratamento de 502/503 como "plataforma acordando" |
| UX-06 | Média | Modal Pesquisa Avançada | Sem focus trap ao abrir, sem retorno de foco ao fechar; IDs fixos riscam colisão | Focus trap, retorno de foco ao gatilho, IDs namespaced por instância; resultado da avançada renderiza na mesma lista (FR-08) |
| UX-07 | Média | Status da Operação | Feedback falso de PDF ("Comprovante gerado" sem geração) | Substituir por estado real de geração/descarga ou remover até existir endpoint |
| UX-08 | Média | Trilha de Eventos | Tela concha: H1 + exportar JSON; a linha de 5 eventos do inventário não está evidenciada | Implementar a timeline com eventos, timestamps, transições de status e motivo de rejeição |
| UX-09 | Média | Minhas Operações | Sem estado vazio (FR-09), sem prompt quando não há beneficiário selecionado (FR-12), sem ação "Ver trilha" por linha (FR-07) | Adicionar estados vazios, prompt de seleção e link "Ver trilha" em cada linha |
| UX-10 | Média | Payroll Hub (admin) | Cadastros de Convênios, Parcelas e Autorizações ausentes (spec §4.2); banner não dispensável DEV/MOCK ausente (FR-14) | Completar as 3 telas de CRUD e adicionar o banner fixo |
| UX-11 | Baixa | Todas (14) | Logo `CONSIGPORRT` (typo de marca) | Corrigir para `CONSIGPORT` |
| UX-12 | Baixa | Todas | Cantos arredondados (`rounded`/`rounded-full`, `borderRadius 0.25rem`) em desacordo com a regra 0px | Aplicar cantos vivos em botões, inputs, cards, modais e badges |
| UX-13 | Baixa | Design system | Tokens de superfície (`#101412`/`#0b0f0c`) divergem do brief (`#050806`/`#0A0F0C`); `SDD/DESIGN.md` é um terceiro sistema (Manrope, `#BAF336`) | Escolher um único design system; unificar tokens antes de implementar |
| UX-14 | Baixa | Todas | Sem variantes mobile/tablet (protótipo só desktop 2560px) | Produzir breakpoints 768/1024 px conforme a especificação do design system |
| UX-15 | Baixa | Todas | Scrollbars ocultas globalmente; foco-visible inconsistente; linhas do autocomplete sem `role`/`aria` | Restaurar scrollbars, padronizar anel de foco, adicionar `role="option"` e nomes acessíveis nas linhas |

---

## 7. Ajustes de UI prioritários (antes do desenvolvimento)

1. Remover valor hardcoded do input de busca; manter placeholder e cópia da spec (`Buscar beneficiário` / `Código, CPF ou nome`).
2. Seleção no typeahead → grava sessão e redireciona para `/autorizacao?beneficiary=<code>` (idempotente: não duplica entrada no histórico).
3. Checkbox de consentimento desmarcado por padrão na tela de autorização e no modal avançado.
4. Adicionar estados: vazio da busca, erro com retry, aviso de limite de 20 resultados, loading de polling.
5. Focus trap no modal avançado; retorno de foco ao fechar; IDs namespaced.
6. Corrigir logo (`CONSIGPORT`), aplicar cantos 0px, remover `rounded-full`, alinhar tokens de superfície (`#050806` canvas / `#0A0F0C` elevada) e decidir destino do `SDD/DESIGN.md` vs tokens do Stitch.
7. Alinhar slugs: `data-path="autorizar"` (Stitch) vs `/autorizacao` (router); adicionar rota `/busca`; definir se o simulador tem rota própria ou fica dentro de `/portabilidade`.
8. Payroll Hub: completar cadastros ausentes, adicionar banner DEV/MOCK não dispensável, garantir 404 em produção (`MOCK_PANEL_ENABLED=false`).

---

## 8. Próximos passos

1. Revisar este documento com o PO e o responsável pelo design (aprovação das telas já foi feita em 30/11/2026 para o projeto anterior; este protótipo é uma nova geração).
2. Ajustar o protótipo Stitch conforme os ajustes da seção 7.
3. Implementar rotas e frontend (`frontend/src/app/router.tsx`) com os mapeamentos da seção 5.
4. Cobrir a jornada sem login com testes e2e (Playwright em `frontend/e2e`): busca → autorização → agenda → portabilidade → status → auditoria → operações.
5. Validar o Payroll Hub em DEV (`payrollhub.dev.marcelinosandroni.com`) com os failure drills do release checklist (`branch-flow-environments.md` §6).

---

### Evidência de análise
Foram baixados e lidos o HTML de todas as 14 telas do projeto `7464737624277572032` via `mcp__stitch__download_file` (IDs de tela: `2a167988`, `80f4b936`, `162429b4`, `06271a7a`, `640f8f19`, `a18edd6b`, `03bd59e4`, `900d50ab`, `87346bcc`, `cc147b3b`, `0e00e8cb`, `f0b89688`, `13c70560`, `32f45672`) e comparados com as specs em `docs/spec/` e o router em `frontend/src/app/router.tsx`.
