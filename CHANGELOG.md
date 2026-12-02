# Changelog

## [1.0.0](https://github.com/marcelinosandroni/consigport-platform/compare/v1.0.0...v1.0.0) (2026-12-02)


### Funcionalidades

* **agenda/audit/operations:** add selectors for beneficiary/operation when query params missing ([d002c60](https://github.com/marcelinosandroni/consigport-platform/commit/d002c60be9a9d515a9887cbdb0e06bb59338774d))
* **agenda/audit/operations:** add selectors for beneficiary/operation when query params missing ([d16d7a2](https://github.com/marcelinosandroni/consigport-platform/commit/d16d7a2519c307d773ba78278764ceb77f21c664))
* **agenda:** frictionless installment selection with waking fallback ([#85](https://github.com/marcelinosandroni/consigport-platform/issues/85)) ([8c11b5d](https://github.com/marcelinosandroni/consigport-platform/commit/8c11b5d4548a15edb6cbfdeb027c584a498277b2))
* **agenda:** frictionless selection with the approved data table (task 5.11) ([#92](https://github.com/marcelinosandroni/consigport-platform/issues/92)) ([1b26ae6](https://github.com/marcelinosandroni/consigport-platform/commit/1b26ae6fec8f7947da8d3c7d9626b27a312d4f52))
* **frontend:** wake UX — awareness, learned ETA, navigable shell, replay queue (tasks 5.2-5.5) ([#87](https://github.com/marcelinosandroni/consigport-platform/issues/87)) ([ba1184a](https://github.com/marcelinosandroni/consigport-platform/commit/ba1184a942412e5b47e1ea5d7153e4c6ef542ca5))
* **home:** the platform behind a single door and the guided stepper (tasks 5.9, 5.10) ([#93](https://github.com/marcelinosandroni/consigport-platform/issues/93)) ([b9d7830](https://github.com/marcelinosandroni/consigport-platform/commit/b9d7830c2058d22d81462ed5902ff2fb2b5b5c37))
* **operations,audit:** status panel with skeleton/live progress and readable event trail (tasks 5.13, 5.14) ([#88](https://github.com/marcelinosandroni/consigport-platform/issues/88)) ([0ace021](https://github.com/marcelinosandroni/consigport-platform/commit/0ace0210b7696542382a10dad9390400c3e47200))
* **portability:** confirm the submission, name the field of every refusal ([#89](https://github.com/marcelinosandroni/consigport-platform/issues/89)) ([58f2b19](https://github.com/marcelinosandroni/consigport-platform/commit/58f2b19de85eed77460f52aa91c5f7fe12d1775c))
* **staging:** staging on demand for homologation (Phase 5, 5.16) ([#90](https://github.com/marcelinosandroni/consigport-platform/issues/90)) ([5cbf398](https://github.com/marcelinosandroni/consigport-platform/commit/5cbf398e82b37524bb38481df96dad847b68db00))


### Correções

* **authorization:** replicate the consent again when the opt-in is repeated. ([#95](https://github.com/marcelinosandroni/consigport-platform/issues/95)) ([57ab3b1](https://github.com/marcelinosandroni/consigport-platform/commit/57ab3b1d6f44f56595a4df0b2ac9f16827a98775))
* **cors:** allow the production front origins. ([08c164a](https://github.com/marcelinosandroni/consigport-platform/commit/08c164a5e09ca4e36f5a47b5db8b01b7047c3930))
* **deploy:** CENTRAL_BASE_URL pela URL publica do mock (plano free nao recebe rede privada). ([c3710bb](https://github.com/marcelinosandroni/consigport-platform/commit/c3710bb1447bfefe532c8efc2e7c2373f3588dda))
* **deploy:** DATABASE_URL sem credenciais na autoridade da URL JDBC. ([329fac6](https://github.com/marcelinosandroni/consigport-platform/commit/329fac6f39b14c82aa9dd2ffc7374cba0eeb2263))
* **frontend:** handler fetch no entry ssr para o servidor Nitro da Vercel. ([a4c87c4](https://github.com/marcelinosandroni/consigport-platform/commit/a4c87c49864aaeff27151171d8d6f33165acc4d2))
* **navigation:** remove queueMicrotask from navigate for immediate pushState ([3ff3a97](https://github.com/marcelinosandroni/consigport-platform/commit/3ff3a97efbee456b4b9cf70f2a87d5338bea2eea))
* **nightly:** install the dependencies and the firefox the new jobs run on. ([a1d6792](https://github.com/marcelinosandroni/consigport-platform/commit/a1d679283b15bbcc0b7be1c7c6b139952fd22a61))
* **portability:** prevent native form submit, enable client-side navigation after success ([7f4bea7](https://github.com/marcelinosandroni/consigport-platform/commit/7f4bea78dbfec292365fd900043334ba4b915180))
* **portability:** simplify navigation useEffect to trigger on success state ([e4373a0](https://github.com/marcelinosandroni/consigport-platform/commit/e4373a0fb1b55c350cbc7ed7d5b5b5e81713b8af))
* **security:** close the nightly findings — version overrides, named exceptions. ([#101](https://github.com/marcelinosandroni/consigport-platform/issues/101)) ([1349ac8](https://github.com/marcelinosandroni/consigport-platform/commit/1349ac8fe7fb052695bd37989fd5ca5514f1664d))
* **security:** pin jackson to 2.23.0 to close the remaining nightly CVEs. ([2519236](https://github.com/marcelinosandroni/consigport-platform/commit/25192366dda1c7baa3b8a02f266e37f25d8d62bd))
* **staging:** the verified up cycle — payload, token, deploy trigger, Supabase pooler ([#98](https://github.com/marcelinosandroni/consigport-platform/issues/98)) ([b939a9c](https://github.com/marcelinosandroni/consigport-platform/commit/b939a9c307c9d5ed2eaabbaa3114ee4fe875a83b))
* **wake:** the platform's boot page is silence, not a failure. ([#99](https://github.com/marcelinosandroni/consigport-platform/issues/99)) ([768a075](https://github.com/marcelinosandroni/consigport-platform/commit/768a075a8ffffe8b61ba0ed32a221247cc1dd6e2))
* **wake:** wait two and a half minutes before declaring the services down. ([036e68a](https://github.com/marcelinosandroni/consigport-platform/commit/036e68acd1392f4badd94577ac1c1be9f9ffcc88))


### Refatoração

* **frontend:** i18n em um módulo por namespace (habilita as ondas paralelas) ([#84](https://github.com/marcelinosandroni/consigport-platform/issues/84)) ([a370380](https://github.com/marcelinosandroni/consigport-platform/commit/a3703801b21cee2005835b863abcb4517a1cef3b))


### Testes

* **ci:** exclude production.spec.ts from the local E2E job. ([b503073](https://github.com/marcelinosandroni/consigport-platform/commit/b50307328df9ccc118e9d68ac533ca41dcd3b354))
* **e2e:** prove the deployed production in the CD and watch it nightly ([#100](https://github.com/marcelinosandroni/consigport-platform/issues/100)) ([313ffe8](https://github.com/marcelinosandroni/consigport-platform/commit/313ffe8401866cc3a6c9c07600a83c1678ed09f7))
* **e2e:** the suite proves the product — contract failures, keyboard, languages, phone ([#86](https://github.com/marcelinosandroni/consigport-platform/issues/86)) ([c3d219f](https://github.com/marcelinosandroni/consigport-platform/commit/c3d219f682438c700ca77a283e35704dcb7d6164))
* **router:** wrap with I18nProvider for proper i18n in tests ([0176a44](https://github.com/marcelinosandroni/consigport-platform/commit/0176a4469e1e2c647569247ae61404b30d904d04))


### Integração contínua

* **e2e:** install firefox for the new browser projects ([#91](https://github.com/marcelinosandroni/consigport-platform/issues/91)) ([964506f](https://github.com/marcelinosandroni/consigport-platform/commit/964506f54117babc258cfcac547df07866be11a2))


### Documentação

* **ai-harness:** restore session 70 — the approved agenda table (task 5.11). ([#94](https://github.com/marcelinosandroni/consigport-platform/issues/94)) ([9db2cba](https://github.com/marcelinosandroni/consigport-platform/commit/9db2cba0ad46b34bdd76c93877ffa854daad13ab))
* **design:** archive the approved Stitch screens and the fidelity rule. ([631b63d](https://github.com/marcelinosandroni/consigport-platform/commit/631b63d9db916b79e1983ef344393566544fea7f))
* **process:** orfao consigport-backend-2mdv excluido via API do Render. ([c5a2a8c](https://github.com/marcelinosandroni/consigport-platform/commit/c5a2a8c613b1fb49ce14a218b855688ce318fd6c))
* **process:** registro do deploy publico — Vercel (front) + Render (back). ([9594699](https://github.com/marcelinosandroni/consigport-platform/commit/95946990e34d0b219d3e94e92012f28b9cfcc865))
* **sdd:** close Phase 5 — experience as a product ([#96](https://github.com/marcelinosandroni/consigport-platform/issues/96)) ([c531316](https://github.com/marcelinosandroni/consigport-platform/commit/c53131604a8ae41ceeef5a161f48c42de6b71cee))
* **sdd:** phase 5 in execution — 5.1 and 5.6 done, seven parallel branches in flight. ([0c62df9](https://github.com/marcelinosandroni/consigport-platform/commit/0c62df9cc9119c0f8426daefd12de7cc2a1bd452))
* **sdd:** plan phase 5 — smart frontend wake UX, Stitch design, E2E, on-demand staging. ([#83](https://github.com/marcelinosandroni/consigport-platform/issues/83)) ([e3800c0](https://github.com/marcelinosandroni/consigport-platform/commit/e3800c0d058d8d10cd36778d99d30e5150999d0a))


### Diversos

* **cors:** trigger redeploy for CORS fix ([ca2e213](https://github.com/marcelinosandroni/consigport-platform/commit/ca2e2133e22a106fef54400449365cb70cdaf3df))
* **cors:** trigger redeploy for domain fix ([0f6963e](https://github.com/marcelinosandroni/consigport-platform/commit/0f6963efc9511e386f3884c559b7978b880c5a24))
* **deploy:** blueprint do backend e do mock da Central no Render. ([aa15534](https://github.com/marcelinosandroni/consigport-platform/commit/aa155343bddc26dbe3a2755c67b9338cd3c14577))
* **deploy:** nota da versão do Postgres no blueprint. (Agent: Hermes) ([9fe740f](https://github.com/marcelinosandroni/consigport-platform/commit/9fe740fea912adf2994172607992693e4e801f5c))
* **deploy:** renomeia o servico do backend para consigport-api no blueprint. ([463dafc](https://github.com/marcelinosandroni/consigport-platform/commit/463dafc36f56f1739bed1b6658bb6e5dded896da))
* **frontend:** build da Vercel com adapter Nitro (RSC via Build Output API). ([a436edc](https://github.com/marcelinosandroni/consigport-platform/commit/a436edc19cde0581050085a903e82cce888bcf62))
* **frontend:** ignora artefatos locais do Vercel CLI. (Agent: Hermes) ([f26e14f](https://github.com/marcelinosandroni/consigport-platform/commit/f26e14f034236fc7ec6e6fbf63d2090dcef254de))
* **staging:** route the staging database to an external Supabase project. ([#97](https://github.com/marcelinosandroni/consigport-platform/issues/97)) ([da7f244](https://github.com/marcelinosandroni/consigport-platform/commit/da7f244167c0498f015885e5684558a7cb9d09f0))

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
