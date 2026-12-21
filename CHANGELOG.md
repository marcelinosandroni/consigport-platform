# Changelog

## [1.0.0](https://github.com/marcelinosandroni/consigport-platform/compare/v1.0.0...v1.0.0) (2026-12-21)


### Funcionalidades

* **agenda/audit/operations:** add selectors for beneficiary/operation when query params missing ([d002c60](https://github.com/marcelinosandroni/consigport-platform/commit/d002c60be9a9d515a9887cbdb0e06bb59338774d))
* **agenda/audit/operations:** add selectors for beneficiary/operation when query params missing ([d16d7a2](https://github.com/marcelinosandroni/consigport-platform/commit/d16d7a2519c307d773ba78278764ceb77f21c664))
* **agenda:** frictionless installment selection with waking fallback ([#85](https://github.com/marcelinosandroni/consigport-platform/issues/85)) ([8c11b5d](https://github.com/marcelinosandroni/consigport-platform/commit/8c11b5d4548a15edb6cbfdeb027c584a498277b2))
* **agenda:** frictionless selection with the approved data table (task 5.11) ([#92](https://github.com/marcelinosandroni/consigport-platform/issues/92)) ([1b26ae6](https://github.com/marcelinosandroni/consigport-platform/commit/1b26ae6fec8f7947da8d3c7d9626b27a312d4f52))
* **app:** busca de beneficiário sem login (código/CPF/nome, autocomplete, modal avançada) ([4027e44](https://github.com/marcelinosandroni/consigport-platform/commit/4027e44eb46d1aed1d02bef5948c8cf01fa0a2da))
* **app:** docked AI support chat panel ([c13f7f1](https://github.com/marcelinosandroni/consigport-platform/commit/c13f7f1eb1c7854630cc05dfeeac7b065b33f499))
* **central-mock:** add an e2e profile so the suites stop depending on the random window. (Agent: Hermes - DeepSeek V4.1 Flash) ([9d5de89](https://github.com/marcelinosandroni/consigport-platform/commit/9d5de89a3668526d0881fb20c62d87f25c768e9e))
* **central-mock:** process accepted operations with random delay and transient retries. (Agent: Hermes - DeepSeek V4.1 Flash) ([4cb3c84](https://github.com/marcelinosandroni/consigport-platform/commit/4cb3c8408949c9dd6a323ebe10057b5814ac537b))
* **domain:** add the Cpf value object with check digit validation. (Agent: OpenCode - DeepSeek V4.1 Flash) ([7a50182](https://github.com/marcelinosandroni/consigport-platform/commit/7a501820a33f1b0e2a675b24b9dd57ce62ffdaf2))
* **frontend:** guide the journey with a shared stepper, combo fields and explicit consent. (Agent: Hermes - DeepSeek V4.1 Flash) ([4c7b0db](https://github.com/marcelinosandroni/consigport-platform/commit/4c7b0db54d32a9fd6e33a46120e5392c2a11658f))
* **frontend:** implementar tela Minhas Operações (my-operations) ([c39f8a0](https://github.com/marcelinosandroni/consigport-platform/commit/c39f8a0cfba169e52ea6b650df7bfa06091a222c))
* **frontend:** wake UX — awareness, learned ETA, navigable shell, replay queue (tasks 5.2-5.5) ([#87](https://github.com/marcelinosandroni/consigport-platform/issues/87)) ([ba1184a](https://github.com/marcelinosandroni/consigport-platform/commit/ba1184a942412e5b47e1ea5d7153e4c6ef542ca5))
* **home:** the platform behind a single door and the guided stepper (tasks 5.9, 5.10) ([#93](https://github.com/marcelinosandroni/consigport-platform/issues/93)) ([b9d7830](https://github.com/marcelinosandroni/consigport-platform/commit/b9d7830c2058d22d81462ed5902ff2fb2b5b5c37))
* **operations,audit:** status panel with skeleton/live progress and readable event trail (tasks 5.13, 5.14) ([#88](https://github.com/marcelinosandroni/consigport-platform/issues/88)) ([0ace021](https://github.com/marcelinosandroni/consigport-platform/commit/0ace0210b7696542382a10dad9390400c3e47200))
* **payroll-hub-panel:** add Payroll Hub operations panel with metrics, health, chaos and events. ([d329372](https://github.com/marcelinosandroni/consigport-platform/commit/d329372bd44271f808819a3fc596d94a2b35f0c4))
* **payroll-hub-panel:** log de requisicoes ao vivo ([a957b09](https://github.com/marcelinosandroni/consigport-platform/commit/a957b09bc6c4df81d598e9d525cf9536d75f6b4c))
* **payroll-hub:** cadastro de beneficiários no painel ([c2e7748](https://github.com/marcelinosandroni/consigport-platform/commit/c2e774881f314c90a0fc3bb55749551fd7f98796))
* **payroll-hub:** console de caos do Payroll Hub com panel API e banner DEV/MOCK ([23ae82a](https://github.com/marcelinosandroni/consigport-platform/commit/23ae82ad69eb627b0b57c63a9ae4dee71e388576))
* **payroll-hub:** redesign the panel on the v2 design system with a live requests chart. (Agent: Hermes - DeepSeek V4.1 Flash) ([b8c3f13](https://github.com/marcelinosandroni/consigport-platform/commit/b8c3f13a27d05e437607c7795eae8426f576b263))
* **portability:** confirm the submission, name the field of every refusal ([#89](https://github.com/marcelinosandroni/consigport-platform/issues/89)) ([58f2b19](https://github.com/marcelinosandroni/consigport-platform/commit/58f2b19de85eed77460f52aa91c5f7fe12d1775c))
* **qa:** add Playwright E2E exception-paths specs ([e10c976](https://github.com/marcelinosandroni/consigport-platform/commit/e10c9769ec2d292786349e79ec2748ec1282ae7b))
* **qa:** specs E2E do happy path do ConsigPort ([b60ae49](https://github.com/marcelinosandroni/consigport-platform/commit/b60ae49947dbc8ecd23f50032e8a9e8a1686ae1f))
* **simulator:** client-side savings simulator in the portability flow ([36433ef](https://github.com/marcelinosandroni/consigport-platform/commit/36433ef4aaefdb9032756a6783dd93fdcb1e6419))
* **staging:** staging on demand for homologation (Phase 5, 5.16) ([#90](https://github.com/marcelinosandroni/consigport-platform/issues/90)) ([5cbf398](https://github.com/marcelinosandroni/consigport-platform/commit/5cbf398e82b37524bb38481df96dad847b68db00))


### Correções

* **api:** remover criarBeneficiario duplicado no PanelController ([8ba64cd](https://github.com/marcelinosandroni/consigport-platform/commit/8ba64cd732ebf8862b3c2a0a2fba382a1846add9))
* **authorization:** replicate the consent again when the opt-in is repeated. ([#95](https://github.com/marcelinosandroni/consigport-platform/issues/95)) ([57ab3b1](https://github.com/marcelinosandroni/consigport-platform/commit/57ab3b1d6f44f56595a4df0b2ac9f16827a98775))
* **backend:** marcar requiredProperties no BeneficiaryPageResponse (contrato) ([74a1a33](https://github.com/marcelinosandroni/consigport-platform/commit/74a1a33d38a7e07a609c70618d15859aa402ee8d))
* **ci:** build the jar before the java images in the develop deploy ([168bacf](https://github.com/marcelinosandroni/consigport-platform/commit/168bacfdb6989aabd0d31bb29bee0cda495ccda7))
* **ci:** build the jar before the java images in the develop deploy. (Agent: Hermes - DeepSeek V4.1 Flash) ([51b6c66](https://github.com/marcelinosandroni/consigport-platform/commit/51b6c665e296e7d513130d03e62bf5b2311c41b0))
* **ci:** harden the DEV deploy job and document the VM runbook ([c8c94cf](https://github.com/marcelinosandroni/consigport-platform/commit/c8c94cf1c97cbfa51a45c9bdca7021d3aeb4677f))
* **ci:** harden the DEV deploy job and document the VM runbook. (Agent: Hermes - DeepSeek V4.1 Flash) ([8fe6c7f](https://github.com/marcelinosandroni/consigport-platform/commit/8fe6c7f95fdd875d261bef320199d4e76433de43))
* **ci:** install pnpm before the cache and refresh the springdoc snapshot. (Agent: OpenCode - DeepSeek V4.1 Flash) ([efed8a5](https://github.com/marcelinosandroni/consigport-platform/commit/efed8a5878fda3bb11530c682b2f81d1a3ea7259))
* **cors:** allow the production front origins. ([08c164a](https://github.com/marcelinosandroni/consigport-platform/commit/08c164a5e09ca4e36f5a47b5db8b01b7047c3930))
* **deploy:** CENTRAL_BASE_URL pela URL publica do mock (plano free nao recebe rede privada). ([c3710bb](https://github.com/marcelinosandroni/consigport-platform/commit/c3710bb1447bfefe532c8efc2e7c2373f3588dda))
* **deploy:** DATABASE_URL sem credenciais na autoridade da URL JDBC. ([329fac6](https://github.com/marcelinosandroni/consigport-platform/commit/329fac6f39b14c82aa9dd2ffc7374cba0eeb2263))
* **docker:** Dockerfiles Java autocontidos para o build do Render ([42c5f31](https://github.com/marcelinosandroni/consigport-platform/commit/42c5f315027b26badee0740cfc777f8b5042d0ee))
* **docker:** Dockerfiles Java autocontidos para o build do Render ([d1ae92a](https://github.com/marcelinosandroni/consigport-platform/commit/d1ae92aef720487d82ae3dd525ce8338a8a9c352))
* **e2e:** point the no-consent test to the BEN-NOAUTH fixture. (Agent: OpenCode - DeepSeek V4.1 Flash) ([193b7ef](https://github.com/marcelinosandroni/consigport-platform/commit/193b7ef1e5e26920269b06b880df1babb0d9c4ab))
* **e2e:** rename the fixture parameter so the hooks rule stops flagging the hydration helper. (Agent: Hermes - DeepSeek V4.1 Flash) ([97d00fd](https://github.com/marcelinosandroni/consigport-platform/commit/97d00fdfc2c2fce0501d292879804d83b25fd657))
* **frontend:** handler fetch no entry ssr para o servidor Nitro da Vercel. ([a4c87c4](https://github.com/marcelinosandroni/consigport-platform/commit/a4c87c49864aaeff27151171d8d6f33165acc4d2))
* **frontend:** pin the date test base instant to the formatter zone. (Agent: OpenCode - DeepSeek V4.1 Flash) ([f517844](https://github.com/marcelinosandroni/consigport-platform/commit/f517844a5ac2ab996848db204c41e0979dc2c928))
* **i18n:** lookup do servidor descia apenas 2 níveis (quebrava chaves aninhadas) ([b1b193b](https://github.com/marcelinosandroni/consigport-platform/commit/b1b193b1f30e8c52628ba0d9e6f2225ef0f5640f))
* **infra:** consertar deploy docker e conflito de mapeamento do mock ([c1dc46c](https://github.com/marcelinosandroni/consigport-platform/commit/c1dc46c0dff16d032761d22fd01e41d7d2fc214b))
* **infra:** servir ConsigPort front (RSC) via node vite-preview, não nginx estático ([ee0c1ce](https://github.com/marcelinosandroni/consigport-platform/commit/ee0c1ceb83d23cee72860f56fa0a70acf3ecd494))
* **mock:** filtro de logs null-safe (origem/método/caminho nullable) ([de61935](https://github.com/marcelinosandroni/consigport-platform/commit/de61935cb7e0aba8df14a7b34ff84431f8833a7d))
* **navigation:** remove queueMicrotask from navigate for immediate pushState ([3ff3a97](https://github.com/marcelinosandroni/consigport-platform/commit/3ff3a97efbee456b4b9cf70f2a87d5338bea2eea))
* **nightly:** install the dependencies and the firefox the new jobs run on. ([a1d6792](https://github.com/marcelinosandroni/consigport-platform/commit/a1d679283b15bbcc0b7be1c7c6b139952fd22a61))
* **payroll-hub:** corrigir carregamento de CSS do Tailwind CSS v4 ([7fdc75c](https://github.com/marcelinosandroni/consigport-platform/commit/7fdc75c7c569135b2388c72b28327bc09889fe14))
* **payroll-hub:** corrigir portabilidade - remover t prop de client component ([1700f85](https://github.com/marcelinosandroni/consigport-platform/commit/1700f85f242b89be4547694d5bcb63c72f527031))
* **payroll-hub:** desativar wake banner em desenvolvimento ([4194bec](https://github.com/marcelinosandroni/consigport-platform/commit/4194bec881bc30dc0d7a81645b4e9b8a4f5ca15c))
* **payroll-hub:** desativar wake banner em dev via VITE_WAKE_ENABLED ([e888171](https://github.com/marcelinosandroni/consigport-platform/commit/e888171fcfc5e981fb4466e222f7981f7b6f2bc5))
* **payroll-hub:** forçar build single-chunk para evitar code splitting do React Router ([9ea6fc0](https://github.com/marcelinosandroni/consigport-platform/commit/9ea6fc0a655e4444b71c2144bc54aeae8b70620f))
* **payroll-hub:** importar styles.css completo (base layer do tema Matrix) ([c38d849](https://github.com/marcelinosandroni/consigport-platform/commit/c38d84947bc335016c7ae1f5a491acf819591624))
* **payroll-hub:** permitir conexões remotas no vite preview ([8a02814](https://github.com/marcelinosandroni/consigport-platform/commit/8a028149ae62ce2362584a8f67c8a2577aeb68bb))
* **payroll-hub:** reestruturar front para funcionar igual ao ConsigPort ([f53af8c](https://github.com/marcelinosandroni/consigport-platform/commit/f53af8c8bbc9b6051312b97a318144686c92470c))
* **portability:** prevent native form submit, enable client-side navigation after success ([7f4bea7](https://github.com/marcelinosandroni/consigport-platform/commit/7f4bea78dbfec292365fd900043334ba4b915180))
* **portability:** simplify navigation useEffect to trigger on success state ([e4373a0](https://github.com/marcelinosandroni/consigport-platform/commit/e4373a0fb1b55c350cbc7ed7d5b5b5e81713b8af))
* **security:** close the nightly findings — version overrides, named exceptions. ([#101](https://github.com/marcelinosandroni/consigport-platform/issues/101)) ([1349ac8](https://github.com/marcelinosandroni/consigport-platform/commit/1349ac8fe7fb052695bd37989fd5ca5514f1664d))
* **security:** pin jackson to 2.23.0 to close the remaining nightly CVEs. ([2519236](https://github.com/marcelinosandroni/consigport-platform/commit/25192366dda1c7baa3b8a02f266e37f25d8d62bd))
* **staging:** the verified up cycle — payload, token, deploy trigger, Supabase pooler ([#98](https://github.com/marcelinosandroni/consigport-platform/issues/98)) ([b939a9c](https://github.com/marcelinosandroni/consigport-platform/commit/b939a9c307c9d5ed2eaabbaa3114ee4fe875a83b))
* **wake:** the platform's boot page is silence, not a failure. ([#99](https://github.com/marcelinosandroni/consigport-platform/issues/99)) ([768a075](https://github.com/marcelinosandroni/consigport-platform/commit/768a075a8ffffe8b61ba0ed32a221247cc1dd6e2))
* **wake:** wait two and a half minutes before declaring the services down. ([036e68a](https://github.com/marcelinosandroni/consigport-platform/commit/036e68acd1392f4badd94577ac1c1be9f9ffcc88))
* **web:** 3 bugs reais de produto expostos pelos testes + suite 358/358 verde ([0f5356a](https://github.com/marcelinosandroni/consigport-platform/commit/0f5356a0ed16be7ea2bb2d1512ff61813db17542))


### Refatoração

* **frontend:** i18n em um módulo por namespace (habilita as ondas paralelas) ([#84](https://github.com/marcelinosandroni/consigport-platform/issues/84)) ([a370380](https://github.com/marcelinosandroni/consigport-platform/commit/a3703801b21cee2005835b863abcb4517a1cef3b))
* **structure:** restore frontend and split convenios mock api/web ([365c0c0](https://github.com/marcelinosandroni/consigport-platform/commit/365c0c079a2f90f3f7bdf433f35c2205c877bd5b))
* **structure:** restore frontend and split convenios mock api/web. (Agent: OpenCode - DeepSeek V4.1 Flash) ([14c7afb](https://github.com/marcelinosandroni/consigport-platform/commit/14c7afb05306ccd96c6c32b3e44421d9b2a989f2))


### Testes

* **backend:** subir cobertura para &gt;=95% linhas E branches + gate explícito no pom ([097b76c](https://github.com/marcelinosandroni/consigport-platform/commit/097b76c6d9572cefdad9471bdeded9085c49609c))
* **ci:** exclude production.spec.ts from the local E2E job. ([b503073](https://github.com/marcelinosandroni/consigport-platform/commit/b50307328df9ccc118e9d68ac533ca41dcd3b354))
* **e2e:** +6 specs novas cobrindo submissão, busca, assistente, minhas-operações, consentimento e telas de guarda ([14f23b3](https://github.com/marcelinosandroni/consigport-platform/commit/14f23b38637cd239ba330c85ce74b231f3c552fa))
* **e2e:** add a never-authorized fixture for the 403 path. (Agent: OpenCode - DeepSeek V4.1 Flash) ([294bbbd](https://github.com/marcelinosandroni/consigport-platform/commit/294bbbd0c7c2022992b1d5f410a47a1be8cd0cef))
* **e2e:** add the happy-path specs on the current frontend. (Agent: OpenCode - DeepSeek V4.1 Flash) ([ae6ef3c](https://github.com/marcelinosandroni/consigport-platform/commit/ae6ef3c36cb0a56c71aad03aefabecbf7e58b5a2))
* **e2e:** add the unique exception-path specs to the frontend. (Agent: OpenCode - DeepSeek V4.1 Flash) ([5c0ef08](https://github.com/marcelinosandroni/consigport-platform/commit/5c0ef082b0eee17520fcfde3a2e641dc05e21a10))
* **e2e:** align the happy-path specs with the review flow. (Agent: OpenCode - DeepSeek V4.1 Flash) ([67cde43](https://github.com/marcelinosandroni/consigport-platform/commit/67cde43655e8900e2a42395b581f86c75ec23d43))
* **e2e:** isolate the no-consent beneficiary from the margin scenario. (Agent: OpenCode - DeepSeek V4.1 Flash) ([bf45641](https://github.com/marcelinosandroni/consigport-platform/commit/bf45641c38d13b0c11fb6ee2d242637b39e3cd03))
* **e2e:** keep the unique exception paths and align them with the review flow. (Agent: OpenCode - DeepSeek V4.1 Flash) ([0a6387a](https://github.com/marcelinosandroni/consigport-platform/commit/0a6387a798fec6ea9036ebfd8000eba78169ca2e))
* **e2e:** move the happy-path specs to the frontend module. (Agent: OpenCode - DeepSeek V4.1 Flash) ([85fb287](https://github.com/marcelinosandroni/consigport-platform/commit/85fb2877ee94ee5cfae230c9c773d5096fc81bce))
* **e2e:** prove the deployed production in the CD and watch it nightly ([#100](https://github.com/marcelinosandroni/consigport-platform/issues/100)) ([313ffe8](https://github.com/marcelinosandroni/consigport-platform/commit/313ffe8401866cc3a6c9c07600a83c1678ed09f7))
* **e2e:** rebase the exception-path specs onto the frontend module. (Agent: OpenCode - DeepSeek V4.1 Flash) ([05d2be4](https://github.com/marcelinosandroni/consigport-platform/commit/05d2be411cbd2b22a8f8b8354064f449f301765c))
* **e2e:** suíte 153/153 verde em 3 projetos + 2 correções reais ([76576cb](https://github.com/marcelinosandroni/consigport-platform/commit/76576cb5a7cdfc67fccb2f29f7326f827c50db84))
* **e2e:** the suite proves the product — contract failures, keyboard, languages, phone ([#86](https://github.com/marcelinosandroni/consigport-platform/issues/86)) ([c3d219f](https://github.com/marcelinosandroni/consigport-platform/commit/c3d219f682438c700ca77a283e35704dcb7d6164))
* **mock:** alinhar PanelCadastrosControllerTests ao seed canônico §4 ([1e4f275](https://github.com/marcelinosandroni/consigport-platform/commit/1e4f275cc1f737a7d46143ac18233ce0f2d4244e))
* **mock:** cobertura 84%-&gt;98% linhas e 63%-&gt;97% branches (95% gate passa) ([c8d9d3e](https://github.com/marcelinosandroni/consigport-platform/commit/c8d9d3e8eee4150ec57c7c00da7183664c07c830))
* **mock:** corrigir construtor ChaosPolicy(long,long) no teste ([6a052a0](https://github.com/marcelinosandroni/consigport-platform/commit/6a052a0eb08c18cc4f02117b14b1bbbb6d718ec9))
* **mock:** gate jacoco explícito 95% linhas+branches + teste SSE determinista ([06fd888](https://github.com/marcelinosandroni/consigport-platform/commit/06fd888373581ca605fb3c91946b284d9002d4dc))
* **mock:** reescrever PanelControllerTests (api e central) alinhados à API real do painel ([27f8ed3](https://github.com/marcelinosandroni/consigport-platform/commit/27f8ed3bef0a1703f8b36775fdcfbe3891dd7f90))
* **payroll-hub:** cover the dashboard, the request log and the chaos console. (Agent: Hermes - DeepSeek V4.1 Flash) ([cbb1d85](https://github.com/marcelinosandroni/consigport-platform/commit/cbb1d85a297382236fba58e886e43ced2174c571))
* **router:** wrap with I18nProvider for proper i18n in tests ([0176a44](https://github.com/marcelinosandroni/consigport-platform/commit/0176a4469e1e2c647569247ae61404b30d904d04))
* **web:** .env.test fixa VITE_API_BASE_URL=localhost:8080 (unifica host nos testes) ([a7d6b20](https://github.com/marcelinosandroni/consigport-platform/commit/a7d6b209461d1fac3a0c6be5dbec09aa164f8084))
* **web:** cobertura do front em 95%+ (linhas 98,59% / branches 95,32%) + 2 bugs de produto ([4f4c25a](https://github.com/marcelinosandroni/consigport-platform/commit/4f4c25a27194e51cbc8fb43d28bea63402f42270))
* **web:** handler GET /portability-operations (lista) + remover teste órfão server/page.test.tsx ([d09758a](https://github.com/marcelinosandroni/consigport-platform/commit/d09758ac46180975f9469d57e4a06c105dcf1964))
* **web:** MSW handlers usam resolveApiBaseUrl em vez de localhost:8080 hardcoded ([a0b1eec](https://github.com/marcelinosandroni/consigport-platform/commit/a0b1eec2b8ed89bb8071d9fabb7975006de6ef18))


### Integração contínua

* **docs:** skip the AI log gate for Dependabot PRs. (Agent: OpenCode - DeepSeek V4.1 Flash) ([4f4e59f](https://github.com/marcelinosandroni/consigport-platform/commit/4f4e59f959011b01427c03f0c848c13bdfe4aa20))
* **e2e:** cache the browsers and run Chromium on PRs. (Agent: OpenCode - DeepSeek V4.1 Flash) ([6f04bd0](https://github.com/marcelinosandroni/consigport-platform/commit/6f04bd08e53e3daff74d16911228c476cf7b2bbe))
* **e2e:** install firefox for the new browser projects ([#91](https://github.com/marcelinosandroni/consigport-platform/issues/91)) ([964506f](https://github.com/marcelinosandroni/consigport-platform/commit/964506f54117babc258cfcac547df07866be11a2))
* **k6:** pass the version without the v prefix to setup-k6-action. (Agent: OpenCode - DeepSeek V4.1 Flash) ([28c6c3a](https://github.com/marcelinosandroni/consigport-platform/commit/28c6c3a4241a2de7a70bdbcdae957d1b0ca04625))
* **k6:** use the k6-version input of the setup action. (Agent: OpenCode - DeepSeek V4.1 Flash) ([0154399](https://github.com/marcelinosandroni/consigport-platform/commit/0154399dd394c13d9f9de2793b4ffca68a313ffb))
* skip the AI log for Dependabot and speed up the E2E job ([65f5e2f](https://github.com/marcelinosandroni/consigport-platform/commit/65f5e2f7af323f77ce5d6107709518e261c26341))
* skip the stack jobs when the PR does not touch the stack. (Agent: OpenCode - DeepSeek V4.1 Flash) ([9dbed6f](https://github.com/marcelinosandroni/consigport-platform/commit/9dbed6f37807e7bae173d009dd1d2a15426a668d))


### Build

* **deps:** bump actions/cache from 5 to 6 ([03112de](https://github.com/marcelinosandroni/consigport-platform/commit/03112de082b4be3bf1a53e883488cc98d66d67bc))
* **deps:** bump actions/cache from 5 to 6 ([fc039c9](https://github.com/marcelinosandroni/consigport-platform/commit/fc039c9affbf7ae6f1cc9e7d198d6f7afe6976d9))
* **deps:** bump actions/setup-node from 4 to 7 ([696b468](https://github.com/marcelinosandroni/consigport-platform/commit/696b4689707a751611884def0dc80d86ebef4ba3))
* **deps:** bump actions/setup-node from 4 to 7 ([b4868be](https://github.com/marcelinosandroni/consigport-platform/commit/b4868be037b45d49f9c385dee3f9dd26e2952420))
* **deps:** bump actions/setup-python from 6 to 7 ([d235b8d](https://github.com/marcelinosandroni/consigport-platform/commit/d235b8d6af65740c314920c02b95fa66ee91bdf1))
* **deps:** bump actions/setup-python from 6 to 7 ([fbe7357](https://github.com/marcelinosandroni/consigport-platform/commit/fbe7357f8eccf10bad4c105ab53f5902c39085dd))
* **deps:** bump actions/upload-artifact from 4 to 7 ([82c2c2e](https://github.com/marcelinosandroni/consigport-platform/commit/82c2c2eaa3204e4aec7f06b4c2a5c2d68c757160))
* **deps:** bump actions/upload-artifact from 4 to 7 ([5258cf2](https://github.com/marcelinosandroni/consigport-platform/commit/5258cf2827314b10617ab6858addcaa8766ed965))


### Documentação

* add app feature specs and screen inventory ([25ef37d](https://github.com/marcelinosandroni/consigport-platform/commit/25ef37dbf58b8d3f6669d4606fb45672d9a0045f))
* **ai-harness:** restore session 70 — the approved agenda table (task 5.11). ([#94](https://github.com/marcelinosandroni/consigport-platform/issues/94)) ([9db2cba](https://github.com/marcelinosandroni/consigport-platform/commit/9db2cba0ad46b34bdd76c93877ffa854daad13ab))
* **ai-log:** record the CD Develop jar fix in session 88. (Agent: Hermes - DeepSeek V4.1 Flash) ([d9c3f6b](https://github.com/marcelinosandroni/consigport-platform/commit/d9c3f6bf0b191fcad6038c177ae4e84e5d5964e7))
* **ai-log:** sessão [#91](https://github.com/marcelinosandroni/consigport-platform/issues/91) — promoção develop→main e Dockerfiles Java para o Render ([b50a101](https://github.com/marcelinosandroni/consigport-platform/commit/b50a10143c9a4dbdc3a87ff9fc8d4d522a372fe9))
* **ai-log:** use the required heading in session 89. (Agent: Hermes - DeepSeek V4.1 Flash) ([8a0d375](https://github.com/marcelinosandroni/consigport-platform/commit/8a0d37570532f2a53c93a63044dd793a2a4684f5))
* **architecture:** add the C4 views and the rendered architecture pages. (Agent: Hermes - DeepSeek V4.1 Flash) ([e20318f](https://github.com/marcelinosandroni/consigport-platform/commit/e20318f0e0fe70fd5a0094813756bd1889a3d255))
* **architecture:** adiciona validação técnica de decisões de infra e stack. ([bb4c20a](https://github.com/marcelinosandroni/consigport-platform/commit/bb4c20ac92f02e46d667112229f2df2c30276923))
* **design:** add the v2 navigable prototype and the Payroll Hub screens. (Agent: Hermes - DeepSeek V4.1 Flash) ([711f56c](https://github.com/marcelinosandroni/consigport-platform/commit/711f56c03671d5e09b20db784af68650ad46243e))
* **design:** add UX/UI review of Stitch prototype (project 7464737624277572032) ([997d8b1](https://github.com/marcelinosandroni/consigport-platform/commit/997d8b1bcef7ba86283841529a25fa05726ea094))
* **design:** archive the approved Stitch screens and the fidelity rule. ([631b63d](https://github.com/marcelinosandroni/consigport-platform/commit/631b63d9db916b79e1983ef344393566544fea7f))
* order AI usage log entry chronologically ([85cbaea](https://github.com/marcelinosandroni/consigport-platform/commit/85cbaeaf5d52201b2c6778ccdf971e5b647c51ef))
* **po:** add the acceptance matrix on the current develop. (Agent: OpenCode - DeepSeek V4.1 Flash) ([d33fd9a](https://github.com/marcelinosandroni/consigport-platform/commit/d33fd9a4ae3677d5f56bdede6c5059b3044d55f0))
* **PO:** matriz de critérios de aceitação (90 ACs) ([a0e1d5e](https://github.com/marcelinosandroni/consigport-platform/commit/a0e1d5ed58af590a31815af597e96c6b0c1fbeea))
* **po:** rebase the acceptance matrix onto the current develop. (Agent: OpenCode - DeepSeek V4.1 Flash) ([0664e1d](https://github.com/marcelinosandroni/consigport-platform/commit/0664e1d683ede9226abfc8d5a65e2e72147384c1))
* **presentation:** add the ConsigPort deck and the speaker script. (Agent: Hermes - DeepSeek V4.1 Flash) ([115840f](https://github.com/marcelinosandroni/consigport-platform/commit/115840f58b0e7fef7449a46eb09e84db45b9296e))
* **process:** orfao consigport-backend-2mdv excluido via API do Render. ([c5a2a8c](https://github.com/marcelinosandroni/consigport-platform/commit/c5a2a8c613b1fb49ce14a218b855688ce318fd6c))
* **process:** registro do deploy publico — Vercel (front) + Render (back). ([9594699](https://github.com/marcelinosandroni/consigport-platform/commit/95946990e34d0b219d3e94e92012f28b9cfcc865))
* **qa:** add E2E/functional test plan covering 100% of tech-challenge requirements ([2fff33e](https://github.com/marcelinosandroni/consigport-platform/commit/2fff33ead1fe7d894e65bd82f475e1279f05370c))
* **sdd:** close Phase 5 — experience as a product ([#96](https://github.com/marcelinosandroni/consigport-platform/issues/96)) ([c531316](https://github.com/marcelinosandroni/consigport-platform/commit/c53131604a8ae41ceeef5a161f48c42de6b71cee))
* **sdd:** phase 5 in execution — 5.1 and 5.6 done, seven parallel branches in flight. ([0c62df9](https://github.com/marcelinosandroni/consigport-platform/commit/0c62df9cc9119c0f8426daefd12de7cc2a1bd452))
* **sdd:** plan phase 5 — smart frontend wake UX, Stitch design, E2E, on-demand staging. ([#83](https://github.com/marcelinosandroni/consigport-platform/issues/83)) ([e3800c0](https://github.com/marcelinosandroni/consigport-platform/commit/e3800c0d058d8d10cd36778d99d30e5150999d0a))
* **spec:** add payroll hub panel, naming/domains and branch flow specs ([1227be8](https://github.com/marcelinosandroni/consigport-platform/commit/1227be855197fcbaee058acdc0a95f0db1cb323f))
* **spec:** refinamento PO — contratos de implementação das 8 specs em develop ([dc7f143](https://github.com/marcelinosandroni/consigport-platform/commit/dc7f1437e9359fc09e66d85cef5b2ad9f3d645d3))
* **specs:** plan phase 7 closing develop and reconcile the roadmap state. (Agent: Hermes - DeepSeek V4.1 Flash) ([e761837](https://github.com/marcelinosandroni/consigport-platform/commit/e76183705440eb6a694059bda9a1d5969cd7e001))
* **specs:** record phase 7 progress and the DEV deploy blocker ([a9ea4b6](https://github.com/marcelinosandroni/consigport-platform/commit/a9ea4b658881bea723131772c779223f4e09c4b4))
* **specs:** record phase 7 progress and the DEV deploy blocker. (Agent: Hermes - DeepSeek V4.1 Flash) ([ae5be4b](https://github.com/marcelinosandroni/consigport-platform/commit/ae5be4bd013ac39e0059643fd248c14050d238c4))
* **stack:** document the local aliases and record the 17/12 batch evidence. (Agent: Hermes - DeepSeek V4.1 Flash) ([1efca66](https://github.com/marcelinosandroni/consigport-platform/commit/1efca661fcd4c70c8c93344c94eb750f0ae0fa18))


### Diversos

* **cors:** trigger redeploy for CORS fix ([ca2e213](https://github.com/marcelinosandroni/consigport-platform/commit/ca2e2133e22a106fef54400449365cb70cdaf3df))
* **cors:** trigger redeploy for domain fix ([0f6963e](https://github.com/marcelinosandroni/consigport-platform/commit/0f6963efc9511e386f3884c559b7978b880c5a24))
* **deploy:** blueprint do backend e do mock da Central no Render. ([aa15534](https://github.com/marcelinosandroni/consigport-platform/commit/aa155343bddc26dbe3a2755c67b9338cd3c14577))
* **deploy:** corrige Dockerfiles, compose e .npmrc para deploy develop em Docker ([f30b88b](https://github.com/marcelinosandroni/consigport-platform/commit/f30b88bea170477b0f23287c509c709b14d6b6f5))
* **deploy:** nota da versão do Postgres no blueprint. (Agent: Hermes) ([9fe740f](https://github.com/marcelinosandroni/consigport-platform/commit/9fe740fea912adf2994172607992693e4e801f5c))
* **deploy:** reestrutura pastas e configura domínios dev ([d9b29aa](https://github.com/marcelinosandroni/consigport-platform/commit/d9b29aa0fa5845e523bfc4413341c841a2a33ba3))
* **deploy:** remove dev-only root vercel.json ([6ac8130](https://github.com/marcelinosandroni/consigport-platform/commit/6ac81307fc0078846fc70980034e3bc5f1e62ffb))
* **deploy:** remove dev-only root vercel.json ([d3d8055](https://github.com/marcelinosandroni/consigport-platform/commit/d3d805525a19e3a6d6f3ed3eecea205eacd666ba))
* **deploy:** renomeia o servico do backend para consigport-api no blueprint. ([463dafc](https://github.com/marcelinosandroni/consigport-platform/commit/463dafc36f56f1739bed1b6658bb6e5dded896da))
* **develop:** close phase 6 and the 17/12 batch (mock realistic, Payroll Hub v2, guided journey, local aliases) ([e4cc94f](https://github.com/marcelinosandroni/consigport-platform/commit/e4cc94f3b7d835b66a7b9042af6165ac2d334d48))
* **frontend:** build da Vercel com adapter Nitro (RSC via Build Output API). ([a436edc](https://github.com/marcelinosandroni/consigport-platform/commit/a436edc19cde0581050085a903e82cce888bcf62))
* **frontend:** ignora artefatos locais do Vercel CLI. (Agent: Hermes) ([f26e14f](https://github.com/marcelinosandroni/consigport-platform/commit/f26e14f034236fc7ec6e6fbf63d2090dcef254de))
* **frontend:** migrate from npm to pnpm ([f57cf4c](https://github.com/marcelinosandroni/consigport-platform/commit/f57cf4cb4ebbde2aed3ca1d15c501af3623e612f))
* **infra:** route the four local aliases through an nginx gateway on port 80. (Agent: Hermes - DeepSeek V4.1 Flash) ([9c239e5](https://github.com/marcelinosandroni/consigport-platform/commit/9c239e5f88e30faf840c0a9f6030f2d8a68cf1d2))
* **render:** infra de staging/dev no Render apontando para develop. ([bdd761b](https://github.com/marcelinosandroni/consigport-platform/commit/bdd761b33681560dd31dfc8b40fa7d9ca7977243))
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
