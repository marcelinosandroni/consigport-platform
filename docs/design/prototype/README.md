# Protótipo navegável — ConsigPort + Payroll Hub

Dois produtos, um design system. Este diretório é a fonte de verdade da **v2 do protótipo**:
mesmos tokens do código (`SDD/themes/matrix/tokens.css`), mesma cópia pt-BR, fluxo clicável de ponta a ponta.

## Rodar

```bash
cd docs/design/prototype
python3 -m http.server 8877
# abrir http://127.0.0.1:8877
```

O `index.html` é o portal: lista os dois produtos na ordem e explica como percorrer.

## Por que dois produtos

| Produto | Público | Entrada | Deploy |
|---|---|---|---|
| **ConsigPort** | titular do convênio (sem login) | `consigport/index.html` (apresentação) → `busca.html` (sistema) | `frontend/` |
| **Payroll Hub** | operador da Central simulada | `payroll-hub/dashboard.html` | `central-convenios-mock-web/` |

A separação segue a fronteira do código (dois apps, duas portas, dois domínios em DEV). O que
muda nesta v2 é que a **apresentação do ConsigPort está separada do sistema**: a landing vende o
produto e tem um CTA único ("Entrar no sistema"); o sistema começa na busca e usa stepper próprio.

## Estrutura

```
prototype/
├── index.html              # portal com a ordem das telas
├── build.py                # gera tudo (fonte: screens_cp.py + screens_ph.py)
├── screens_cp.py           # 10 telas do ConsigPort
├── screens_ph.py           # 7 telas do Payroll Hub
├── assets/css/app.css      # design system (tokens do repo)
├── assets/js/proto.js      # interações de demonstração
├── consigport/             # gerado
└── payroll-hub/            # gerado
```

Editar as telas = editar `screens_*.py` (ou o CSS) e rodar `python3 build.py`. Nunca editar o HTML gerado.

## ConsigPort — ordem e estados

| # | Arquivo | Papel | Estados demonstrados |
|---|---|---|---|
| — | `index.html` | apresentação (landing) | hero, 3 passos, garantias, faixa do Payroll Hub |
| 1 | `busca.html` | entrada do sistema | vazio, <2 caracteres, 4 resultados, nenhum resultado, modal avançada |
| 2 | `autorizar.html` | opt-in | CTA bloqueado até marcar o consentimento (LGPD) |
| 3 | `agenda.html` | seleção de parcelas | elegível / não elegível, total dinâmico |
| 3b | `simulador.html` | economia | slider de parcelas recalculando economia |
| 4 | `portabilidade.html` | envio | chave de idempotência, conta de recebimento |
| 5 | `status.html` | acompanhamento | `?state=` pendente · concluída · rejeitada · 403 · 503 |
| → | `auditoria.html` | trilha | timeline com sequência e hash |
| → | `minhas-operacoes.html` | histórico | tabela + estado vazio |
| → | `atendimento.html` | suporte | painel com atalhos |

## Payroll Hub — ordem

`dashboard.html` → `beneficiarios.html` → `convenios.html` → `parcelas.html` →
`autorizacoes.html` → `chaos.html` → `log.html`

## Verificação executada

- 18 páginas, 0 erro de estrutura HTML, 0 link interno quebrado.
- Sem overflow horizontal em 390 px, 768 px e 1440 px (medido via CDP).
- Fluxo clicado no navegador: busca → autorizar → agenda → simulador → portabilidade → status.
- Cinco estados de status respondendo; toggles de caos e pausa do stream funcionando.
- Contraste: corpo `#E1E2EA` sobre `#0A0D12` = 14,4:1; secundário `#94A3B8` = 7,6:1; muted `#7C8BA1` = 4,9:1.

## O que ainda depende do Stitch

O Stitch exige API key (`https://stitch.googleapis.com/mcp`). Com ela, as telas deste protótipo
entram nos projetos 17292363377025621223 (ConsigPort) e 7464737624277572032 (Payroll Hub) via
`generate_screen_from_text` / `edit_screens`, na ordem de `PROMPTS-STITCH.md`.

## Aplicado no código (frontend/)

O design v2 está no app de verdade, não só no protótipo:

| Peça | Onde | Prova |
|---|---|---|
| `StepIndicator` (primitivo do stepper) | `src/shared/ui/step-indicator.tsx` | 5 testes; `min-w-0` + `overflow-x-auto` para não estourar o mobile |
| `JourneyStepper` (ordem única, traduzida) | `src/shared/ui/journey-stepper.tsx` | namespace `journey` nos 3 idiomas |
| Stepper nas 5 telas do fluxo | `/busca` `/autorizacao` `/agenda` `/portabilidade` `/operacoes` | 1 stepper por tela (o interno de 4 passos do painel de status foi removido) |
| Navegação no modelo de jornada | `src/app/navigation.tsx` | 7 destinos → 2 (`Buscar`, `Minhas operações`); header 113px → 61px |
| Landing com vitrine da operação | `src/app/pages/home.tsx` | hero em 2 colunas (638/578px a 1440); bloco `data-demo` com os valores de referência |
| Linha do autocomplete | `src/features/search/ui/beneficiary-row.tsx` | avatar de iniciais, nome em sans, código + CPF mascarado em mono, convênio em chip |

Verificação: 532 testes / 73 arquivos verdes, `tsc --noEmit` limpo, eslint limpo nos arquivos tocados,
zero overflow horizontal a 390 px e 1440 px nas 8 rotas do fluxo.

Ainda não portado: o estado vazio de minhas operações já existe no código (só não tem a vitrine do
protótipo), e as variantes visuais de 403/503 na tela de status — o backend devolve os códigos e o
catálogo de erros cobre todos eles, mas a apresentação continua a do caminho feliz.
