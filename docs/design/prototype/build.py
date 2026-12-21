#!/usr/bin/env python3
"""Gera o protótipo navegável dos dois produtos.

Uso:  python3 build.py
Saída: consigport/*.html, payroll-hub/*.html, index.html
"""
import pathlib
import shutil

import screens_cp
import screens_ph

ROOT = pathlib.Path(__file__).parent
CP = ROOT / "consigport"
PH = ROOT / "payroll-hub"

STEPS = ["Buscar", "Autorizar", "Parcelas", "Enviar", "Acompanhar"]

HEAD = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="Protótipo navegável — ConsigPort / Payroll Hub">
<link rel="stylesheet" href="{asset}assets/css/app.css">
</head>
<body>
<a class="skip" href="#main">Ir para o conteúdo</a>
"""

TAIL = """
<script src="{asset}assets/js/proto.js" defer></script>
</body>
</html>
"""


def topbar_sistema(page):
    items = [
        ("busca.html", "Buscar"),
        ("minhas-operacoes.html", "Minhas operações"),
        ("atendimento.html", "Atendimento"),
    ]
    links = ""
    for href, label in items:
        cur = ' aria-current="page"' if href == page else ""
        links += f'<a href="{href}"{cur}>{label}</a>'
    return f"""
<header class="topbar">
  <div class="wrap topbar-inner">
    <a class="brand" href="index.html" aria-label="ConsigPort — apresentação">
      <span class="brand-mark" aria-hidden="true">CP</span>
      <span>ConsigPort</span>
    </a>
    <nav class="nav" aria-label="Navegação do sistema">{links}</nav>
    <div class="topbar-end">
      <a class="btn btn-ghost btn-sm" href="index.html">Apresentação</a>
      <a class="btn btn-secondary btn-sm" href="busca.html">Trocar beneficiário</a>
    </div>
  </div>
</header>
"""


def stepper(current):
    out = ""
    for i, label in enumerate(STEPS, start=1):
        if current is None:
            state = "todo"
        elif i < current:
            state = "done"
        elif i == current:
            state = "current"
        else:
            state = "todo"
        out += f'<li class="stepper-item" data-state="{state}"><span class="stepper-num">{i}</span>' \
               f'<span class="stepper-label">{label}</span></li>'
    return f"""
<div class="stepper"><div class="wrap"><ol class="stepper-list">{out}</ol></div></div>
"""


DEMO_CP = """
<div class="demo-bar" role="group" aria-label="Simulação de estados">
  <span>protótipo · simular estado</span>
  <span class="sep"></span>
  <a class="chip" href="status.html?state=pending">em andamento</a>
  <a class="chip" href="status.html?state=completed">concluída</a>
  <a class="chip" href="status.html?state=rejected">rejeitada</a>
  <a class="chip" href="status.html?state=forbidden">403 sem autorização</a>
  <a class="chip" href="status.html?state=unavailable">503 central fora</a>
  <span class="sep"></span>
  <a class="chip" href="index.html">apresentação</a>
</div>
"""

DEMO_PH = """
<div class="demo-bar" role="group" aria-label="Simulação">
  <span>protótipo · payroll hub</span>
  <span class="sep"></span>
  <a class="chip" href="chaos.html">cenários de falha</a>
  <a class="chip" href="log.html">log ao vivo</a>
  <span class="sep"></span>
  <a class="chip" href="../consigport/index.html">consigport</a>
  <a class="chip" href="../index.html">índice</a>
</div>
"""


def write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return len(content)


def build_cp():
    total = 0
    ns = {"SCREENS": screens_cp.SCREENS, "STEPS": STEPS}
    for filename, fn, title, step, group in screens_cp.SCREENS:
        body = fn()
        if filename == "index.html":
            html = HEAD.format(title=title, asset="../") + body + TAIL.format(asset="../")
            total += write(CP / filename, html)
            continue
        shell = topbar_sistema(filename)
        if step:
            shell += stepper(step)
        html = (HEAD.format(title=title + " · ConsigPort", asset="../") + shell + body
                + DEMO_CP + TAIL.format(asset="../"))
        total += write(CP / filename, html)
    return total


def build_ph():
    total = 0
    for filename, fn, title, _group in screens_ph.SCREENS:
        body = fn()
        side = screens_ph.sidebar(filename)
        parts = []
        for h, l, _k in screens_ph.NAV:
            cur = ' aria-current="page"' if h == filename else ''
            parts.append(f'<a href="{h}"{cur}>{l}</a>')
        mob = '<nav class="mobile-nav" aria-label="Seções do painel">' + "".join(parts) + "</nav>"
        html = (HEAD.format(title=title + " · Payroll Hub", asset="../")
                + f'<div class="console">{side}<div class="console-main">{mob}{body}</div></div>'
                + DEMO_PH + TAIL.format(asset="../"))
        total += write(PH / filename, html)
    return total


PORTAL = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ConsigPort · protótipo dos dois produtos</title>
<link rel="stylesheet" href="assets/css/app.css">
</head>
<body>
<a class="skip" href="#main">Ir para o conteúdo</a>
<header class="topbar">
  <div class="wrap topbar-inner">
    <span class="brand"><span class="brand-mark" aria-hidden="true">CP</span><span>Protótipo</span></span>
    <div class="topbar-end">
      <a class="btn btn-secondary btn-sm" href="consigport/index.html">ConsigPort</a>
      <a class="btn btn-primary btn-sm" href="payroll-hub/dashboard.html">Payroll Hub</a>
    </div>
  </div>
</header>

<main id="main" class="wrap" style="padding-block:var(--s-2xl)">
  <div class="stack-lg">
    <div class="stack">
      <p class="label label-accent">Dois produtos, um design system</p>
      <h1 class="h1">Protótipo navegável</h1>
      <p class="lead">O ConsigPort é a jornada do titular (apresentação → sistema). O Payroll Hub é o console
        da Central simulada. Cada produto tem sua própria navegação, e os dois compartilham os mesmos tokens.</p>
    </div>

    <div class="grid g2">
      <section class="card stack">
        <p class="label label-accent">Produto 1</p>
        <h2 class="h2">ConsigPort</h2>
        <p class="body">Landing de apresentação separada do sistema interno. Entrada pelo titular, sem login.</p>
        <ol class="stack" style="list-style:none;padding:0;font-size:14px">
          <li><span class="mono accent">A</span> Apresentação · <a class="accent" href="consigport/index.html">index.html</a></li>
          <li><span class="mono accent">1</span> Buscar · <a href="consigport/busca.html">busca.html</a></li>
          <li><span class="mono accent">2</span> Autorizar · <a href="consigport/autorizar.html">autorizar.html</a></li>
          <li><span class="mono accent">3</span> Parcelas · <a href="consigport/agenda.html">agenda.html</a></li>
          <li><span class="mono accent">3b</span> Simular · <a href="consigport/simulador.html">simulador.html</a></li>
          <li><span class="mono accent">4</span> Enviar · <a href="consigport/portabilidade.html">portabilidade.html</a></li>
          <li><span class="mono accent">5</span> Acompanhar · <a href="consigport/status.html">status.html</a></li>
          <li><span class="mono accent">→</span> Auditoria · <a href="consigport/auditoria.html">auditoria.html</a></li>
          <li><span class="mono accent">→</span> Histórico · <a href="consigport/minhas-operacoes.html">minhas-operacoes.html</a></li>
          <li><span class="mono accent">→</span> Suporte · <a href="consigport/atendimento.html">atendimento.html</a></li>
        </ol>
        <a class="btn btn-primary" href="consigport/index.html">Abrir ConsigPort</a>
      </section>

      <section class="card stack">
        <p class="label label-accent">Produto 2</p>
        <h2 class="h2">Payroll Hub</h2>
        <p class="body">Console da Central de Convênios simulada: telemetria, cadastros, caos e log.</p>
        <ol class="stack" style="list-style:none;padding:0;font-size:14px">
          <li><span class="mono accent">1</span> Dashboard · <a href="payroll-hub/dashboard.html">dashboard.html</a></li>
          <li><span class="mono accent">2</span> Beneficiários · <a href="payroll-hub/beneficiarios.html">beneficiarios.html</a></li>
          <li><span class="mono accent">3</span> Convênios · <a href="payroll-hub/convenios.html">convenios.html</a></li>
          <li><span class="mono accent">4</span> Parcelas · <a href="payroll-hub/parcelas.html">parcelas.html</a></li>
          <li><span class="mono accent">5</span> Autorizações · <a href="payroll-hub/autorizacoes.html">autorizacoes.html</a></li>
          <li><span class="mono accent">6</span> Simulação de falhas · <a href="payroll-hub/chaos.html">chaos.html</a></li>
          <li><span class="mono accent">7</span> Log · <a href="payroll-hub/log.html">log.html</a></li>
        </ol>
        <a class="btn btn-primary" href="payroll-hub/dashboard.html">Abrir Payroll Hub</a>
      </section>
    </div>

    <div class="card">
      <p class="label" style="margin-bottom:var(--s-sm)">Como percorrer</p>
      <ol class="stack body" style="padding-left:18px;list-style:decimal">
        <li>ConsigPort: comece na apresentação, clique em <strong>Entrar no sistema</strong> e busque <span class="mono">BEN-001</span>.</li>
        <li>Autorize com o checkbox desmarcado (o botão só habilita depois), selecione 3 parcelas e continue.</li>
        <li>No status, use a barra inferior para simular <span class="mono">pendente</span>, <span class="mono">concluída</span>,
          <span class="mono">rejeitada</span>, <span class="mono">403</span> e <span class="mono">503</span>.</li>
        <li>Payroll Hub: dashboards, cadastros com modal, cenários de caos e log com stream pausável.</li>
      </ol>
    </div>
  </div>
</main>
<script src="assets/js/proto.js" defer></script>
</body>
</html>
"""


def main():
    for d in (CP, PH):
        if d.exists():
            shutil.rmtree(d)
    size_cp = build_cp()
    size_ph = build_ph()
    size_index = write(ROOT / "index.html", PORTAL)
    print(f"consigport: {size_cp:,} bytes em {len(screens_cp.SCREENS)} páginas")
    print(f"payroll-hub: {size_ph:,} bytes em {len(screens_ph.SCREENS)} páginas")
    print(f"index: {size_index:,} bytes")


if __name__ == "__main__":
    main()
