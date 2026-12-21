"""Telas do Payroll Hub (console da Central de Convênios simulada)."""

NAV = [
    ("dashboard.html", "Dashboard", "visão geral"),
    ("beneficiarios.html", "Beneficiários", "cadastro"),
    ("convenios.html", "Convênios", "cadastro"),
    ("parcelas.html", "Parcelas", "cadastro"),
    ("autorizacoes.html", "Autorizações", "cadastro"),
    ("chaos.html", "Simulação de falhas", "chaos"),
    ("log.html", "Log de requisições", "stream"),
]


def sidebar(current):
    items = ""
    for href, label, key in NAV:
        cur = ' aria-current="page"' if href == current else ''
        items += f'<a class="side-link" href="{href}"{cur}>{label}<span class="side-key">{key}</span></a>'
    return f"""
<aside class="sidebar">
  <a class="brand" href="../index.html" aria-label="Payroll Hub — início">
    <span class="brand-mark" aria-hidden="true">PH</span>
    <span>Payroll Hub</span>
  </a>
  <p class="brand-sub" style="margin-top:6px">Central de convênios · mock</p>
  <nav class="side-group" aria-label="Seções do painel">{items}</nav>
  <div class="side-group">
    <a class="side-link" href="../consigport/index.html">ConsigPort (titular)<span class="side-key">↗</span></a>
    <a class="side-link" href="../index.html">Voltar ao índice</a>
  </div>
  <div class="banner banner-warn" style="margin-top:var(--s-lg)">
    <span class="mono" style="font-size:10px">AMBIENTE</span>
    <span class="small">DEV · MOCK. Não afeta produção.</span>
  </div>
</aside>
"""


def head(title, subtitle, actions=""):
    return f"""
<header class="console-head">
  <div class="wrap">
    <div class="row-between">
      <div class="stack">
        <p class="label label-accent">Payroll Hub</p>
        <h1 class="h2">{title}</h1>
        <p class="small">{subtitle}</p>
      </div>
      <div class="row">{actions}</div>
    </div>
  </div>
</header>"""


def dashboard():
    kpis = [
        ("Requisições hoje", "1.284", "+12% vs ontem", "mint"),
        ("Latência p50", "42 ms", "-4 ms", ""),
        ("Latência p95", "118 ms", "+6 ms", "danger"),
        ("Polls ativos", "7", "em execução", ""),
    ]
    kpi_html = ""
    for label, value, delta, tone in kpis:
        kpi_html += f"""
      <div class="kpi">
        <p class="label">{label}</p>
        <p class="kpi-value">{value}</p>
        <p class="kpi-delta {tone}">{delta}</p>
      </div>"""
    events = [
        ("14:31:58", "GET", "/beneficiarios/BEN-001/agenda", "200", "38 ms"),
        ("14:31:52", "POST", "/operacoes-portabilidade", "202", "61 ms"),
        ("14:31:47", "GET", "/operacoes-portabilidade/PRT-20261207-0031", "204", "29 ms"),
        ("14:31:40", "POST", "/autorizacoes", "201", "44 ms"),
    ]
    ev_html = ""
    for when, m, path, code, ms in events:
        ev_html += f"""
      <div class="logline">
        <span class="muted">{when}</span><span class="m {m}">{m}</span>
        <span>{path}</span><span class="s-{code[0]}xx">{code}</span><span class="muted">{ms}</span>
      </div>"""
    return f"""
{head("Dashboard", "Monitoramento da Central de Convênios simulada em tempo real.",
      '<span class="badge badge-ok"><span class="dot"></span>Telemetria ativa</span>'
      '<span class="badge">janela 30 min</span>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack-lg">
    <div class="kpi-grid">{kpi_html}
    </div>

    <div class="grid g-side" style="align-items:start">
      <div class="card">
        <div class="row-between"><p class="label">Requisições por minuto · últimos 30 min</p>
          <span class="badge">pico 64 req/min</span></div>
        <svg class="spark" viewBox="0 0 600 90" preserveAspectRatio="none" role="img"
             aria-label="Série de requisições por minuto nos últimos 30 minutos">
          <polyline fill="none" stroke="#baf336" stroke-width="2"
            points="0,72 40,64 80,70 120,52 160,58 200,40 240,46 280,30 320,38 360,24 400,34 440,20 480,26 520,14 560,20 600,10"/>
          <polyline fill="rgba(186,243,54,0.10)" stroke="none"
            points="0,72 40,64 80,70 120,52 160,58 200,40 240,46 280,30 320,38 360,24 400,34 440,20 480,26 520,14 560,20 600,10 600,90 0,90"/>
        </svg>
        <p class="hint">Amostra: 30 pontos · 1 min cada. p95 calculado sobre 1.284 requisições.</p>
      </div>

      <div class="stack">
        <div class="card">
          <div class="row-between"><p class="label">Saúde dos serviços</p><span class="badge badge-ok">3/3</span></div>
          <div class="stack" style="margin-top:var(--s-md)">
            <div class="row-between"><span class="small">API mock</span><span class="badge badge-ok">UP · 42 ms</span></div>
            <div class="row-between"><span class="small">Frontend ConsigPort</span><span class="badge badge-ok">UP · 89 ms</span></div>
            <div class="row-between"><span class="small">Banco de dados</span><span class="badge badge-ok">UP · 12 ms</span></div>
          </div>
        </div>
        <div class="card">
          <div class="row-between"><p class="label">Cenários ativos</p>
            <a class="btn btn-ghost btn-sm" href="chaos.html">Abrir →</a></div>
          <p class="badge badge-neutral" id="chaos-active" style="margin-top:var(--s-md)">Nenhum cenário ativo</p>
        </div>
      </div>
    </div>

    <div class="card card-flush">
      <div class="row-between" style="padding:var(--s-md) var(--s-lg)">
        <p class="label">Últimos eventos · stream HTTP</p>
        <span class="badge badge-ok"><span class="dot"></span>Ao vivo</span>
      </div>
      <hr class="divider">
      {ev_html}
    </div>
    <p class="small">Dados de demonstração: as métricas vêm do SSE do mock em execução, não deste HTML.</p>
  </div>
</div>
"""


def _table(headers, rows, caption):
    th = "".join(f'<th scope="col">{h}</th>' for h in headers)
    tr = ""
    for r in rows:
        tr += "<tr>" + "".join(f'<td class="{c}">{v}</td>' for c, v in r) + "</tr>"
    return f"""
<div class="card card-flush">
  <div class="table-scroll">
    <table class="table">
      <caption class="sr-only">{caption}</caption>
      <thead><tr>{th}</tr></thead>
      <tbody>{tr}</tbody>
    </table>
  </div>
</div>"""


def beneficiarios():
    rows = [
        [("mono", "BEN-001"), ("", "Maria Aparecida Santos"), ("mono", "•••.456.789-••"), ("", "INSS"), ("", '<span class="badge badge-ok">Ativo</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button> <button class="btn btn-ghost btn-sm danger">Remover</button>')],
        [("mono", "BEN-REJ"), ("", "João Carlos Ferreira"), ("mono", "•••.112.334-••"), ("", "GOVERNO"), ("", '<span class="badge badge-ok">Ativo</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button> <button class="btn btn-ghost btn-sm danger">Remover</button>')],
        [("mono", "BEN-MARGIN"), ("", "Ana Paula Ribeiro"), ("mono", "•••.908.771-••"), ("", "INSS"), ("", '<span class="badge badge-ok">Ativo</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button> <button class="btn btn-ghost btn-sm danger">Remover</button>')],
        [("mono", "BEN-TIMEOUT"), ("", "Carlos Eduardo Lima"), ("mono", "•••.223.889-••"), ("", "FORÇAS ARMADAS"), ("", '<span class="badge badge-warn">Fixture</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button> <button class="btn btn-ghost btn-sm danger">Remover</button>')],
    ]
    return f"""
{head("Beneficiários", "Cadastro de beneficiários usado pelos cenários de demonstração.",
      '<button class="btn btn-secondary btn-sm" type="button">Resetar fixtures</button>'
      '<button class="btn btn-primary btn-sm" type="button" data-open-modal="modal-novo">+ Novo beneficiário</button>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack">
    <div class="row">
      <input class="input" placeholder="Buscar por código, nome ou CPF" aria-label="Buscar beneficiário" style="max-width:320px">
      <span class="badge">4 registros</span>
    </div>
    {_table(["Código", "Nome", "CPF", "Convênio", "Situação", "Ações"], rows, "Beneficiários cadastrados")}
  </div>
</div>

<dialog class="modal" id="modal-novo" aria-labelledby="novo-title">
  <div class="modal-head">
    <h2 class="h3" id="novo-title">Novo beneficiário</h2>
    <button class="icon-btn" type="button" data-close-modal aria-label="Fechar">✕</button>
  </div>
  <div class="modal-body">
    <div class="field"><label for="nb-code">Código</label><input class="input input-mono" id="nb-code" placeholder="BEN-002"></div>
    <div class="field"><label for="nb-name">Nome completo</label><input class="input" id="nb-name" placeholder="Nome do beneficiário"></div>
    <div class="field"><label for="nb-cpf">CPF</label><input class="input input-mono" id="nb-cpf" placeholder="000.000.000-00"></div>
    <div class="field"><label for="nb-agr">Convênio</label>
      <select class="select" id="nb-agr"><option>AGR-001 · INSS</option><option>AGR-002 · GOVERNO</option></select></div>
  </div>
  <div class="modal-foot">
    <button class="btn btn-ghost" type="button" data-close-modal>Cancelar</button>
    <button class="btn btn-primary" type="button" data-close-modal>Salvar</button>
  </div>
</dialog>
"""


def convenios():
    rows = [
        [("mono", "AGR-001"), ("", "INSS"), ("mono", "1,85%"), ("", "48"), ("", '<span class="badge badge-ok">Ativo</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button>')],
        [("mono", "AGR-002"), ("", "GOVERNO"), ("mono", "2,10%"), ("", "36"), ("", '<span class="badge badge-ok">Ativo</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button>')],
        [("mono", "AGR-003"), ("", "FORÇAS ARMADAS"), ("mono", "1,95%"), ("", "60"), ("", '<span class="badge badge-warn">Em revisão</span>'), ("", '<button class="btn btn-ghost btn-sm">Editar</button>')],
    ]
    return f"""
{head("Convênios", "Convênios disponíveis para portabilidade e o teto de parcela por convênio.",
      '<button class="btn btn-primary btn-sm" type="button" data-open-modal="modal-novo">+ Novo convênio</button>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack">
    {_table(["Código", "Nome", "CET", "Prazo", "Situação", "Ações"], rows, "Convênios cadastrados")}
    <div class="banner banner-warn"><span class="mono" style="font-size:11px">GUARDA</span>
      <span class="small">Convênio com parcela vinculada não pode ser removido: a remoção exige desvincular ou arquivar.</span></div>
  </div>
</div>

<dialog class="modal" id="modal-novo" aria-labelledby="novo-title">
  <div class="modal-head"><h2 class="h3" id="novo-title">Novo convênio</h2>
    <button class="icon-btn" type="button" data-close-modal aria-label="Fechar">✕</button></div>
  <div class="modal-body">
    <div class="field"><label for="nc-code">Código</label><input class="input input-mono" id="nc-code" placeholder="AGR-004"></div>
    <div class="field"><label for="nc-name">Nome</label><input class="input" id="nc-name" placeholder="Nome do convênio"></div>
    <div class="field"><label for="nc-cet">CET (%)</label><input class="input input-mono" id="nc-cet" placeholder="1,85"></div>
    <div class="field"><label for="nc-limit">Teto de parcela (R$)</label><input class="input input-mono" id="nc-limit" placeholder="5000,00"></div>
  </div>
  <div class="modal-foot">
    <button class="btn btn-ghost" type="button" data-close-modal>Cancelar</button>
    <button class="btn btn-primary" type="button" data-close-modal>Salvar</button>
  </div>
</dialog>
"""


def parcelas():
    rows = []
    for i, (pid, agr, due, value, st) in enumerate([
        ("PAR-001", "AGR-001", "12/01/2027", "375,00", "ABERTA"),
        ("PAR-002", "AGR-001", "12/02/2027", "375,00", "ABERTA"),
        ("PAR-004", "AGR-001", "12/04/2027", "375,00", "FECHADA"),
        ("PAR-005", "AGR-001", "12/05/2027", "375,00", "ABERTA"),
        ("PAR-901", "AGR-002", "10/01/2027", "620,00", "ABERTA"),
    ]):
        badge = ('<span class="badge badge-ok">Aberta</span>' if st == "ABERTA"
                 else '<span class="badge badge-neutral">Fechada</span>')
        rows.append([("mono", pid), ("mono", agr), ("", due), ("mono", "R$ " + value),
                     ("", badge), ("", f'<button class="btn btn-ghost btn-sm" data-toggle-parcela="{pid}">'
                                   + ("Fechar" if st == "ABERTA" else "Reabrir") + "</button>")])
    return f"""
{head("Parcelas", "Parcelas da agenda de cada convênio. Abrir/fechar muda a elegibilidade na portabilidade.",
      '<span class="badge">5 registros</span>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack">
    {_table(["Parcela", "Convênio", "Vencimento", "Valor", "Status", "Ação"], rows, "Parcelas por convênio")}
    <div class="banner"><span class="mono" style="font-size:11px">EFEITO</span>
      <span class="small">Parcela FECHADA não aparece como elegível na agenda do ConsigPort.</span></div>
  </div>
</div>
"""


def autorizacoes():
    rows = [
        [("mono", "BEN-001"), ("mono", "AGR-001"), ("", "05/12/2026 09:12"), ("", '<span class="badge badge-ok">Ativa</span>'), ("", '<button class="btn btn-ghost btn-sm danger">Revogar</button>')],
        [("mono", "BEN-REJ"), ("mono", "AGR-002"), ("", "03/12/2026 16:40"), ("", '<span class="badge badge-ok">Ativa</span>'), ("", '<button class="btn btn-ghost btn-sm danger">Revogar</button>')],
        [("mono", "BEN-REJ"), ("mono", "AGR-001"), ("", "28/11/2026 11:02"), ("", '<span class="badge badge-neutral">Revogada</span>'), ("", "—")],
    ]
    return f"""
{head("Autorizações", "Opt-in registrado por beneficiário e convênio. Revogar bloqueia a consulta da agenda.",
      '<button class="btn btn-primary btn-sm" type="button" data-open-modal="modal-nova">+ Nova autorização</button>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack">
    {_table(["Beneficiário", "Convênio", "Registrada em", "Status", "Ação"], rows, "Autorizações registradas")}
    <div class="banner banner-warn"><span class="mono" style="font-size:11px">LGPD</span>
      <span class="small">A revogação é um evento novo na trilha — o consentimento original nunca é apagado.</span></div>
  </div>
</div>

<dialog class="modal" id="modal-nova" aria-labelledby="nova-title">
  <div class="modal-head"><h2 class="h3" id="nova-title">Nova autorização</h2>
    <button class="icon-btn" type="button" data-close-modal aria-label="Fechar">✕</button></div>
  <div class="modal-body">
    <div class="field"><label for="na-ben">Beneficiário</label><input class="input input-mono" id="na-ben" placeholder="BEN-001"></div>
    <div class="field"><label for="na-agr">Convênio</label><input class="input input-mono" id="na-agr" placeholder="AGR-001"></div>
    <p class="hint">A criação é assinada com HMAC-SHA256 pelo mock, igual à Central real.</p>
  </div>
  <div class="modal-foot">
    <button class="btn btn-ghost" type="button" data-close-modal>Cancelar</button>
    <button class="btn btn-primary" type="button" data-close-modal>Registrar</button>
  </div>
</dialog>
"""


def chaos():
    scenarios = [
        ("Latência artificial (+2 s)", "Atrasa toda resposta da Central em 2 s para exercitar timeout e backoff."),
        ("Erro 500 no envio", "Força 500 em POST /operacoes-portabilidade nas próximas 3 chamadas."),
        ("204 eterno no polling", "A Central nunca confirma: o cliente precisa honrar Retry-After e desistir com estado pendente."),
        ("Rejeição por margem", "Toda operação volta REJEITADA com motivo de margem insuficiente."),
        ("Assinatura inválida", "Recusa requisições cuja assinatura não confere (401), simulando relógio fora da janela."),
    ]
    rows = ""
    for i, (name, desc) in enumerate(scenarios):
        rows += f"""
      <div class="toggle">
        <div>
          <p class="h3" style="font-size:15px">{name}</p>
          <p class="small">{desc}</p>
        </div>
        <label class="switch">
          <input type="checkbox" data-chaos aria-label="Ativar cenário: {name}">
          <span></span>
        </label>
      </div>"""
    return f"""
{head("Simulação de falhas", "Cenários de caos aplicados em DEV. Nada disso existe em produção.",
      '<span class="badge badge-neutral" id="chaos-active">Nenhum cenário ativo</span>'
      '<button class="btn btn-secondary btn-sm" type="button">Limpar todos</button>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="grid g-side" style="align-items:start">
    <div class="card" style="padding-block:0">{rows}
    </div>
    <aside class="stack">
      <div class="card">
        <p class="label">Impacto</p>
        <div class="stack" style="margin-top:var(--s-sm)">
          <div class="row-between"><span class="small">Endpoint afetado</span><span class="mono">/operacoes-portabilidade</span></div>
          <div class="row-between"><span class="small">Operações em voo</span><span class="mono">3</span></div>
          <div class="row-between"><span class="small">Expira em</span><span class="mono">até limpar</span></div>
        </div>
      </div>
      <div class="banner banner-warn"><span class="mono" style="font-size:11px">PRODUÇÃO</span>
        <span class="small">Com MOCK_PANEL_ENABLED=false o painel responde 404 — não há risco de caos em produção.</span></div>
      <a class="btn btn-secondary btn-block" href="log.html">Ver o efeito no log →</a>
    </aside>
  </div>
</div>
"""


def log():
    rows = [
        ("14:31:58", "GET", "/beneficiarios/BEN-001/agenda", "200", "38 ms"),
        ("14:31:52", "POST", "/operacoes-portabilidade", "202", "61 ms"),
        ("14:31:47", "GET", "/operacoes-portabilidade/PRT-20261207-0031", "204", "29 ms"),
        ("14:31:40", "POST", "/autorizacoes", "201", "44 ms"),
        ("14:31:33", "GET", "/beneficiarios/BEN-MARGIN/agenda", "200", "33 ms"),
        ("14:31:27", "POST", "/operacoes-portabilidade", "422", "58 ms"),
        ("14:31:21", "GET", "/health", "200", "9 ms"),
    ]
    body = ""
    for when, m, path, code, ms in rows:
        body += f"""
      <div class="logline">
        <span class="muted">{when}</span><span class="m {m}">{m}</span>
        <span>{path}</span><span class="s-{code[0]}xx">{code}</span><span class="muted">{ms}</span>
      </div>"""
    return f"""
{head("Log de requisições", "Últimas 100 chamadas recebidas pela Central, com filtro e stream ao vivo.",
      '<span class="badge badge-ok" id="log-live"><span class="dot"></span>AO VIVO</span>'
      '<button class="btn btn-secondary btn-sm" id="log-pause" type="button" aria-pressed="false">Pausar stream</button>')}
<div class="wrap" style="padding-block:var(--s-lg)">
  <div class="stack">
    <div class="row">
      <select class="select" aria-label="Filtrar método" style="min-height:36px;width:auto">
        <option>Método: todos</option><option>GET</option><option>POST</option></select>
      <select class="select" aria-label="Filtrar status" style="min-height:36px;width:auto">
        <option>Status: todos</option><option>2xx</option><option>4xx</option><option>5xx</option></select>
      <input class="input" placeholder="Filtrar por path" aria-label="Filtrar por path" style="max-width:280px">
      <span class="badge">100 últimos</span>
    </div>
    <div class="card card-flush">
      <div class="row" style="padding:10px 12px;border-bottom:1px solid var(--border-subtle);font-family:var(--font-mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">
        <span style="width:88px">Hora</span><span style="width:62px">Método</span>
        <span style="flex:1">Path</span><span style="width:56px">Status</span><span style="width:64px">Tempo</span>
      </div>
      <div id="log-stream">{body}
      </div>
    </div>
    <p class="small">Retenção em memória: 100 requisições. O log não persiste — reiniciar o mock zera.</p>
  </div>
</div>
"""


SCREENS = [
    ("dashboard.html", dashboard, "Dashboard", "visão geral"),
    ("beneficiarios.html", beneficiarios, "Beneficiários", "cadastro"),
    ("convenios.html", convenios, "Convênios", "cadastro"),
    ("parcelas.html", parcelas, "Parcelas", "cadastro"),
    ("autorizacoes.html", autorizacoes, "Autorizações", "cadastro"),
    ("chaos.html", chaos, "Simulação de falhas", "chaos"),
    ("log.html", log, "Log de requisições", "stream"),
]
