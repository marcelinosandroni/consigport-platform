# Design gerado no Google Stitch — ConsigPort Matrix

> Telas geradas no Stitch (projeto `16830799009701615883`, design system
> `ConsigPort Matrix` = assets/8337255992909615938) e aprovadas pelo
> responsável em 30/11/2026. As tasks 5.9–5.14 implementam estas telas.

## Inventário

| Arquivo | Tela | O que a implementação deve reproduzir |
|---|---|---|
| `01-home.png` | Home | nav + chip de status, hero 64px, stepper de 4 etapas, 3 garantias, footer |
| `02-autorizar.png` | Autorizar | stepper 01 ATUAL, 2 campos (BENEFICIÁRIO/CONVÊNIO), estado de validação, botões |
| `03-agenda.png` | Agenda | tabela hairline 3 parcelas, chips ELEGÍVEL/NÃO ELEGÍVEL, resumo R$ 450,00 |
| `04-portabilidade.png` | Portabilidade | resumo da parcela, 4 campos, idempotência explicada, confirmação |
| `05-status.png` | Operações | chip EM ANDAMENTO, ciclo assíncrono em 3 passos, skeleton, ações |
| `06-auditoria.png` | Auditoria | timeline com 5 eventos e transições, nota de imutabilidade |
| `07-despertar.png` | Despertar | banner SERVIÇOS ACORDANDO, ETA aprendida, progresso, agenda em skeleton |
| `00-home-antes-da-edicao.png` | Home (v1) | primeira geração, antes da remoção dos blocos inventados — mantida como referência do que NÃO repetir |

## Regra de fidelidade (lei do projeto)

O layout, a hierarquia, os componentes, os tokens e os estados são aprovados.
**Dados regulatórios inventados pelo gerador** (INSS, CIP, BACEN, hashes,
taxas, timestamps falsos, chaves de consentimento falsas) **não existem no
sistema e não são implementados** — a UI só mostra o que a API prova. Um
painel que não lê o banco é uma mentira com sinal de porcentagem.
