# ConsigPort — desenho da arquitetura

Dois formatos, mesmo conteúdo: [`architecture.html`](./architecture.html) (apresentação, dark, self-contained)
e [`architecture.png`](./architecture.png) (para colar em slide). Abaixo, a versão Mermaid — esta renderiza
no GitHub e serve de fonte para qualquer ferramenta.

Fonte de verdade: [`../../SDD/ARCHITECTURE.md`](../../SDD/ARCHITECTURE.md) e o código.

```mermaid
flowchart LR
  subgraph CLIENTE["Navegador"]
    U["Titular do benefício<br/>sem login · sem cadastro"]
  end

  subgraph FRONT["frontend · :5173"]
    F1["React 19 + RSC (Vite)"]
    F2["jornada em 5 etapas<br/>stepper único · i18n pt/en/es"]
  end

  subgraph BACK["backend · :8080 · hexagonal"]
    direction TB
    A1["adapters/in — REST, validação"]
    A2["application — casos de uso"]
    A3["domain — 4 contextos, invariantes"]
    A4["adapters/out — JDBC · ACL Central"]
    A1 --> A2 --> A3
    A3 --> A4
  end

  DB[("PostgreSQL 16 · :5432<br/>authorizations (unique)<br/>portability_operations (idempotency_key)<br/>operation_events (append-only)")]

  subgraph CENTRAL["Central simulada · :8081"]
    C1["agenda · autorizações · operações<br/>verifica HMAC-SHA256"]
    C2["cenários de falha (chaos)<br/>painel do operador · :5174"]
  end

  CONTRACT["contracts/consigport-api.yaml"]
  CICD["CI/CD · Render + Vercel + GHCR<br/>gate de contrato · Schemathesis · Playwright · k6<br/>OWASP · Gitleaks · Trivy"]

  U --> F1
  F1 --- F2
  FRONT -- "HTTPS/JSON /api/v1" --> A1
  CONTRACT -.-> FRONT
  CONTRACT -.-> A1
  A4 --> DB
  A4 -- "HMAC-SHA256 · ±300 s" --> C1
  C1 -. "202 / 204 · Retry-After" .-> A4
  C2 --- C1
  BACK -.-> CICD
```

## Leitura em uma frase

O navegador fala só com o front; o front conhece só o contrato; o backend é o único que fala com a
Central, e sempre assinado; o banco guarda consentimento, operação e a trilha imutável — e a Central
simulada existe para provar o caminho triste sem tocar em produção.

## O que o desenho prova

| Elemento | Garantia que ele sustenta |
|---|---|
| `adapters/in → application → domain` | o domínio não conhece framework nem HTTP (testado por regra de dependência) |
| `adapters/out` com ACL | tradução PT ↔ EN fica na borda; o domínio não sabe que a Central fala outro idioma |
| Setas do front | o front não importa código do backend — só o contrato versionado |
| `unique (beneficiary, agreement)` | um consentimento por par; repetir devolve o existente |
| `idempotency_key` | reenvio não duplica a operação |
| `operation_events` append-only | a trilha recusa UPDATE e DELETE |
| Setas tracejadas | tudo que cruza a fronteira da Central é assinado (HMAC-SHA256, janela de ±300 s) |
| Central separada | o mock não compartilha banco nem domínio com o core |
