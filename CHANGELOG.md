# Changelog

## [1.0.0](https://github.com/marcelinosandroni/consigport-platform/compare/v0.4.0...v1.0.0) (2026-11-29)

Primeira release estável do ConsigPort: as cinco fases do roadmap entregues — 54
tasks, o núcleo hexagonal, a Central simulada, a interface React RSC e, nesta
release, a prova do sistema no CI/CD e a vitrine do repositório.

### Testes

* **quality:** exercitar a API em execução contra o contrato com Schemathesis — 94 casos, qualquer resposta fora do contrato reprova o job ([#72](https://github.com/marcelinosandroni/consigport-platform/issues/72))
* **quality:** dirigir a interface contra a stack completa com Playwright — caminho feliz, rejeição e idempotência, com relatório, traces e vídeos ([#73](https://github.com/marcelinosandroni/consigport-platform/issues/73))
* **quality:** medir a jornada real sob carga com k6 — smoke de 5 VUs no PR, load de 50 VUs no nightly e na release, com os thresholds do ADR-0006 ([#74](https://github.com/marcelinosandroni/consigport-platform/issues/74))

### Integração contínua

* **quality:** armar os gates de contrato — Spectral, `oasdiff` contra `main`, snapshot do springdoc comparado ao contrato versionado ([#70](https://github.com/marcelinosandroni/consigport-platform/issues/70))
* **quality:** bloquear segredo e vulnerabilidade conhecida — Gitleaks no diff, `npm audit`, Trivy, OWASP Dependency-Check e Dependabot semanal ([#75](https://github.com/marcelinosandroni/consigport-platform/issues/75))
* **release:** promover a release até a produção — tag → imagens por digest no GHCR → staging → produção com aprovação manual; changelog com seções em pt-BR ([#76](https://github.com/marcelinosandroni/consigport-platform/issues/76))

### Documentação

* **showcase:** reescrever o README e escrever o roteiro de demo de 5 minutos — execução, variáveis, decisões, trade-offs e próximos passos, provados contra a stack real ([#77](https://github.com/marcelinosandroni/consigport-platform/issues/77))

### Correções

* **stack:** unificar o segredo HMAC do backend e do mock — os defaults divergentes faziam toda operação responder `503 CENTRAL_UNAVAILABLE`; a jornada completa volta a rodar com `docker compose up` ([#77](https://github.com/marcelinosandroni/consigport-platform/issues/77))
* **frontend:** substituir as três métricas inventadas da home por garantias verificáveis, nos três idiomas ([#77](https://github.com/marcelinosandroni/consigport-platform/issues/77))
* **spec:** alinhar o `APP-STACK.md` §3 às variáveis que o código usa — a spec ainda listava `POLLING_INTERVAL_MS` e `POLLING_BATCH_SIZE`, que não existem mais ([#77](https://github.com/marcelinosandroni/consigport-platform/issues/77))

### Diversos

* promoção da fase 4: `develop → staging → main` ([#78](https://github.com/marcelinosandroni/consigport-platform/issues/78), [#79](https://github.com/marcelinosandroni/consigport-platform/issues/79))
* reescrita do changelog em pt-BR antes do merge — passo humano previsto pelo rodapé do PR de release

## [0.4.0](https://github.com/marcelinosandroni/consigport-platform/compare/v0.3.0...v0.4.0) (2026-11-28)


### Features

* **frontend:** build the UI primitives on the Matrix tokens. (Agent: OpenCode - MiniMax-M3.1-Flash) ([01cfa0a](https://github.com/marcelinosandroni/consigport-platform/commit/01cfa0a3493d6f9872f0c9b03f9ba4ad94632aa2))
* **frontend:** close the experience on mobile and keyboard. (Agent: OpenCode - MiniMax-M3.1-Flash) ([66d9f23](https://github.com/marcelinosandroni/consigport-platform/commit/66d9f239ebd06919336b676521b9ea996661f08d))
* **frontend:** create the portability operation from the receiving account. (Agent: OpenCode - MiniMax-M3.1-Flash) ([59b45a4](https://github.com/marcelinosandroni/consigport-platform/commit/59b45a46ad7b8c2353874f45bdbd022d75315be1))
* **frontend:** follow the portability operation with a polling panel. (Agent: OpenCode - MiniMax-M3.1-Flash) ([5000805](https://github.com/marcelinosandroni/consigport-platform/commit/50008055e262f814e71635cfbbc6098ae2185f32))
* **frontend:** generate the typed client from the public contract. (Agent: OpenCode - MiniMax-M3.1-Flash) ([80f337b](https://github.com/marcelinosandroni/consigport-platform/commit/80f337bb2322ece0216ac66544f65564f8182d49))
* **frontend:** read the agenda on the server and choose the installments. (Agent: OpenCode - MiniMax-M3.1-Flash) ([877a3ee](https://github.com/marcelinosandroni/consigport-platform/commit/877a3ee6d8de6ff7535de7d3fe7fbf968d6fca6e))
* **frontend:** register the consent through a server action. (Agent: OpenCode - MiniMax-M3.1-Flash) ([f2774f2](https://github.com/marcelinosandroni/consigport-platform/commit/f2774f22c0f97cf9e9873a7386cacec61d51c56b))
* **frontend:** show the immutable audit trail of the operation. (Agent: OpenCode - MiniMax-M3.1-Flash) ([e293f64](https://github.com/marcelinosandroni/consigport-platform/commit/e293f643ef46a79f95118fe3b24c72b43f69c066))
* **frontend:** speak three languages with the API. (Agent: OpenCode - MiniMax-M3.1-Flash) ([d2107e9](https://github.com/marcelinosandroni/consigport-platform/commit/d2107e9ba3918eb751f397b0b520943584bf1be6))

## [0.3.0](https://github.com/marcelinosandroni/consigport-platform/compare/v0.2.0...v0.3.0) (2026-11-28)


### Features

* **backend:** add the agenda query with the Central anti-corruption layer. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([ecb1d8d](https://github.com/marcelinosandroni/consigport-platform/commit/ecb1d8d28ab6e83c76e194968e6a97b39faa66b5))
* **backend:** add the append-only audit event and its repository port. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([073845e](https://github.com/marcelinosandroni/consigport-platform/commit/073845e73eaf4974c556d0dbaa8e24bee4440af3))
* **backend:** add the authorization aggregate and its repository port. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([7f5fe4d](https://github.com/marcelinosandroni/consigport-platform/commit/7f5fe4d12a02645460a96f86a5095dd9ee78c6a3))
* **backend:** add the hexagonal skeleton with ArchUnit boundary rules. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([47e0afb](https://github.com/marcelinosandroni/consigport-platform/commit/47e0afb546f46effccffccfaa5e29209a429435f))
* **backend:** add the idempotent authorization registration use case. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([93a6a4f](https://github.com/marcelinosandroni/consigport-platform/commit/93a6a4f5e755b8bae7ed09a0fdd970357178b497))
* **backend:** add the portability aggregate with its state machine. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([fd0867b](https://github.com/marcelinosandroni/consigport-platform/commit/fd0867bc616a794b180d6d5ae93f5f47b0947a5e))
* **backend:** add the shared value objects with constructor invariants. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([f9b957d](https://github.com/marcelinosandroni/consigport-platform/commit/f9b957de64df9dafa19ac6a7b4470c197f016800))
* **backend:** add the V1 schema, the JPA entities and the repositories. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([7846663](https://github.com/marcelinosandroni/consigport-platform/commit/7846663c8b4eec5928783142679f008057674cf4))
* **backend:** agenda query with the Central anti-corruption layer ([388a71b](https://github.com/marcelinosandroni/consigport-platform/commit/388a71b31d411fdd41b21ddd8d89d49ba8cba701))
* **backend:** append-only audit event and repository port ([5d6b020](https://github.com/marcelinosandroni/consigport-platform/commit/5d6b020a31d3fd59376cc504a7263869367d4bff))
* **backend:** authorization aggregate and repository port ([bf0205e](https://github.com/marcelinosandroni/consigport-platform/commit/bf0205ed4a04972f759662e37a0051af65b8e5c0))
* **backend:** close the cycle of the operation in one transaction ([b98eb4a](https://github.com/marcelinosandroni/consigport-platform/commit/b98eb4a70241a4eb1956f0d6c1078787f96cef60))
* **backend:** close the cycle of the operation in one transaction. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([09415f8](https://github.com/marcelinosandroni/consigport-platform/commit/09415f8eca9cb072e1a8e2f1e6629dc75e113f81))
* **backend:** enforce the coverage gate of the core and close the branch gaps. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([3c109a4](https://github.com/marcelinosandroni/consigport-platform/commit/3c109a4b87411a14f71d0927ef4185afc7d9e300))
* **backend:** expose the opt-in, the agenda and the audit trail as REST resources ([b377baf](https://github.com/marcelinosandroni/consigport-platform/commit/b377bafdd6340a0e4d93cbb472e25fcf901d5169))
* **backend:** expose the opt-in, the agenda and the audit trail as REST resources. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([a7c64d3](https://github.com/marcelinosandroni/consigport-platform/commit/a7c64d3be47195ec95fe362e86774a5c7db5b3f7))
* **backend:** expose the paginated consultation of the operations ([f11bd85](https://github.com/marcelinosandroni/consigport-platform/commit/f11bd85dd14b83a0cfe6ae0fd8df168bd8761d03))
* **backend:** expose the paginated consultation of the operations. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([eb83ace](https://github.com/marcelinosandroni/consigport-platform/commit/eb83ace5d7f6364906b9ee811ffb90e711ee88a5))
* **backend:** fluxo completo com o banco real (task 2.18) ([793099d](https://github.com/marcelinosandroni/consigport-platform/commit/793099d69e4d7b1223d965d74022d8c15a195f08))
* **backend:** follow the Central until the operation reaches a terminal state ([cc1d4de](https://github.com/marcelinosandroni/consigport-platform/commit/cc1d4ded3251fd3878f62bad16db52187ec0476f))
* **backend:** follow the Central until the operation reaches a terminal state. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([6041dfe](https://github.com/marcelinosandroni/consigport-platform/commit/6041dfe18c94c416449cb72e0ce5c56fdd438e6c))
* **backend:** gate de cobertura do núcleo (task 2.17) ([b821433](https://github.com/marcelinosandroni/consigport-platform/commit/b821433a29682079b14017b62a219f5d179558a1))
* **backend:** hexagonal skeleton with ArchUnit boundary rules ([ba0bc26](https://github.com/marcelinosandroni/consigport-platform/commit/ba0bc262dadb1c9c0777a295e9534dd4c9d8ec4d))
* **backend:** i18n, Swagger e snapshot OpenAPI (task 2.16) ([6a84c61](https://github.com/marcelinosandroni/consigport-platform/commit/6a84c61fbc85e0bc7747f528b0961abd5e287f5e))
* **backend:** idempotent authorization registration use case ([32da472](https://github.com/marcelinosandroni/consigport-platform/commit/32da4727be9c0fc6db16f68da139258abc2ed180))
* **backend:** localize the messages and publish the OpenAPI contract. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([8e01f6a](https://github.com/marcelinosandroni/consigport-platform/commit/8e01f6a95516f10088572747cce70fe4505f83d9))
* **backend:** portability aggregate and state machine ([ca86810](https://github.com/marcelinosandroni/consigport-platform/commit/ca8681070ac383ad2d6ad812c73dfeabe5b21e45))
* **backend:** prove the whole lifecycle of the operation against the real database. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([3fe33e8](https://github.com/marcelinosandroni/consigport-platform/commit/3fe33e817d63eb636ecf10eb4c150afbe677b74f))
* **backend:** shared value objects with constructor invariants ([d7a0636](https://github.com/marcelinosandroni/consigport-platform/commit/d7a0636dcf26acb03676f8d6dbbe9aa1dd1667a8))
* **backend:** sign the portability operation and send it to the Central ([8cf8616](https://github.com/marcelinosandroni/consigport-platform/commit/8cf86160526009aa13cb52b755dff76413830750))
* **backend:** sign the portability operation and send it to the Central. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([431f662](https://github.com/marcelinosandroni/consigport-platform/commit/431f662228a4dc667a93e1b4d5afd41d7c77b9ff))
* **backend:** start the portability operation with idempotency ([05b7edf](https://github.com/marcelinosandroni/consigport-platform/commit/05b7edfef6411dff1af1b2ccf2e0f5bdc4520e96))
* **backend:** start the portability operation with idempotency. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([8cb0f05](https://github.com/marcelinosandroni/consigport-platform/commit/8cb0f0592068d3050ee4513d954944deb3950a87))
* **backend:** type the answers of the Central and declare the integration self-transition. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([38e949b](https://github.com/marcelinosandroni/consigport-platform/commit/38e949be2da18701cac08e4984611008e59afb16))
* **backend:** typed Central answers and the integration self-transition ([e5234c2](https://github.com/marcelinosandroni/consigport-platform/commit/e5234c2ddde488303f1680711f52c76bbe683a76))
* **backend:** V1 schema, JPA entities and repositories ([c2d9e50](https://github.com/marcelinosandroni/consigport-platform/commit/c2d9e50b183ea07415b939f9dd2874f8c587b9fe))

## [0.2.0](https://github.com/marcelinosandroni/consigport-platform/compare/v0.1.0...v0.2.0) (2026-11-26)


### Features

* **mock:** accept portability operations with a unique protocol. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([26dd9e8](https://github.com/marcelinosandroni/consigport-platform/commit/26dd9e82b8198e3accdc648af3ea54180f671857))
* **mock:** add deterministic chaos and publish the contract. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([d820e95](https://github.com/marcelinosandroni/consigport-platform/commit/d820e950d8eca440bb8f43c8503a9e190de7bc77))
* **mock:** add the deterministic in-memory store and admin endpoints. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([96e652a](https://github.com/marcelinosandroni/consigport-platform/commit/96e652a0f321e65180a48dd11f7760e105257af0))
* **mock:** asynchronous status with Retry-After ([9fa29bd](https://github.com/marcelinosandroni/consigport-platform/commit/9fa29bd10d5577240b4e9d7f02a1c8e8366e41dc))
* **mock:** beneficiary agenda with the authorization gate ([f507196](https://github.com/marcelinosandroni/consigport-platform/commit/f5071961ed4bda14071c3eb9851794da440e55ea))
* **mock:** beneficiary opt-in and agenda unlock ([ec3e69e](https://github.com/marcelinosandroni/consigport-platform/commit/ec3e69ef925ceace8fa03071161499e48ddc3696))
* **mock:** confirm portability asynchronously with retry-after. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([34d62e0](https://github.com/marcelinosandroni/consigport-platform/commit/34d62e03d5064a9a2e000402c881c21c8da608b0))
* **mock:** deterministic chaos and published contract ([2521e76](https://github.com/marcelinosandroni/consigport-platform/commit/2521e76469a39b3a883de1fd0726d3f1fac7e921))
* **mock:** deterministic in-memory store and admin endpoints ([53f62ad](https://github.com/marcelinosandroni/consigport-platform/commit/53f62ad85a6c9567f9f22d77eed492850eed6b32))
* **mock:** expose the beneficiary agenda with the authorization gate. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([9d70cff](https://github.com/marcelinosandroni/consigport-platform/commit/9d70cffd58ffd2f4462ad791cabb677c1fadf808))
* **mock:** HMAC signature and idempotency enforcement ([7f6a487](https://github.com/marcelinosandroni/consigport-platform/commit/7f6a4874df028bbb808ca0331a0a60ee5c0463bf))
* **mock:** portability submission with protocol and PENDENTE state ([e4f992f](https://github.com/marcelinosandroni/consigport-platform/commit/e4f992fff822ea8493254b88e517960a333cc6e0))
* **mock:** register the beneficiary opt-in and unlock the agenda. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([ea1768b](https://github.com/marcelinosandroni/consigport-platform/commit/ea1768baf0fc312e2b78ce26246855f6c65e5bf9))
* **mock:** validate HMAC signatures and enforce idempotency. (Agent: OpenCode - DeepSeek V4.1 Flash Free) ([949bba2](https://github.com/marcelinosandroni/consigport-platform/commit/949bba241783938abdac3a5d16ab5e2dd4b7e340))

## 0.1.0 (2026-11-25)


### Features

* **backend:** scaffold the spring boot application with health and openapi. (Agent: OpenCode - DeepSeek V4.1 Flash) ([#8](https://github.com/marcelinosandroni/consigport-platform/issues/8)) ([4e4d720](https://github.com/marcelinosandroni/consigport-platform/commit/4e4d7206772886babc13005c38e9c279569b8365))
* **contracts:** define public api, central mock and hmac vector ([#7](https://github.com/marcelinosandroni/consigport-platform/issues/7)) ([c97b163](https://github.com/marcelinosandroni/consigport-platform/commit/c97b163806b8f075c4d55bfc1216f88d4f97c53d))
* **frontend:** add the rsc shell with the matrix design system ([#11](https://github.com/marcelinosandroni/consigport-platform/issues/11)) ([853c425](https://github.com/marcelinosandroni/consigport-platform/commit/853c425c9063f65a9f0bce74c1728016e44def74))
* **gitflow:** add pull request template, CODEOWNERS and gitflow process documentation. (Agent: Antigravity - Gemini 3.8 Flash) ([da4976a](https://github.com/marcelinosandroni/consigport-platform/commit/da4976ac44405435e5bb55f2af3819a999bf8a85))
* **gitflow:** governança de branches, template de PR e CODEOWNERS ([d623c50](https://github.com/marcelinosandroni/consigport-platform/commit/d623c50a1272b29c6f9762fda101e9d69d2bd769))
* **infra:** add monorepo gitignore, env template and compose with postgres 16. (Agent: Antigravity - Gemini 3.8 Flash) ([c192c9d](https://github.com/marcelinosandroni/consigport-platform/commit/c192c9d4773353e04183730ba74e8b887b18a88c))
* **infra:** ambiente local, .env.example e compose com postgresql 16 ([322fac0](https://github.com/marcelinosandroni/consigport-platform/commit/322fac0e39d033f8f4e6221c9621241749f7307e))
* **mock:** scaffold the central mock with health and openapi. (Agent: OpenCode - DeepSeek V4.1 Flash) ([#9](https://github.com/marcelinosandroni/consigport-platform/issues/9)) ([8e7a907](https://github.com/marcelinosandroni/consigport-platform/commit/8e7a907743cfc27e6e2024300b98c3d3cb8ff03a))


### Bug Fixes

* **release:** publish the images from the tag push instead of a skipped need. (Agent: OpenCode - MiniMax-M3.1-Flash) ([de475c7](https://github.com/marcelinosandroni/consigport-platform/commit/de475c75f9547564b9cdb367c684e6722d147f9a))
* **release:** set the initial version so the first release is v0.1.0. (Agent: OpenCode - MiniMax-M3.1-Flash) ([97b6236](https://github.com/marcelinosandroni/consigport-platform/commit/97b62364d5b96dc4086d3e3a2d96f83d7aa3525f))
