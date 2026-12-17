# Roteiro de apresentação — ConsigPort

> **Deck:** `docs/presentation/index.html` (34 slides, 1600×900)
> **Duração-alvo:** 22 min de fala + 8 min de perguntas
> **Versões:** completa (22 min) · enxuta (15 min) · estendida (35 min, com apêndice)
> **Autor na capa:** Marcelino Sandroni Dias — *Software & AI Engineer*

---

## 0. Análise do meio: por que HTML/CSS e não PowerPoint

| Critério | Deck HTML (este) | PowerPoint / Google Slides |
|---|---|---|
| Fidelidade visual | Usa **os mesmos tokens** do produto (`SDD/themes/matrix/tokens.css`). O deck é feito do design system, não uma imitação. | Fonte/token divergem; o dark-only vira "preto genérico". |
| Versionamento | Arquivo texto no repo: diff, review, histórico. | Binário opaco. |
| Offline | Fontes em base64, imagens locais. Abre sem internet. | Depende do app/conta. |
| Custo | Zero. | Zero, mas com conta e sincronização. |
| Risco | Abrir errado / fonte faltando. | Arquivo corrompido, versão trocada, animação quebrada. |
| Backup | `Cmd+P` → PDF de uma página por slide (CSS de impressão já embutido). | Exportar PDF manualmente. |

**Decisão:** HTML como principal, PDF como plano B (gerar na véspera). Motivo: em apresentação técnica, o visual é parte do argumento — "o deck usa os mesmos tokens do app" é uma frase que só é verdade em HTML.

**Como apresentar no Teams:**
1. Abra o `index.html` no **Chrome** (duplo clique resolve — as fontes são data URI, funcionam em `file://`).
2. `F` = tela cheia. `N` = notas do apresentador (este roteiro, por slide).
3. No Teams: **Compartilhar → Janela** (não a tela inteira) — assim as notas aparecem só para você se compartilhar a janela do Teams/outra tela; se compartilhar a **guia**, ninguém vê as notas.
4. Teste antes: `→` três vezes, `N`, `Esc`, clique numa screenshot (abre a página inteira), `Esc` para voltar.

**Checklist 5 minutos antes:**
- [ ] Modo Não Perturbe ligado (macOS) e Teams silenciado.
- [ ] `docker compose ps` (se for demonstrar ao vivo) — 4 `healthy`.
- [ ] `consigport.marcelinosandroni.com` aberto numa guia: a primeira visita acorda o Render (pode levar até ~2 min).
- [ ] PDF de backup aberto em outra guia (`index.html` → `Cmd+P` → Salvar como PDF).
- [ ] Água. Você fala 22 minutos.

**Regra de ouro:** o deck tem 34 slides e 22 minutos. Você **não** apresenta o apêndice (31–34). Ele existe para pergunta.

---

## 1. Estrutura da fala (5 blocos)

| Bloco | Slides | Tempo | O que a plateia precisa concluir |
|---|---|---|---|
| **Abertura** — problema e tese | 01–04 | 3 min | "Seis dias é real, e o diferencial é o método." |
| **Método** — como a IA foi governada | 05–07 | 3 min | "Existe um sistema que impede a IA de improvisar." |
| **Arquitetura** — as decisões técnicas | 08–16 | 8 min | "Isso não é um CRUD: contrato, integridade, assincronismo, auditoria." |
| **Produto** — design e telas | 17–24 | 4 min | "A IA desenhou, eu reprovei o que era invenção, e o que ficou está no ar." |
| **Prova e honestidade** | 25–30 | 4 min | "Está medido, está entregue, e eu sei o que não está pronto." |

**Versão de 15 minutos:** mantenha 01–06, 08, 09, 12, 17–21, 24, 26–30. Corte 07, 10, 11, 13, 14, 15, 16, 22, 23, 25 (mencione em uma frase cada, se sobrar tempo).

**Versão de 35 minutos:** tudo acima + demonstração ao vivo com o apêndice A (slides 31–32), no lugar dos slides 22–23.

**Apêndice (não falado):** 31 rodar com/sem Docker + testes Java · 32 front, testes, Swagger e domínios · 33 ADRs · 34 dívidas.

---

## 2. Roteiro slide a slide

> Formato: **objetivo** → **fala** (quase literal, ajuste ao seu jeito) → **ação/gesto** → **transição**.
> ⏱ = tempo alvo. Não fale além: o cronômetro é o inimigo silencioso.

### 01 · Capa — ⏱ 30 s
**Objetivo:** ancorar o número que gera curiosidade (três dias de execução) e a tese (método, não mágica).

**Fala:**
> "Três dias de execução. É o intervalo de trabalho efetivo entre o primeiro commit e a tag v1.1.0 em produção — 26 de novembro a 1º de dezembro, seis dias de calendário. 55 mil linhas, 70 tarefas, nenhum token pago. O que eu quero mostrar não é a velocidade: é o que foi preciso construir para que a IA produzisse código que passa em 13 portões a cada PR — e onde ela errou."

**Ação:** sem gesto. Deixe o número "três dias" respirar 2 segundos antes de continuar.

**Transição:** "Antes do método, o problema."

---

### 02 · O domínio — ⏱ 60 s
**Objetivo:** a plateia entende o negócio sem jargão.

**Fala:**
> "ConsigPort é o credor cessionário: o beneficiário tem parcelas de convênio descontadas em folha, e a plataforma leva essas parcelas para outra instituição. Quatro passos: autorizar o acesso — o opt-in —, consultar a agenda de parcelas futuras, solicitar a portabilidade e acompanhar até a Central confirmar. E o detalhe que define a arquitetura inteira: **o sistema que decide é de terceiros**. Contrato em português, respostas assíncronas, e uma regra de negócio dura — sem consentimento, a agenda é 403."

**Ação:** percorra os quatro nós com o dedo/cursor, de cima para baixo.

**Transição:** "Seis restrições saem desse desenho."

---

### 03 · As seis restrições — ⏱ 50 s
**Objetivo:** mostrar que o problema é de engenharia, não de tela.

**Fala:**
> "Cada uma dessas seis paga uma conta diferente. Contrato assíncrono: 202 e 204 com Retry-After — quem assume resposta síncrona quebra na primeira operação. HMAC canônico: assina método, path, timestamp e hash do corpo; relógio fora de cinco minutos é 401. Idempotência: a chave vai no header e a constraint está no banco — repetir não pode virar duas operações. Trilha imutável: não é log, é trigger que recusa UPDATE e DELETE. Três idiomas com dois vocabulários: domínio em inglês, terceiro em português. E a última, que não estava no edital: **a infraestrutura dorme**. Plano free, a API acorda em 118 segundos."

**Ação:** leia só os títulos; o corpo é para quem quiser ler depois.

**Transição:** "Com essas restrições, a primeira decisão não foi técnica."

---

### 04 · A decisão — ⏱ 45 s
**Objetivo:** instalar a tese. Tudo o que vem depois é consequência desta escolha.

**Fala:**
> "A decisão não foi 'usar IA'. Foi escolher um método em que a IA **não pode** improvisar: especificação antes do código, tarefa de até uma hora, e a saída real dos testes colada ao fim. Três regras. E uma escolha que parece econômica e é de engenharia de processo: custo zero de token. Porque um ciclo que exige colar evidência a cada tarefa morre no primeiro modelo caro — o passo mais importante é sempre o primeiro a ser abandonado."

**Ação:** pause na citação (Playfair, itálico). É o slide mais "de opinião" da abertura.

**Transição:** "Esse método tem um nome no repositório: AI harness."

---

### 05 · O AI harness — ⏱ 70 s
**Objetivo:** a plateia entende que existe governança real, não "prompt esperto".

**Fala:**
> "Contexto em camadas: tier 1 é sempre carregado — regras, domínio, stack. Tier 2 é por tarefa: o plano, a arquitetura, o desafio técnico. Tier 3 é por stack. O agente lê nesta ordem e para no tier que a tarefa exige. Menos contexto irrelevante significa menos invenção e menos token. E cinco regras que ele não fura: uma tarefa em voo — o plano tem exatamente um item aberto; branch só na develop, main é decisão humana; commit com trailer de atribuição, dizendo qual harness e qual modelo escreveu; diário de IA obrigatório com numeração contínua; e fronteira arquitetural que é teste, não convenção. O detalhe que faz funcionar: **o log é auditável**. Hoje eu abro o repositório e digo qual modelo escreveu cada um dos 323 commits."

**Ação:** mostre os três tiers com o dedo; depois a lista de regras.

**Pergunta provável:** "por que não usar um único agente?" → "Porque o harness é o que garante que trocar de modelo não muda o resultado. Troquei três vezes."

---

### 06 · O ciclo de uma tarefa — ⏱ 60 s
**Objetivo:** mostrar o loop concreto, repetido 70 vezes.

**Fala:**
> "O ciclo tem oito passos e um deles é o que separa código plausível de código que funciona: o RED. A IA foi obrigada a escrever o teste que falha antes de escrever o código. Depois: evidência — a saída real colada no diário —, PR, 13 checks, merge em develop. Nada de 'passou na minha máquina'. E o que mata o ciclo é sempre a mesma coisa: tarefa grande. Quando passa de cinco arquivos, o modelo perde o fio e a revisão custa mais do que escrever."

**Ação:** percorra os oito nós da esquerda para a direita.

---

### 07 · Governança executável — ⏱ 45 s
**Objetivo:** a frase mais reutilizável da apresentação.

**Fala:**
> "Documento não é lei. Teste é. Cada regra do projeto tem um script que a fiscaliza: check-specs impede duas tarefas em voo; check-docs impede link quebrado em 86 documentos; check-theme-tokens impede o design system de virar cópia divergente; check-ai-log impede PR de código sem sessão registrada; ArchUnit impede o domínio de importar Spring; oasdiff impede breaking change silencioso. A IA é ótima em obedecer a um portão e péssima em lembrar de uma convenção. Então tudo o que importa virou portão."

**Ação:** leia só a coluna da esquerda; deixe a direita para quem quiser detalhe.

---

### 08 · Stack e topologia — ⏱ 40 s
**Objetivo:** orientar a plateia no desenho antes da arquitetura.

**Fala:**
> "Quatro serviços, um comando, quatro healthchecks. Front em React 19 com RSC na própria Vite, sem Next. Backend Java 21 com Spring Boot 3.5 — hexagonal, DDD, e o único que fala com a Central. Um mock da Central em memória, fiel ao contrato do edital. E PostgreSQL 16 com Flyway. O mock não é atalho: é entrega. Ele é determinístico — fixtures, caos por sufixo de beneficiário, reset por endpoint. Sem ele, não existe desenvolvimento possível, porque o terceiro não está disponível."

---

### 09 · Hexagonal + DDD — ⏱ 60 s
**Objetivo:** provar que a arquitetura é fiscalizada, não desenhada no slide.

**Fala:**
> "Cinco camadas. Adaptadores de entrada, aplicação, domínio, adaptadores de saída e um composition root. Quatro contextos com invariantes explícitas: autorização única por par beneficiário-convênio; agenda só com parcelas abertas; operação com pelo menos uma parcela, todas do mesmo dono e total igual à soma; e evento append-only. Duas escolhas que custam caro e eu faria de novo: sem Lombok e sem MapStruct. A IA escreve mais linhas e eu leio todas — em troca, o domínio é Java puro, testável sem framework. E a fronteira não é convenção: o ArchUnit reprova o build se domain importar Spring."

**Ação:** percorra as camadas de cima para baixo; destaque a banda do domínio (verde).

---

### 10 · ACL — ⏱ 50 s
**Objetivo:** a decisão mais subestimada do projeto.

**Fala:**
> "O vocabulário do outro lado morre na porta. A Central fala português, com nomes próprios e códigos de rejeição próprios. Se esse vocabulário entra no domínio, ele vira o domínio. A camada anticorrupção traduz em um ponto único — é o único lugar do repositório onde MARGEM_CONSIGNADA_INSUFICIENTE existe. E o detalhe que salva: motivo de rejeição desconhecido não derruba a operação, vira UNMAPPED_REJECTION. A UI mostra 'rejeitada', a trilha guarda o payload bruto, e o operador investiga sem adivinhar."

**Ação:** leia 4 linhas da tabela, não as oito.

---

### 11 · Contrato primeiro — ⏱ 45 s
**Objetivo:** explicar como três "times" (dois agentes e você) mexem em paralelo.

**Fala:**
> "O contrato é o único lugar onde front, back e terceiro concordam. Dois contratos e um vetor, versionados no repositório: a API pública, a API da Central, e o vetor HMAC que prova a criptografia. Os tipos do front são gerados do YAML — se o contrato muda, o typecheck quebra, em vez de quebrar em produção. E o CI compara o springdoc com o YAML: a API não pode entregar o que o contrato não declara. Quatro portões: Spectral, oasdiff contra a main, Schemathesis com 94 casos de propriedade, e o snapshot publicado. E a dívida: o contrato ainda é mais frouxo que a API em três respostas. Está no backlog, com o motivo."

---

### 12 · Assincronismo — ⏱ 70 s
**O slide que ganha a apresentação técnica.** Se o tempo estiver curto, é este que você protege.

**Fala:**
> "A operação não termina dentro da requisição. Ela nasce CREATED, a Central responde 202 com protocolo, e ela passa a ter vida própria: PENDING, consultada por polling, até CONFIRMED e COMPLETED — ou REJECTED, que é terminal. São 12 transições declaradas em tabela. Nenhuma transição fora da tabela é aceita, e toda transição grava evento. Por que polling e não webhook? Porque o edital define 204 com Retry-After. Honrar isso é mais barato e mais robusto que inventar callback: o horário do próximo poll vem do outro lado. O worker roda a cada dois segundos, em lote de 20, com três tentativas, circuit breaker e backoff de 60 segundos. E a dívida honesta: ele não escala horizontalmente — 20 operações a cada 2 segundos contra 16 criações por segundo no teste de carga. Falta lock distribuído."

**Ação:** mostre as três linhas de estados; depois a tabela de decisões.

---

### 13 · Integridade — ⏱ 50 s
**Objetivo:** explicar HMAC e idempotência sem perder a plateia.

**Fala:**
> "Assinatura canônica: método, path, timestamp e o hash do corpo. Assinar só o corpo deixaria passar um request trocado de rota; assinar método e timestamp fecha isso. Janela de cinco minutos; o vetor está no repositório e é reproduzido byte a byte no backend e no mock — se as duas implementações divergirem, o build quebra. Do outro lado, o duplo clique: a chave é gerada no navegador, mas a garantia é do banco — constraint única. Aplicação não garante nada sob concorrência. Replay devolve o mesmo 202 com Idempotent-Replay; payload diferente com a mesma chave é 409 nomeado."

---

### 14 · Trilha imutável — ⏱ 45 s
**Fala:**
> "A trilha não é log. É constraint. Um trigger no PostgreSQL recusa UPDATE e DELETE — de qualquer cliente, de qualquer pessoa, de qualquer agente. É a diferença entre 'combinado que ninguém altera' e 'impossível alterar'. Oito tipos de evento, um por transição, e três colunas que importam: a transição de/para, o detalhe legível e o payload bruto da Central em JSONB, sem tradução. Se a auditoria pode ser reescrita, ela não é auditoria — é opinião."

---

### 15 · Frontend sem Next — ⏱ 50 s
**Fala:**
> "O front é React 19 com Server Components na Vite, sem Next. E não é moda: o dado é transacional, então não existe cache de página que faça sentido. Com RSC na Vite eu tenho streaming, hidratação seletiva e controle do build, sem ISR e sem framework decidindo cache por mim. Servidor por padrão; 'use client' só nas ilhas — seleção de parcelas, formulário e polling. Sem Redux, sem Zustand, sem Axios: o estado vem do contrato. E um detalhe de produto: um fusível de três segundos. Se a API está fria, a tela renderiza a casca com skeleton e avisa, em vez de travar."

---

### 16 · Design system — ⏱ 45 s
**Fala:**
> "Um sistema de design com uma regra desconfortável, que está escrita: o lime só existe quando faz trabalho. Enfeite com lime é falha. Superfícies dão profundidade; cores dão significado — ação, sucesso, taxonomia, falha, uma por tela. Três famílias, três funções: Manrope para estrutura, JetBrains Mono para instrumentação, Playfair para voz editorial, com parcimônia. E responsivo com prova: três larguras, seis asserções no Playwright — sem overflow, alvo de 44 pixels, piso de 13. Este deck usa os mesmos tokens do produto."

**Ação:** mostre os swatches. Pausa curta aqui rende bem.

---

### 17 · Stitch — ⏱ 70 s
**O momento "uau" honesto.** Não pule: é a slide que gera confiança.

**Fala:**
> "O design também foi gerado por IA. Sete telas no Google Stitch, com design system próprio, aprovadas uma a uma. Depois mais dez telas do app: busca de beneficiário, simulador, atendimento. A primeira geração veio linda — e cheia de dado que o sistema não tem: INSS, CIP/STR, hash SHA-256 no rodapé, CET de 18,4%, margem consignável, protocolo STR-2024-X11. Dado regulatório plausível e inexistente. A decisão foi reprovar a arte, não implementar a mentira. Daí nasceu a lei do projeto: zero dado inventado. A UI só mostra o que a API prova — painel que não lê o banco é uma mentira com sinal de porcentagem. E o efeito colateral foi bom: as telas reprovadas viraram requisito. O 'despertar', a 'ETA aprendida' e o skeleton saíram do desenho e entraram na engenharia."

**Ação:** clique na imagem da esquerda (abre a página inteira), `Esc`. Se quiser, aproxime num detalhe: o rodapé com hash.

---

### 18–24 · As sete telas — ⏱ ~25 s cada (3 min no total)
**Objetivo:** mostrar que o design aprovado virou produto, e que cada tela tem uma decisão de engenharia atrás.

**Regra de ritmo:** para cada tela, **uma frase de produto + uma frase de engenharia**. Não leia os bullets.

| # | Fala de produto | Fala de engenharia |
|---|---|---|
| 18 Home | "Uma porta, um verbo. A versão anterior tinha quatro CTAs — nenhum era o principal." | "A home é 100% estática e existe teste que prova: abre mesmo com a API dormindo." |
| 19 Autorizar | "Dois campos, e a regra escrita na tela: nenhuma consulta antes do consentimento." | "Autorizar de novo devolve 200 'já estava registrado' — idempotência no consentimento." |
| 20 Agenda | "Dado denso tratado como cidadão de primeira classe: a inelegível aparece, desabilitada, com o motivo." | "Sem opt-in, a API devolve 403 e a tela oferece o atalho para autorizar." |
| 21 Portabilidade | "Resumo antes do envio — e a chave de idempotência visível, para o operador entender por que pode tentar de novo." | "O 202 volta antes da confirmação; a tela entrega protocolo e leva para o acompanhamento." |
| 22 Operações | "A espera é um estado de produto, não um spinner: a tela muda sozinha." | "Polling de 2 s honrando o Retry-After, parando no estado terminal; conta e evento na mesma transação." |
| 23 Auditoria | "Isso não é tela de debug, é tela de operação — suporte de nível 3 vive disso." | "Lida no servidor, sem endpoint de escrita; o trigger do banco recusa qualquer mutação." |
| 24 Despertar | "O plano free virou requisito de UX, não desculpa: silêncio não é erro." | "502/503 sem payload do contrato = acordando; ETA é a média dos 5 últimos despertares, entre 15 e 90 s." |

**Se o tempo estiver apertado:** corte 19, 21 e 23; mantenha 18, 20, 22, 24.

---

### 25 · Qualidade — ⏱ 50 s
**Fala:**
> "Nenhum número aqui foi digitado à mão no README. 521 testes de backend e mock, 316 de frontend, 60 testes de ponta a ponta em três navegadores, 98% de cobertura no núcleo com portão em 80%. Contrato estático e dinâmico: Spectral, oasdiff e Schemathesis com 94 casos. Carga com k6, p95 abaixo de 800 milissegundos. Segurança com Gitleaks, Trivy e audit. E o teste que mais valeu: o ciclo de vida completo contra PostgreSQL real, incluindo o rollback da trilha. O que me dá sono não é ter teste — é ter teste que não prova nada. Cada linha desta tabela roda no PR ou no nightly."

---

### 26 · Entrega — ⏱ 45 s
**Fala:**
> "Do commit à produção sem ninguém digitando comando no servidor. PR, 13 checks, release-please cria tag e changelog, imagens vão por digest para o GHCR, Render e Vercel sobem, e um smoke público roda depois do deploy. Toda noite, o mesmo smoke roda de novo: a vigilância avisa antes do avaliador — e foi ela que achou os 13 CVEs. Produção exige aprovação humana no ambiente; a IA não promove sozinha. E uma lição que quase derrubou o staging: o Supabase entrega conexão IPv6-only e o Render não tem egresso IPv6 — o boot morria com connection refused. Diagnóstico por getaddrinfo, não por tentativa e erro. Virou pooler IPv4."

---

### 27 · O que a IA errou — ⏱ 60 s
**Objetivo:** credibilidade. Não leia a tabela.

**Fala:**
> "Cinco erros. Escolho dois. O primeiro: o nightly rodou pela primeira vez e reprovou o próprio build — 13 vulnerabilidades, 7 críticas, todas no jar, geridas pelo BOM do Spring. Onze fechadas com override cirúrgico de versão; duas só têm cura no Spring 7, então viraram tarefa de migração e entraram no ignore com razão e data de reavaliação. O segundo é o meu favorito: a API levou 118 segundos para acordar num cold start, o Render respondeu 502 com uma página HTML, e a tela nomeou isso como 'algo quebrou do nosso lado'. O sistema estava certo em esperar e errado em desistir. Hoje, resposta sem payload do contrato é silêncio — a casca aparece, o aviso aparece, e a ilha continua perguntando. O padrão dos cinco: **a IA não mente de propósito. Ela preenche lacuna.** A resposta é sempre fechar a lacuna com spec, teste ou dado real."

---

### 28 · Trajetória — ⏱ 40 s
**Fala:**
> "Três dias de execução, seis fases, seis tags. Fundação, mock da Central, backend, frontend, qualidade e produto — cada uma terminou em release, e toda release passou pelo mesmo portão. 323 commits, 83 pull requests, 86 sessões de IA registradas, 55 mil linhas. E não é velocidade de digitação: é velocidade de decisão. Depois da v1.1.0 o projeto seguiu: specs do app — busca de beneficiário, simulador, atendimento — e reestruturação dos módulos, já nesta semana."

---

### 29 · Lições — ⏱ 40 s
**Fala:**
> "Cinco regras que eu aplicaria de novo amanhã. O método é o produto; o modelo é commodity — troquei de modelo três vezes e o harness não mudou uma linha. Portão automatizado vale mais que instrução no prompt: regra que depende de disciplina humana falha na sexta-feira. Tarefa pequena é o único controle de qualidade que escala — grande, ninguém revisa. A IA preenche lacuna com invenção: feche a lacuna com spec, ou com dado real, não com confiança. E humano onde dói: risco de produção, contrato e promoção de release. Se a IA escreve o código, o que sobra para o engenheiro? Especificar, decidir e provar. É mais difícil do que digitar — e é por isso que funciona."

---

### 30 · Fechamento — ⏱ 30 s
**Fala:**
> "Três dias, 70 tarefas, zero token pago. O que está no ar não é uma demo de IA: é uma plataforma com contrato, auditoria imutável e 13 portões por PR. A IA foi o teclado — o método foi a mão. Os links estão na tela: repositório, produção e a API pública. Obrigado. Perguntas?"

**Ação:** pare de falar. Não preencha o silêncio.

---

## 3. Perguntas prováveis (e respostas curtas)

**1. "Três dias é realista ou é cherry-picking?"**
> São três dias de execução em seis de calendário — e é condicional: com spec pronta. As 70 tarefas estavam fatiadas antes de começar; o que a IA acelerou foi a execução, não a decisão. Sem spec, o mesmo escopo levaria semanas — e provavelmente erraria mais.

**2. "E quando o modelo erra?"**
> Erra. Está na slide 27. O sistema trata erro de duas formas: portão que pega (teste, ArchUnit, nightly) e dívida declarada quando não há cura barata (as duas CVEs do Spring). O que não existe é erro silencioso.

**3. "Como você garante que o código gerado é seguro?"**
> Não garanto por leitura: garanto por portão. Gitleaks no diff, Trivy na imagem, audit nas dependências, HMAC com vetor compartilhado e trilha append-only no banco. E o segredo nunca entra no repo: variável de ambiente, e credencial de homologação é destruída no fim do ciclo.

**4. "Por que não Next.js?"**
> Porque o dado é transacional. Next traz cache implícito e ISR que eu não quero — e eu queria controle do build. RSC na Vite dá streaming e hidratação seletiva sem o framework decidir política de cache por mim.

**5. "Por que polling e não webhook?"**
> Porque o contrato do terceiro define 204 com Retry-After. Inventar callback seria criar uma integração que o outro lado não tem. O `next_poll_at` vem do header dele — o polling é a implementação fiel do contrato, não uma limitação.

**6. "Isso escala?"**
> A API, sim: é stateless, o teste de carga mostra p95 abaixo de 800 ms com 50 VUs. O worker não — e isso está declarado: 20 operações a cada 2 s, sem lock distribuído. É o primeiro item depois do MVP.

**7. "Quanto custou?"**
> Tokens: zero — quatro modelos, todos em camada gratuita ou trial. Infra: Render e Vercel no plano free. O custo real foi tempo de revisão e de especificação, e isso não é acidente: é o investimento que faz o resto funcionar.

**8. "Qual foi a parte mais difícil?"**
> Não foi código: foi o assincronismo e o despertar. Assincronismo porque exige máquina de estados explícita e idempotência de verdade. O despertar porque o plano free transforma indisponibilidade em estado de produto — e a maioria dos sistemas trata isso como erro.

**9. "O design system foi feito por IA?"**
> Gerado por IA, aprovado por mim, token a token. E a regra que ficou é a mais dura do projeto: zero dado inventado. A IA desenha muito bem; ela inventa dado regulatório com a mesma competência. Quem separa as duas coisas é o humano.

**10. "O que você faria diferente?"**
> Três coisas: Spotless desde o dia 1 (o portão existia, o plugin não), declarar todas as respostas no contrato na primeira versão, e lock distribuído no worker antes de comemorar o k6.

---

## 4. O que não dizer

- **Nada sobre empregador, cliente ou contexto corporativo.** A apresentação é sobre o projeto e a engenharia. A capa diz *Software & AI Engineer* e nada mais — mantenha assim em qualquer resposta.
- Não prometa o que não está no ar: busca de beneficiário, simulador e chat de atendimento estão **especificados**, não implementados. Se perguntarem, diga "está especificado, com critério de aceite; é o próximo ciclo".
- Não diga "100% autônomo". Diga "orientado por IA, com revisão humana onde o risco mora". A diferença é o que sustenta a credibilidade.
- Não cite números que não estão no deck. Se não lembrar, diga "está no repositório, te mando o link".

---

## 5. Depois da apresentação

1. `Cmd+P` no deck → **Salvar como PDF** (uma página por slide) e anexar na conversa/thread.
2. Link do repositório e da produção no chat, não na fala.
3. Se pedirem para ver rodando: slides 31–32 têm os comandos. Docker: `docker compose up -d --build --wait`. Sem Docker: só o banco no compose e `./mvnw -pl backend spring-boot:run`. Testes: `./mvnw -B verify` (Java) e `pnpm --prefix frontend test:unit` (front). Swagger: `localhost:8080/swagger-ui.html`. Produção: `consigport.marcelinosandroni.com`.
