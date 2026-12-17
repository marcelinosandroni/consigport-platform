# Stack local com aliases

`docker compose up -d --build` sobe PostgreSQL, o mock da Central, o backend, os
dois frontends e o **gateway** de aliases na porta 80 (`docker/gateway/nginx.conf`).

## As quatro URLs

| URL | Serve | Upstream |
|---|---|---|
| `http://consigport.localhost` | app ConsigPort (Vite preview do RSC) | `frontend:80` |
| `http://payrollhub.localhost` | painel Payroll Hub | `central-convenios-mock-web:80` |
| `http://consigportapi.localhost` | API do backend; a raiz redireciona para `/swagger-ui.html` | `backend:8080` |
| `http://payrollhubapi.localhost` | mock da Central; a raiz redireciona para `/swagger-ui.html` | `central-convenios-mock-api:8081` |

O nginx escolhe o upstream pelo header `Host`. Nenhum serviço sabe do gateway:
o compose liga o `frontend` e os dois serviços de API na mesma rede `consigport-net`
e o `resolver 127.0.0.11` do Docker resolve os nomes.

## Nomes sem sufixo

`.localhost` (RFC 6761) já resolve para loopback no macOS e no Chrome. Para
digitar `consigport`, `payrollhub`, `consigportapi` e `payrollhubapi` sem sufixo:

```bash
sudo sh -c 'printf "127.0.0.1 consigport payrollhub consigportapi payrollhubapi\n" >> /etc/hosts'
```

## O bundle precisa saber a URL da API

`VITE_API_BASE_URL` é embutida no build. O `frontend/dist` do stack local é
construído apontando para o alias da API:

```bash
VITE_API_BASE_URL=http://consigportapi.localhost pnpm --dir frontend run build
```

O SSR (`vite preview` no container) também chama a API por esse nome: o compose
declara `extra_hosts: consigportapi.localhost:host-gateway` para o container
alcançar o gateway que está no host.

`CORS_ALLOWED_ORIGINS` inclui `http://consigport.localhost` por padrão.

## Mock determinístico para E2E

O processamento da operação aceita é aleatório de propósito (4 a 60 s, 25% de
falha transitória — ver `SDD/ARCHITECTURE.md`). A suíte não pode depender de
sorte: o perfil `e2e` (`central-convenios-mock-api/src/main/resources/application-e2e.yml`)
fixa a janela curta, zera as falhas e muda o delay de confirmação para 1 s.

```bash
SPRING_PROFILES_ACTIVE=e2e docker compose up -d --force-recreate central-convenios-mock-api
```

O CI sobe o mock com `--spring.profiles.active=e2e`.

## Rodar a suíte contra o stack dos aliases

```bash
cd frontend
E2E_BASE_URL=http://consigport.localhost npx playwright test --project=chromium e2e/happy-path
```
