# Fase 5 — Experiência de Produto (concluída)

- **Data de Conclusão:** 2026-12-01
- **Tag:** nasce com o `release-please` na promoção da fase
  (`main` → tag `v1.1.0`, changelog em pt-BR)
- **Objetivo:** tornar o ConsigPort um produto de verdade — design aprovado
  tela a tela, UX operável sem treino, despertar do Render tratado na
  interface, E2E completo e staging sob demanda.

---

## 1. Entregas

| Módulo | Entrega | Estado |
|---|---|---|
| Despertar | probe de saúde + banner `role=status` no shell; classificação awake/waking/down | ✅ |
| ETA aprendida | duração medida por wake em localStorage (últimos 5, chave versionada); média com clamp 15–90 s; barra de progresso recalibrada; fallback 60 s | ✅ |
| Casca navegável | fetch do servidor com fuse ~3 s (`readApi`); silêncio = casca + skeleton + ilha hidratante a cada 2 s; home 100% estática (provado por teste) | ✅ |
| Fila de reexecução | submit com backend dormindo entra em fila persistida e reexecuta UMA vez; falha definitiva volta ao formulário com a mensagem do servidor | ✅ |
| i18n | catálogo por namespace (`messages/<locale>/<feature>.ts`); namespace `wake` nos 3 idiomas | ✅ |
| Design | 7 telas geradas no Google Stitch e aprovadas tela a tela pelo responsável | ✅ |
| Home | porta única — UM CTA, 3 garantias em linguagem simples, zero métrica inventada | ✅ |
| Stepper | 4 etapas (autorizar → parcelas → conta → acompanhar), teclado, `ariaCurrent`, mobile | ✅ |
| Agenda | tabela do design aprovado: hairline, numéricos mono, chips de situação, total em destaque | ✅ |
| Portabilidade | resumo antes do envio, confirmação, idempotência em uma frase; 409/422/503 nomeados | ✅ |
| Operações | painel com steps derivados dos dados, "o que acontece agora", estado terminal com próximo passo | ✅ |
| Auditoria | trilha agrupada por etapa, rail hairline, ícone por evento, detalhe expansível, nota de imutabilidade | ✅ |
| E2E | 60 testes × 3 projetos (chromium/firefox/mobile-390px): 409, 422, 400, 404 ×3, teclado, idiomas, geometria mobile | ✅ |
| Staging | `render.staging.yaml` + `render-staging-up/down.sh` idempotentes; runbook do dono | ✅ |

## 2. Tasks

| ID | Entrega | Branch | PR | Estado |
|---|---|---|---|---|
| 5.1 | keep-warm desligado (job e script removidos) | — | — | `[x]` |
| 5.2 | estado de despertar no shell | `feat/051-wake-ux` | #87 | `[x]` |
| 5.3 | ETA aprendida + progresso | `feat/051-wake-ux` | #87 | `[x]` |
| 5.4 | casca navegável sem backend | `feat/051-wake-ux` | #87 | `[x]` |
| 5.5 | fila de reexecução pós-wake | `feat/051-wake-ux` | #87 | `[x]` |
| 5.6 | i18n por namespace | `feat/052-i18n-feature` | #84 | `[x]` |
| 5.7/5.8 | design Stitch aprovado (7 telas) | `feat/054` | #86 | `[x]` |
| 5.9/5.10 | home + stepper | `feat/055-home-stepper` | #93 | `[x]` |
| 5.11 | agenda (design aprovado) | `feat/056-agenda` | #92 | `[x]` |
| 5.12 | portabilidade | `feat/057-portabilidade` | #89 | `[x]` |
| 5.13/5.14 | operações + auditoria | `feat/058-operacoes-auditoria` | #88 | `[x]` |
| 5.15 | E2E completo (3 projetos) | `feat/054-e2e-complete` | #86 | `[x]` |
| 5.16 | staging sob demanda | `feat/053-staging` | #90 | `[x]` |
| campo | consentimento sobrevive ao cold start | `fix/authorization-replay-consent` | #95 | `[x]` |
| infra | CI: Firefox no E2E + retry do oasdiff | `chore/ci-e2e-browsers` | #91 | `[x]` |

## 3. Métricas de encerramento

- **Testes unit (frontend):** 314 passed
- **Testes E2E:** 60 passed (10 specs × 3 projetos)
- **Testes backend + mock:** 482 + 39 passed
- **CI:** 13 checks verdes por PR ao merge
- **Produção:** jornada completa provada no navegador contra
  `consigport.vercel.app` (autorizar → agenda → portabilidade → operação
  concluída → trilha de auditoria)
- **Correção de campo:** após cada cold start do Render, "Autorizar" +
  agenda voltam a funcionar sozinhos (o replay replica o consentimento na
  Central — PR #95)

## 4. Decisões que a fase consolida

1. **Sem keep-warm.** A cota free (750 h/instância/mês) fecha só porque o
   despertar é tratado como estado de UX de primeira classe.
2. **Um anunciante por estado.** `role=status` vive no banner do shell e na
   casca de despertar — nunca nas ilhas, para o leitor de tela não anunciar
   duas vezes.
3. **Uma doutrina de despertar.** Qualquer silêncio (timeout ou conexão
   recusada) renderiza a casca; só erro HTTP mapeado nomeia falha.
4. **Uma voz para a fila.** O aviso da fila fala com as chaves `wake.*` —
   uma história, uma cópia, em todos os idiomas.
5. **Zero dado inventado.** CIP/STR, hash e "ledger verificado" ficaram fora:
  a semente não os tem, e painel que não lê o banco é mentira.
