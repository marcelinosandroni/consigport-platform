# Pacote de prompts — Stitch (v2, dois produtos)

Ordem de geração, um prompt por tela. Cole o **bloco de design system** em cada prompt
(ou salve como `DESIGN.md` do projeto e use `context_paths`).

- **Projeto A — ConsigPort** `17292363377025621223` → telas 1–10 (apresentação + sistema).
- **Projeto B — Payroll Hub** `7464737624277572032` → telas 11–17 (console). Nenhuma tela da jornada aqui.

---

## Bloco de design system (obrigatório em todo prompt)

```
DESIGN SYSTEM — ConsigPort / Matrix v2 (dark only, sem modo claro)
Superfícies: base #0A0D12 · card #111319 · elevada #11151C · container #1D2025 · alta #272A30
Texto: primário #F4F1EA · corpo #E1E2EA · secundário #94A3B8 · muted #7C8BA1 (nunca #56657A: dá 3,3:1)
Bordas: hairline 1px #1E2633 · proeminente #2D384B
Accent: primário #BAF336 (só ação principal, estado ativo e foco) · secundário/mint #45DFA4 (sucesso, delta positivo) · erro #FFB4AB · aviso #FFD892
Tipografia: Manrope 400/600/800 no corpo e títulos; JetBrains Mono 11–13px, CAPS, +0.06em, para rótulos, códigos, protocolos, valores monetários e timestamps
Escala: display 56/800/60 -0.035em · h1 40/800/46 · h2 28/700/36 · h3 18/600/26 · corpo 15/400/24 · label 11/600 mono
Radius: 4px controle · 8px card · 12px painel · pill 9999px SÓ em badge de status
Espaço: grid 8pt; gutter 32px desktop, 16px mobile; largura máxima 1320px centralizada
Sem sombra pesada: hierarquia por camada de superfície e hairline. Glow só em foco/ativo (0 0 0 3px rgba(186,243,54,.16))
Acessibilidade: foco visível em todo elemento interativo, contraste AA, alvo de toque ≥44px no mobile, scrollbar visível
Proibido: texto CONSIGPORRT (é CONSIGPORT), Inter, verde #00FF66, #00E55B, #101412, #050806, cantos 0px, dado inventado não marcado
```

---

## Projeto A — ConsigPort (ordem no canvas, da esquerda para a direita)

### 1. Apresentação (landing pública) — `1440 desktop` + variante `390`

```
Landing pública do ConsigPort, produto de portabilidade de convênios consignados. Público dev-only
é o titular do benefício. Sem login, sem cadastro.

Header sticky: marca CONSIGPORT (mono, caixa 26px com borda #BAF336), âncoras "Como funciona",
"Segurança", "Para operadores", e à direita um botão ghost "Payroll Hub" + botão primário
"Entrar no sistema" (leva ao sistema, não a um formulário).

Hero em duas colunas: à esquerda eyebrow mono "PORTABILIDADE DE CONVÊNIOS CONSIGNADOS", h1 display
"Do consentimento à conclusão, sem papelada.", parágrafo de 2 linhas, dois CTAs ("Encontrar meu
benefício" primário, "Ver como funciona" secundário) e três micro-rótulos mono (SEM SENHA · SEM
CADASTRO · ACEITE DIGITAL). À direita, um card de operação real: protocolo PRT-…, badge CONCLUÍDA,
linhas parcela atual R$ 1.480,00 / nova R$ 1.137,20 / economia R$ 342,80 / CET 1,85% → 1,19%, conta
de recebimento, e uma faixa com a Idempotency-Key. Rodapé do card: "tela de demonstração".

Seção "Três etapas até a conclusão": 3 cards numerados 01 Autorizar, 02 Escolher parcelas,
03 Acompanhar. Seção de garantias: 4 cards (HMAC-SHA256, idempotência por constraint, trilha
append-only, protocolo imediato 202). Faixa final "Para operadores" com CTA "Abrir Payroll Hub".
Footer com marca, versão e link do protótipo.

Nada de gráfico decorativo, nada de depoimento falso, nenhum número sem origem declarada.
```

### 2. Busca de beneficiário (entrada do sistema)

```
Tela de entrada do sistema ConsigPort (não é a landing). Topbar do sistema com marca, navegação
BUSCAR · MINHAS OPERAÇÕES · ATENDIMENTO e, à direita, "Apresentação" (volta à landing) e
"Trocar beneficiário". Stepper horizontal no topo: 1 BUSCAR (atual) · 2 AUTORIZAR · 3 PARCELAS ·
4 ENVIAR · 5 ACOMPANHAR.

Conteúdo centralizado em 760px: eyebrow "JORNADA DO TITULAR", h1 "Encontre seu benefício",
subtítulo "Busque pelo código do beneficiário, CPF ou nome. Sem cadastro, sem senha."

Campo de busca único (input 44px, borda hairline, foco com anel #BAF336) com placeholder
"BEN-001, 123.456.789-00 ou Maria Aparecida" + botão primário PESQUISAR. Campo vazio por padrão —
nunca preenchido com dado fictício.

Dropdown de autocomplete aberto: 4 linhas com avatar de iniciais, nome, código mono, CPF mascarado
(•••.456.789-••) e badge do convênio (INSS, GOVERNO, INSS, FORÇAS ARMADAS). Linha 1 destacada com
borda e fundo rgba(186,243,54,.06). Rodapé do dropdown em mono: "↑↓ navegar · Enter selecionar ·
Esc fechar". Cada linha com role="option" e nome acessível.

Abaixo: texto de ajuda "Digite ao menos 2 caracteres", botão ghost "PESQUISA AVANÇADA" e um card
de fixtures de demonstração (BEN-001, BEN-REJ, BEN-MARGIN, BEN-TIMEOUT) marcado como dado de demo.
Mostrar também a variante do estado vazio ("Nenhum beneficiário encontrado para …") e do erro com
botão "Tentar de novo".
```

### 3. Autorizar convênio

```
Stepper: 1 BUSCAR concluída · 2 AUTORIZAR atual · 3 PARCELAS · 4 ENVIAR · 5 ACOMPANHAR.

h1 "Autorizar o convênio", subtítulo explicando que o consentimento libera a consulta da agenda e
pode ser revogado. Card com os dados da operação em duas colunas: beneficiário BEN-001 · Maria
Aparecida Santos, convênio AGR-001 · INSS, CPF mascarado, badge ELEGÍVEL (mint).

Bloco de termos em card com scroll (altura 180px) e, abaixo, um checkbox GRANDE e DESMARCADO por
padrão: "Li e autorizo a consulta da minha agenda de descontos (opt-in explícito)".

O botão primário "Autorizar e continuar →" aparece DESABILITADO (opacidade 45%, cursor not-allowed)
enquanto o checkbox não estiver marcado; ao marcar, ele ganha o verde #BAF336. Link ghost "Trocar
beneficiário" ao lado.

Coluna lateral: card "O que acontece agora" com 01 registro do consentimento, 02 consulta da agenda,
03 seleção das parcelas, e um banner mono "LGPD · consentimento registrado como evento imutável".
```

### 4. Agenda de descontos

```
Stepper: 1 e 2 concluídas · 3 PARCELAS atual · 4 ENVIAR · 5 ACOMPANHAR.
Cabeçalho: h1 "Agenda de descontos", subtítulo "Selecione as parcelas elegíveis. Só elas podem ser
portadas.", badge à direita "BEN-001 · AGR-001".

Layout 2 colunas (tabela + resumo). Tabela com checkbox na primeira coluna, colunas PARCELA
(mono PAR-001), VENCIMENTO, VALOR (mono R$ 375,00), SITUAÇÃO (badge ELEGÍVEL mint / NÃO ELEGÍVEL
neutro) e OBSERVAÇÃO. 5 linhas, sendo 1 não elegível com checkbox desabilitado. Linhas
selecionadas com fundo rgba(186,243,54,.06).

Coluna lateral: card com borda #BAF336 "Resumo da seleção", valor grande em mono (R$ 1.125,00),
"3 parcelas selecionadas", botão primário "Continuar →" (desabilitado com seleção vazia), link
ghost "Simular economia antes" e banner de regra: parcela acima de R$ 5.000,00 é recusada pela
Central no envio.
```

### 5. Simulador de economia

```
Stepper com 3 PARCELAS atual (simulação é sub-etapa de parcelas).
h1 "Simule sua economia" com subtítulo comparativo. Dois cards lado a lado: "Credor atual" (parcela
R$ 1.480,00, CET 1,85%, 48 meses, total R$ 71.040,00) e "Proposta ConsigPort" com borda #BAF336
(parcela R$ 1.137,20 em mint, CET 1,19%, 48 meses, total R$ 54.585,60).

Abaixo, card com slider nativo (range 1–48) "Parcelas a portar", contador "48 de 48 parcelas" e, à
direita, a economia total em número grande mint (R$ 16.454,40). Rodapé com "Economia mensal
estimada R$ 342,80" em mono.

Ações: botão primário "Continuar para portabilidade" e ghost "Alterar parcelas".
Todos os números alinhados com tabular-nums, sem gráfico decorativo.
```

### 6. Solicitar portabilidade

```
Stepper: 1–3 concluídas · 4 ENVIAR atual · 5 ACOMPANHAR.
h1 "Solicitar portabilidade", subtítulo "Confirme a conta de recebimento e envie. A Central confirma
em alguns segundos."

Card "Parcelas selecionadas" com 3 linhas mono (PAR-001 · AGR-001 …), total R$ 1.125,00/mês e link
"Alterar parcelas". Formulário "Conta de recebimento" em 3 colunas: banco (select), agência, conta
(inputs mono, máscara visível); campo "Credor cessionário" preenchido e read-only. Texto de ajuda:
a conta é atualizada pela Central só depois da confirmação.

Ações: primário "Enviar operação", ghost "Cancelar". Coluna lateral: card com a chave de
idempotência em mono e a nota "gerada a cada tentativa; reenviar não duplica", mais dois banners
(PROTOCOLO 202 imediato · INTEGRIDADE HMAC-SHA256 com janela de ±300 s).
```

### 7. Status da operação

```
Stepper: 1–4 concluídas · 5 ACOMPANHAR atual.
h1 "Status da operação" com protocolo em mono (PRT-20261207-0031) e badge de estado à direita.

Card principal com a mensagem de estado em uma linha, linha de meta ("polling a cada 2 s ·
Retry-After honrado"), e dois blocos que trocam: pendente (próxima consulta 2 s, tentativas 3 de 10)
e concluída (conta de recebimento atualizada, data de conclusão). Ações: primário "Ver trilha de
auditoria", secundário "Baixar comprovante", ghost "Minhas operações". Três cards de resumo embaixo:
parcelas (3 · R$ 1.125,00), economia mensal (R$ 342,80), idempotência.

Desenhe AS CINCO VARIAÇÕES como telas irmãs no canvas, uma por estado:
(a) EM ANDAMENTO badge aviso, (b) CONCLUÍDA badge mint, (c) REJEITADA badge erro com motivo
"parcela acima do limite de R$ 5.000,00" e nota de que nada foi movimentado, (d) 403 SEM AUTORIZAÇÃO
com CTA "Voltar para autorização", (e) 503 CENTRAL INDISPONÍVEL com nota de que a operação segue
registrada e o worker retoma com backoff.
```

### 8. Trilha de eventos (auditoria)

```
Sem stepper. h1 "Trilha de eventos" + protocolo mono à direita, botões "Exportar JSON" (secundário)
e "Voltar ao status" (ghost).

Timeline vertical com linha hairline e marcadores: 6 eventos, cada um com sequência (#1 …), hora,
nome técnico em mono (AUTHORIZATION_REGISTERED, AGENDA_QUERIED, OPERATION_CREATED,
CENTRAL_ACCEPTED, STATUS_PENDING, OPERATION_COMPLETED) e descrição de uma linha.

Coluna lateral: card "Integridade" com o hash do evento anterior em mono e a regra de que a tabela
recusa UPDATE e DELETE; card "Resumo" com eventos (6), duração (62 s) e estado final em badge mint.
```

### 9. Minhas operações

```
Sem stepper. h1 "Minhas operações", subtítulo "Todas as portabilidades deste beneficiário, com a
trilha de cada uma." Filtro de status (select) e badge do beneficiário.

Tabela com colunas PROTOCOLO (mono), DATA, PARCELAS, VALOR (mono), STATUS (badge mint/aviso/erro) e
ação "Ver trilha" por linha. 3 linhas: concluída, rejeitada, em andamento.

Abaixo, o estado vazio desenhado: card tracejado com título "Nenhuma operação por aqui", explicação
e CTA primário "Começar uma portabilidade".
```

### 10. Atendimento (suporte)

```
Sem stepper. h1 "Atendimento", subtítulo "Assistente do ConsigPort. Ele consulta o estado real da
operação — não inventa número."

Card de conversa com três mensagens (saudação citando o protocolo e a hora da conclusão, resposta do
titular "Quero o comprovante", resposta do assistente oferecendo abrir a trilha) e campo de envio
fixo no rodapé do card. Coluna lateral: card "Atalhos" com três botões secundários (status, trilha,
minhas operações) e banner "LIMITE · o assistente não altera operação: ele lê o estado e encaminha
para o humano".
```

---

## Projeto B — Payroll Hub (console; ordem no canvas)

> Remover do projeto B todas as telas da jornada do titular — elas passam a viver no projeto A.

### 11. Dashboard

```
Console Payroll Hub (Central de Convênios simulada). Sidebar fixa 240px com marca PAYROLL HUB,
rótulo mono "central de convênios · mock", navegação vertical (Dashboard ativo, Beneficiários,
Convênios, Parcelas, Autorizações, Simulação de falhas, Log de requisições) e banner fixo
"AMBIENTE DEV · MOCK. Não afeta produção."

Conteúdo: header "Dashboard" + subtítulo, badges "TELEMETRIA ATIVA" e "janela 30 min". Quatro KPI
cards: requisições hoje 1.284 (+12%), latência p50 42 ms (-4 ms), latência p95 118 ms (+6 ms), polls
ativos 7. Cada KPI com rótulo mono, número grande e delta mint/erro.

Gráfico de linha (SVG inline, 30 pontos, 1 min cada) com a nota "p95 sobre 1.284 requisições" —
percentil sempre com o n da amostra. Ao lado: card "Saúde dos serviços" (3/3, três linhas com badge
UP e latência) e card "Cenários ativos" com link para a simulação de falhas. Embaixo, faixa "Últimos
eventos · stream HTTP" com badge AO VIVO e 4 linhas mono (hora, método colorido, path, status
colorido por classe, tempo).
```

### 12. Beneficiários (CRUD)

```
Sidebar igual, item Beneficiários ativo. Header com subtítulo e ações "Resetar fixtures" (secundário)
e "+ Novo beneficiário" (primário).

Barra de busca por código/nome/CPF, contador "4 registros" e tabela: CÓDIGO (mono), NOME, CPF
mascarado, CONVÊNIO, SITUAÇÃO (badge) e AÇÕES com "Editar" e "Remover" em ghost.

Modal "Novo beneficiário" aberto sobre o conteúdo, com backdrop escuro: campos código, nome, CPF e
convênio (select) e rodapé Cancelar/Salvar.
```

### 13. Convênios (CRUD com guarda)

```
Sidebar com Convênios ativo. Tabela: CÓDIGO, NOME, CET, PRAZO, SITUAÇÃO (Ativo / Em revisão),
AÇÕES (Editar). 3 linhas. Banner de guarda: convênio com parcela vinculada não pode ser removido —
exige desvincular ou arquivar. Modal "Novo convênio" com código, nome, CET e teto de parcela.
```

### 14. Parcelas (CRUD com transição de status)

```
Sidebar com Parcelas ativo. Tabela: PARCELA (mono), CONVÊNIO (mono), VENCIMENTO, VALOR, STATUS
(ABERTA mint / FECHADA neutro) e ação por linha "Fechar"/"Reabrir". Banner de efeito: parcela
FECHADA não aparece como elegível na agenda do ConsigPort.
```

### 15. Autorizações (CRUD + revogação)

```
Sidebar com Autorizações ativo. Tabela: BENEFICIÁRIO (mono), CONVÊNIO (mono), REGISTRADA EM, STATUS
(Ativa / Revogada) e ação "Revogar". 3 linhas, uma revogada. Banner LGPD: a revogação é um evento novo
na trilha — o consentimento original nunca é apagado. Modal "Nova autorização" com beneficiário,
convênio e nota sobre assinatura HMAC.
```

### 16. Simulação de falhas (chaos)

```
Sidebar com Simulação de falhas ativo. Header com badge de cenários ativos e botão "Limpar todos".
Lista vertical de 5 cenários com switch à direita: latência artificial +2 s, erro 500 no envio, 204
eterno no polling, rejeição por margem, assinatura inválida. Cada item com título e uma linha
explicando o efeito no cliente.

Coluna lateral: card "Impacto" com endpoint afetado (/operacoes-portabilidade), operações em voo (3)
e expiração; banner PRODUÇÃO explicando que com MOCK_PANEL_ENABLED=false o painel responde 404; botão
"Ver o efeito no log".
```

### 17. Log de requisições

```
Sidebar com Log de requisições ativo. Header com badge AO VIVO e botão "Pausar stream". Barra de
filtros: método, status (2xx/4xx/5xx), path e contador "100 últimos".

Lista monoespaçada com cabeçalho (HORA, MÉTODO, PATH, STATUS, TEMPO) e 7 linhas; método GET em mint e
POST em verde-limão, status colorido por classe (2xx mint, 4xx aviso, 5xx erro). Rodapé explicando que
a retenção é em memória e reiniciar zera.
```

---

## Regras de geração

1. Gere na ordem acima; cada tela nova entra à direita da anterior no canvas.
2. Desktop 1440 para o ConsigPort, 1440 para o console; gere a variante 390 apenas da landing, da
   busca, da agenda e do status.
3. Nunca aceite dado inventado sem o rótulo "dado de demonstração".
4. Ao final, aplique o design system como `DESIGN.md` do projeto para as próximas edições herdarem os tokens.
