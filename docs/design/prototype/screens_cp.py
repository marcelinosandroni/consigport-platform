"""Telas do ConsigPort (jornada do titular) — protótipo navegável.

Cada função devolve o corpo da página; o shell (topbar, stepper, demo bar)
é montado em build.py.
"""

BRAND = """
<a class="brand" href="../index.html" aria-label="ConsigPort — início">
  <span class="brand-mark" aria-hidden="true">CP</span>
  <span>ConsigPort</span>
</a>
"""

# ── Landing (apresentação do produto) ────────────────────────────────────────
def landing():
    return """
<header class="topbar">
  <div class="wrap topbar-inner">
    <a class="brand" href="index.html" aria-label="ConsigPort — início">
      <span class="brand-mark" aria-hidden="true">CP</span>
      <span>ConsigPort</span>
    </a>
    <nav class="nav" aria-label="Seções">
      <a href="#como-funciona">Como funciona</a>
      <a href="#seguranca">Segurança</a>
      <a href="#operadores">Para operadores</a>
    </nav>
    <div class="topbar-end">
      <a class="btn btn-ghost btn-sm" href="../payroll-hub/dashboard.html">Payroll Hub</a>
      <a class="btn btn-primary btn-sm" href="busca.html">Entrar no sistema</a>
    </div>
  </div>
</header>

<main id="main">
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="stack-lg">
        <p class="eyebrow label label-accent">Portabilidade de convênios consignados</p>
        <h1 class="display">Do consentimento à conclusão, sem papelada.</h1>
        <p class="lead">O titular encontra o benefício, autoriza a consulta, escolhe as parcelas e acompanha
          a portabilidade até a conta de recebimento ser atualizada — com trilha de auditoria imutável.</p>
        <div class="row">
          <a class="btn btn-primary btn-lg" href="busca.html">Encontrar meu benefício</a>
          <a class="btn btn-secondary btn-lg" href="#como-funciona">Ver como funciona</a>
        </div>
        <ul class="row" style="gap:var(--s-lg);list-style:none;padding:0">
          <li class="label">Sem senha</li>
          <li class="label">Sem cadastro</li>
          <li class="label">Aceite digital registrado</li>
        </ul>
      </div>

      <div class="panel" style="padding:var(--s-lg)">
        <div class="row-between" style="margin-bottom:var(--s-md)">
          <span class="label">Operação · PRT-20261207-0031</span>
          <span class="badge badge-ok"><span class="dot"></span>Concluída</span>
        </div>
        <div class="stack">
          <div class="row-between"><span class="small">Beneficiário</span><span class="mono">BEN-001 · INSS</span></div>
          <hr class="divider">
          <div class="row-between"><span class="small">Parcela atual</span><span class="mono">R$ 1.480,00</span></div>
          <div class="row-between"><span class="small">Nova parcela</span><span class="mono mint">R$ 1.137,20</span></div>
          <div class="row-between"><span class="small">Economia mensal</span><span class="mono mint">R$ 342,80</span></div>
          <hr class="divider">
          <div class="row-between"><span class="small">CET</span><span class="mono">1,85% → 1,19%</span></div>
          <div class="row-between"><span class="small">Conta de recebimento</span><span class="mono">Itaú · 1234 · 55678-9</span></div>
        </div>
        <div class="banner banner-accent" style="margin-top:var(--s-md)">
          <span class="mono" style="font-size:11px">IDEMPOTENCY-KEY</span>
          <span class="mono" style="font-size:11px;margin-left:auto">k10-3313274-0</span>
        </div>
        <p class="small" style="margin-top:var(--s-md)">Tela de demonstração com dados fictícios.</p>
      </div>
    </div>
  </section>

  <section class="section" id="como-funciona">
    <div class="wrap">
      <div class="section-head">
        <p class="label label-accent">Fluxo</p>
        <h2 class="h2">Três etapas até a conclusão</h2>
        <p class="body">Sem formulário em papel: o consentimento é digital e cada evento da operação fica registrado.</p>
      </div>
      <div class="grid g3">
        <article class="step-card">
          <span class="step-num">01</span>
          <h3 class="h3">Autorizar</h3>
          <p class="body">O opt-in digital libera a consulta da agenda de descontos do beneficiário.</p>
        </article>
        <article class="step-card">
          <span class="step-num">02</span>
          <h3 class="h3">Escolher parcelas</h3>
          <p class="body">Apenas parcelas elegíveis entram na seleção, com simulação de economia antes de enviar.</p>
        </article>
        <article class="step-card">
          <span class="step-num">03</span>
          <h3 class="h3">Acompanhar</h3>
          <p class="body">Protocolo imediato, acompanhamento assíncrono e trilha de auditoria consultável.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="seguranca">
    <div class="wrap">
      <div class="section-head">
        <p class="label label-accent">Garantias</p>
        <h2 class="h2">O que sustenta a operação</h2>
      </div>
      <div class="grid g4">
        <article class="card">
          <p class="label">Integridade</p>
          <h3 class="h3" style="margin:6px 0">Assinatura HMAC-SHA256</h3>
          <p class="body">Toda requisição à Central é assinada e verificada, com janela de ±300 s contra replay.</p>
        </article>
        <article class="card">
          <p class="label">Idempotência</p>
          <h3 class="h3" style="margin:6px 0">Nenhum envio duplicado</h3>
          <p class="body">Reenviar não cria uma segunda operação: a chave é validada por constraint no banco.</p>
        </article>
        <article class="card">
          <p class="label">Auditoria</p>
          <h3 class="h3" style="margin:6px 0">Trilha append-only</h3>
          <p class="body">Eventos não podem ser reescritos nem apagados — nem por um bug da aplicação.</p>
        </article>
        <article class="card">
          <p class="label">Transparência</p>
          <h3 class="h3" style="margin:6px 0">Protocolo desde o primeiro segundo</h3>
          <p class="body">A resposta é 202 com protocolo; o estado terminal chega por acompanhamento.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="operadores">
    <div class="wrap row-between">
      <div class="stack" style="max-width:640px">
        <p class="label label-accent">Payroll Hub</p>
        <h2 class="h2">Para quem opera a Central</h2>
        <p class="body">O painel da Central de Convênios simulada: telemetria, cadastros, simulação de falhas e log de requisições em tempo real.</p>
      </div>
      <a class="btn btn-secondary btn-lg" href="../payroll-hub/dashboard.html">Abrir Payroll Hub</a>
    </div>
  </section>

  <footer class="footer">
    <div class="wrap row-between">
      <span>ConsigPort · plataforma de portabilidade de convênios</span>
      <span class="mono">v2 · protótipo</span>
    </div>
  </footer>
</main>
"""


def busca():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-2xl)">
  <div class="stack-lg" style="max-width:760px">
    <div class="stack">
      <p class="label label-accent">Jornada do titular</p>
      <h1 class="h1">Encontre seu benefício</h1>
      <p class="body">Busque pelo código do beneficiário, CPF ou nome. Sem cadastro, sem senha.</p>
    </div>

    <form class="stack" role="search" onsubmit="return false">
      <div class="field">
        <label for="search-input">Código do beneficiário, CPF ou nome</label>
        <div class="row" style="gap:var(--s-sm)">
          <input class="input" id="search-input" name="q" type="search" autocomplete="off"
                 placeholder="BEN-001, 123.456.789-00 ou Maria Aparecida"
                 aria-describedby="search-status" aria-controls="search-results">
          <button class="btn btn-primary" type="submit">Pesquisar</button>
        </div>
        <p class="hint" id="search-status" role="status" aria-live="polite">Digite ao menos 2 caracteres para buscar.</p>
      </div>
      <ul id="search-results" role="listbox" aria-label="Beneficiários encontrados" hidden
          style="border:1px solid var(--border-subtle);border-radius:var(--r-lg);overflow:hidden;background:var(--surface)"></ul>
    </form>

    <div class="row-between">
      <button class="btn btn-secondary btn-sm" type="button" data-open-modal="modal-avancada">Pesquisa avançada</button>
      <a class="btn btn-ghost btn-sm" href="../payroll-hub/dashboard.html">Sou operador da Central</a>
    </div>

    <div class="card">
      <p class="label" style="margin-bottom:var(--s-sm)">Beneficiários de demonstração</p>
      <div class="row" style="gap:var(--s-sm)">
        <span class="badge">BEN-001 · caminho feliz</span>
        <span class="badge">BEN-REJ · rejeitado por margem</span>
        <span class="badge">BEN-MARGIN · acima do limite</span>
        <span class="badge">BEN-TIMEOUT · timeout da Central</span>
      </div>
      <p class="small" style="margin-top:var(--s-md)">Use um deles para percorrer o fluxo inteiro no protótipo.</p>
    </div>
  </div>
</main>

<dialog class="modal" id="modal-avancada" aria-labelledby="avancada-title">
  <div class="modal-head">
    <h2 class="h3" id="avancada-title">Pesquisa avançada</h2>
    <button class="icon-btn" type="button" data-close-modal aria-label="Fechar">✕</button>
  </div>
  <form class="modal-body" onsubmit="return false">
    <div class="field"><label for="adv-code">Código do beneficiário</label>
      <input class="input input-mono" id="adv-code" placeholder="BEN-001"></div>
    <div class="field"><label for="adv-cpf">CPF</label>
      <input class="input input-mono" id="adv-cpf" placeholder="000.000.000-00" inputmode="numeric"></div>
    <div class="field"><label for="adv-name">Nome completo</label>
      <input class="input" id="adv-name" placeholder="Maria Aparecida"></div>
    <label class="check"><input type="checkbox" id="adv-consent"> Apenas com autorização ativa</label>
  </form>
  <div class="modal-foot">
    <button class="btn btn-ghost" type="button" data-close-modal>Cancelar</button>
    <button class="btn btn-primary" type="button" data-close-modal>Pesquisar</button>
  </div>
</dialog>
"""


def autorizar():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="grid g-side">
    <section class="stack-lg">
      <div class="stack">
        <p class="label label-accent">Etapa 2 de 5</p>
        <h1 class="h1">Autorizar o convênio</h1>
        <p class="body">O consentimento libera a consulta da agenda de descontos deste beneficiário.
          Você pode revogar depois, na tela de minhas operações.</p>
      </div>

      <div class="card fixture">
        <div class="grid g2" style="gap:var(--s-md)">
          <div><p class="label">Beneficiário</p><p class="mono">BEN-001 · Maria Aparecida Santos</p></div>
          <div><p class="label">Convênio</p><p class="mono">AGR-001 · INSS</p></div>
          <div><p class="label">CPF</p><p class="mono">•••.456.789-••</p></div>
          <div><p class="label">Situação</p><p><span class="badge badge-ok"><span class="dot"></span>Elegível</span></p></div>
        </div>
      </div>

      <div class="stack">
        <p class="label">Termos</p>
        <div class="card card-tight body" style="max-height:180px;overflow:auto">
          <p>Ao autorizar, o titular concorda com a consulta da agenda de descontos junto à Central de
            Convênios, exclusivamente para fins de portabilidade, e com o registro do consentimento na
            trilha de auditoria da plataforma.</p>
          <p style="margin-top:10px">Nenhum valor é movimentado nesta etapa. A portabilidade só é enviada
            depois da escolha das parcelas e da confirmação da conta de recebimento.</p>
        </div>
        <label class="check">
          <input type="checkbox" id="consent">
          <span>Li e autorizo a consulta da minha agenda de descontos. <span class="mono">(opt-in explícito)</span></span>
        </label>
      </div>

      <div class="row">
        <button class="btn btn-primary btn-lg" id="consent-cta" type="button" disabled aria-disabled="true">
          Autorizar e continuar →
        </button>
        <a class="btn btn-ghost" href="busca.html">Trocar beneficiário</a>
      </div>
    </section>

    <aside class="stack">
      <div class="card">
        <p class="label" style="margin-bottom:var(--s-sm)">O que acontece agora</p>
        <ol class="stack" style="list-style:none;padding:0">
          <li class="body"><span class="mono accent">01</span> Registro do consentimento com data e origem.</li>
          <li class="body"><span class="mono accent">02</span> Consulta da agenda na Central.</li>
          <li class="body"><span class="mono accent">03</span> Seleção das parcelas elegíveis.</li>
        </ol>
      </div>
      <div class="banner"><span class="mono" style="font-size:11px">LGPD</span>
        <span class="small">O consentimento é registrado como evento imutável na auditoria.</span></div>
    </aside>
  </div>
</main>
"""


def agenda():
    rows = [
        ("PAR-001", "12/01/2027", 375.00, True),
        ("PAR-002", "12/02/2027", 375.00, True),
        ("PAR-003", "12/03/2027", 375.00, True),
        ("PAR-004", "12/04/2027", 375.00, False),
        ("PAR-005", "12/05/2027", 375.00, True),
    ]
    body = ""
    for pid, due, value, eligible in rows:
        badge = ('<span class="badge badge-ok">Elegível</span>' if eligible
                 else '<span class="badge badge-neutral">Não elegível</span>')
        check = ('<input type="checkbox" aria-label="Selecionar ' + pid + '">' if eligible
                 else '<input type="checkbox" disabled aria-label="' + pid + ' não elegível">')
        body += f"""
        <tr data-installment="{pid}" data-value="{value}">
          <td>{check}</td>
          <td class="mono">{pid}</td>
          <td>{due}</td>
          <td class="mono">R$ {value:,.2f}</td>
          <td>{badge}</td>
          <td class="small">{'Em aberto' if eligible else 'Fora da janela de portabilidade'}</td>
        </tr>"""
    return f"""
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="stack-lg">
    <div class="row-between">
      <div class="stack">
        <p class="label label-accent">Etapa 3 de 5</p>
        <h1 class="h1">Agenda de descontos</h1>
        <p class="body">Selecione as parcelas elegíveis. Só elas podem ser portadas.</p>
      </div>
      <span class="badge">BEN-001 · AGR-001</span>
    </div>

    <div class="grid g-side" style="align-items:start">
      <div class="card card-flush">
        <div class="table-scroll">
          <table class="table">
            <caption class="sr-only">Parcelas do convênio AGR-001</caption>
            <thead><tr>
              <th scope="col" style="width:44px"><span class="sr-only">Selecionar</span></th>
              <th scope="col">Parcela</th><th scope="col">Vencimento</th>
              <th scope="col">Valor</th><th scope="col">Situação</th><th scope="col">Observação</th>
            </tr></thead>
            <tbody>{body}
            </tbody>
          </table>
        </div>
      </div>

      <aside class="stack">
        <div class="card card-accent">
          <p class="label">Resumo da seleção</p>
          <p class="metric-value" id="agenda-total">R$ 0,00</p>
          <p class="small"><span id="agenda-count">0</span> parcela(s) selecionada(s)</p>
          <hr class="divider" style="margin-block:var(--s-md)">
          <a class="btn btn-primary btn-block" id="agenda-cta" href="#" aria-disabled="true">Continuar →</a>
          <a class="btn btn-ghost btn-block" href="simulador.html?beneficiary=BEN-001" style="margin-top:8px">Simular economia antes</a>
        </div>
        <div class="banner"><span class="mono" style="font-size:11px">REGRA</span>
          <span class="small">Parcela acima de R$ 5.000,00 é recusada pela Central no envio.</span></div>
      </aside>
    </div>
  </div>
</main>
"""


def simulador():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="stack-lg" style="max-width:900px;margin-inline:auto">
    <div class="stack">
      <p class="label label-accent">Etapa 3 de 5 · simulação</p>
      <h1 class="h1">Simule sua economia</h1>
      <p class="body">Compare a parcela atual com a proposta do credor cessionário antes de enviar.</p>
    </div>

    <div class="grid g2">
      <div class="card">
        <p class="label">Credor atual</p>
        <p class="metric-value" id="sim-total-now">R$ 71.040,00</p>
        <div class="stack" style="margin-top:var(--s-md)">
          <div class="row-between"><span class="small">Parcela</span><span class="mono">R$ 1.480,00</span></div>
          <div class="row-between"><span class="small">CET</span><span class="mono" id="sim-rate-now">1,85%</span></div>
          <div class="row-between"><span class="small">Prazo</span><span class="mono">48 meses</span></div>
        </div>
      </div>
      <div class="card card-accent">
        <p class="label label-accent">Proposta ConsigPort</p>
        <p class="metric-value mint" id="sim-total-new">R$ 54.585,60</p>
        <div class="stack" style="margin-top:var(--s-md)">
          <div class="row-between"><span class="small">Parcela</span><span class="mono" id="sim-installment">R$ 1.137,20</span></div>
          <div class="row-between"><span class="small">CET</span><span class="mono mint" id="sim-rate-new">1,19%</span></div>
          <div class="row-between"><span class="small">Prazo</span><span class="mono">48 meses</span></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="row-between" style="margin-bottom:var(--s-md)">
        <div><p class="label">Parcelas a portar</p>
          <p class="body" id="sim-count-out">48 de 48 parcelas</p></div>
        <div style="text-align:right"><p class="label">Economia total</p>
          <p class="metric-value mint" id="sim-economy">R$ 16.454,40</p></div>
      </div>
      <div class="field">
        <label for="sim-count">Quantidade de parcelas (48 disponíveis)</label>
        <input class="input" type="range" id="sim-count" min="1" max="48" value="48" step="1">
        <p class="hint">Economia mensal estimada: <span class="mono mint" id="sim-savings-month">R$ 342,80</span></p>
      </div>
    </div>

    <div class="row">
      <a class="btn btn-primary btn-lg" href="portabilidade.html?beneficiary=BEN-001">Continuar para portabilidade</a>
      <a class="btn btn-ghost" href="agenda.html?beneficiary=BEN-001">Alterar parcelas</a>
    </div>
  </div>
</main>
"""


def portabilidade():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="grid g-side" style="align-items:start">
    <section class="stack-lg">
      <div class="stack">
        <p class="label label-accent">Etapa 4 de 5</p>
        <h1 class="h1">Solicitar portabilidade</h1>
        <p class="body">Confirme a conta de recebimento e envie. A Central confirma em alguns segundos.</p>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:var(--s-md)">
          <p class="label">Parcelas selecionadas</p>
          <a class="btn btn-ghost btn-sm" href="agenda.html?beneficiary=BEN-001">Alterar parcelas</a>
        </div>
        <div class="stack">
          <div class="row-between"><span class="mono">PAR-001 · AGR-001</span><span class="mono">R$ 375,00</span></div>
          <div class="row-between"><span class="mono">PAR-002 · AGR-001</span><span class="mono">R$ 375,00</span></div>
          <div class="row-between"><span class="mono">PAR-005 · AGR-001</span><span class="mono">R$ 375,00</span></div>
          <hr class="divider">
          <div class="row-between"><strong>Total</strong><strong class="mono">R$ 1.125,00 /mês</strong></div>
        </div>
      </div>

      <form class="card stack" onsubmit="return false">
        <p class="label">Conta de recebimento</p>
        <div class="grid g3">
          <div class="field"><label for="bank">Banco</label>
            <select class="select" id="bank">
              <option>Itaú Unibanco</option><option>Banco do Brasil</option>
              <option>Caixa Econômica</option><option>Bradesco</option><option>Santander</option>
            </select></div>
          <div class="field"><label for="branch">Agência</label>
            <input class="input input-mono" id="branch" value="1234" inputmode="numeric" maxlength="6"></div>
          <div class="field"><label for="account">Conta</label>
            <input class="input input-mono" id="account" value="55678-9" inputmode="numeric" maxlength="14"></div>
        </div>
        <div class="field"><label for="holder">Credor cessionário</label>
          <input class="input" id="holder" value="ConsigPort" readonly></div>
        <p class="hint">A conta é atualizada pela Central só depois da confirmação. Nada é movimentado no envio.</p>
      </form>

      <div class="row">
        <button class="btn btn-primary btn-lg" type="button"
                onclick="location.href='status.html?state=pending'">Enviar operação</button>
        <a class="btn btn-ghost" href="agenda.html?beneficiary=BEN-001">Cancelar</a>
      </div>
    </section>

    <aside class="stack">
      <div class="card">
        <p class="label">Chave de idempotência</p>
        <p class="mono" style="margin-top:6px">k10-3313274-0</p>
        <p class="small" style="margin-top:var(--s-sm)">Gerada a cada tentativa. Reenviar não duplica a operação.</p>
      </div>
      <div class="stack">
        <div class="banner"><span class="mono" style="font-size:11px">PROTOCOLO</span>
          <span class="small">Resposta imediata 202 com protocolo; o estado terminal chega por acompanhamento.</span></div>
        <div class="banner"><span class="mono" style="font-size:11px">INTEGRIDADE</span>
          <span class="small">Requisição assinada com HMAC-SHA256 e janela de ±300 s contra replay.</span></div>
      </div>
    </aside>
  </div>
</main>
"""


def status():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="stack-lg" style="max-width:840px;margin-inline:auto">
    <div class="row-between">
      <div class="stack">
        <p class="label label-accent">Etapa 5 de 5</p>
        <h1 class="h1">Status da operação</h1>
        <p class="body mono" style="font-size:13px">PRT-20261207-0031</p>
      </div>
      <span class="badge" id="status-badge">EM ANDAMENTO</span>
    </div>

    <div class="card">
      <p class="body" id="status-msg" role="status" aria-live="polite">
        A Central recebeu a operação. O protocolo já é válido e a conta é atualizada na conclusão.</p>
      <p class="small" id="status-live" style="margin-top:var(--s-sm)">polling a cada 2 s · Retry-After honrado</p>

      <div id="status-pending" class="stack" style="margin-top:var(--s-lg)">
        <div class="row-between"><span class="small">Próxima consulta</span><span class="mono">2 s</span></div>
        <div class="row-between"><span class="small">Tentativas</span><span class="mono">3 de 10</span></div>
      </div>

      <div id="status-done" class="stack" style="margin-top:var(--s-lg)" hidden>
        <div class="row-between"><span class="small">Conta de recebimento</span><span class="mono">Itaú · 1234 · 55678-9</span></div>
        <div class="row-between"><span class="small">Concluída em</span><span class="mono">07/12/2026 14:32</span></div>
      </div>

      <hr class="divider" style="margin-block:var(--s-lg)">
      <div class="row">
        <a class="btn btn-primary" href="auditoria.html?operation=PRT-20261207-0031">Ver trilha de auditoria</a>
        <button class="btn btn-secondary" type="button">Baixar comprovante</button>
        <a class="btn btn-ghost" href="minhas-operacoes.html">Minhas operações</a>
      </div>
    </div>

    <div class="grid g3">
      <div class="card card-tight"><p class="label">Parcelas</p><p class="mono">3 · R$ 1.125,00</p></div>
      <div class="card card-tight"><p class="label">Economia mensal</p><p class="mono mint">R$ 342,80</p></div>
      <div class="card card-tight"><p class="label">Idempotência</p><p class="mono">k10-3313274-0</p></div>
    </div>
  </div>
</main>
"""


def auditoria():
    events = [
        ("1", "14:31:02", "AUTHORIZATION_REGISTERED", "Consentimento registrado · BEN-001 / AGR-001"),
        ("2", "14:31:03", "AGENDA_QUERIED", "Agenda consultada na Central · 5 parcelas, 4 elegíveis"),
        ("3", "14:31:40", "OPERATION_CREATED", "Operação criada · 3 parcelas · R$ 1.125,00"),
        ("4", "14:31:41", "CENTRAL_ACCEPTED", "202 Accepted · protocolo PRT-20261207-0031"),
        ("5", "14:31:47", "STATUS_PENDING", "204 No Content · Retry-After: 2"),
        ("6", "14:32:04", "OPERATION_COMPLETED", "CONFIRMADA · conta de recebimento atualizada"),
    ]
    items = ""
    for seq, when, kind, desc in events:
        items += f"""
        <li class="tl-item">
          <div class="tl-head">
            <span class="tl-seq">#{seq} · {when}</span>
            <span class="mono" style="font-size:12px">{kind}</span>
          </div>
          <p class="tl-body">{desc}</p>
        </li>"""
    return f"""
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="stack-lg">
    <div class="row-between">
      <div class="stack">
        <p class="label label-accent">Auditoria</p>
        <h1 class="h1">Trilha de eventos</h1>
        <p class="body mono" style="font-size:13px">PRT-20261207-0031</p>
      </div>
      <div class="row">
        <button class="btn btn-secondary btn-sm" type="button">Exportar JSON</button>
        <a class="btn btn-ghost btn-sm" href="status.html?state=completed">Voltar ao status</a>
      </div>
    </div>

    <div class="grid g-side" style="align-items:start">
      <div class="card">
        <ol class="timeline">{items}
        </ol>
      </div>
      <aside class="stack">
        <div class="card">
          <p class="label">Integridade</p>
          <p class="small" style="margin-top:6px">Cada evento guarda o hash do anterior. A tabela recusa UPDATE e DELETE.</p>
          <p class="hash" style="margin-top:var(--s-sm)">0x9f4a…c812</p>
        </div>
        <div class="card">
          <p class="label">Resumo</p>
          <div class="stack" style="margin-top:var(--s-sm)">
            <div class="row-between"><span class="small">Eventos</span><span class="mono">6</span></div>
            <div class="row-between"><span class="small">Duração</span><span class="mono">62 s</span></div>
            <div class="row-between"><span class="small">Estado final</span><span class="badge badge-ok">Concluída</span></div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</main>
"""


def minhas_operacoes():
    rows = [
        ("PRT-20261207-0031", "07/12/2026", "3", "R$ 1.125,00", "Concluída", "badge-ok"),
        ("PRT-20261204-0018", "04/12/2026", "2", "R$ 750,00", "Rejeitada", "badge-error"),
        ("PRT-20261130-0007", "30/11/2026", "1", "R$ 375,00", "Em andamento", "badge-warn"),
    ]
    body = ""
    for proto, when, n, total, state, cls in rows:
        body += f"""
        <tr>
          <td class="mono">{proto}</td>
          <td>{when}</td>
          <td class="num">{n}</td>
          <td class="mono">{total}</td>
          <td><span class="badge {cls}">{state}</span></td>
          <td><a class="btn btn-ghost btn-sm" href="auditoria.html?operation={proto}">Ver trilha</a></td>
        </tr>"""
    return f"""
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="stack-lg">
    <div class="row-between">
      <div class="stack">
        <p class="label label-accent">Histórico</p>
        <h1 class="h1">Minhas operações</h1>
        <p class="body">Todas as portabilidades deste beneficiário, com a trilha de cada uma.</p>
      </div>
      <div class="row">
        <select class="select" aria-label="Filtrar por status" style="min-height:36px;width:auto">
          <option>Todos os status</option><option>Concluída</option>
          <option>Em andamento</option><option>Rejeitada</option>
        </select>
        <span class="badge">BEN-001</span>
      </div>
    </div>

    <div class="card card-flush">
      <div class="table-scroll">
        <table class="table">
          <caption class="sr-only">Operações do beneficiário BEN-001</caption>
          <thead><tr>
            <th scope="col">Protocolo</th><th scope="col">Data</th><th scope="col">Parcelas</th>
            <th scope="col">Valor</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Ações</span></th>
          </tr></thead>
          <tbody>{body}
          </tbody>
        </table>
      </div>
    </div>

    <div class="stack">
      <p class="label">Estado vazio (quando não há operações)</p>
      <div class="state">
        <p class="state-title">Nenhuma operação por aqui</p>
        <p class="small">Quando você enviar a primeira portabilidade, ela aparece nesta lista com a trilha completa.</p>
        <a class="btn btn-primary btn-sm" href="busca.html">Começar uma portabilidade</a>
      </div>
    </div>
  </div>
</main>
"""


def atendimento():
    return """
<main id="main" class="wrap" style="padding-block:var(--s-xl)">
  <div class="grid g-side" style="align-items:start">
    <section class="stack-lg">
      <div class="stack">
        <p class="label label-accent">Suporte</p>
        <h1 class="h1">Atendimento</h1>
        <p class="body">Assistente do ConsigPort. Ele consulta o estado real da operação — não inventa número.</p>
      </div>

      <div class="card stack" style="min-height:340px">
        <div class="stack" id="chat-log">
          <div class="banner"><span class="mono" style="font-size:11px">IA</span>
            <span>Olá, Maria. Sua operação PRT-20261207-0031 foi concluída hoje às 14:32 e a conta de recebimento já foi atualizada. Quer ver a trilha?</span></div>
          <div class="banner" style="justify-content:flex-end"><span>Quero o comprovante.</span></div>
          <div class="banner"><span class="mono" style="font-size:11px">IA</span>
            <span>O comprovante em PDF é gerado a partir da trilha de auditoria. Posso abrir a trilha agora.</span></div>
        </div>
        <form class="row" style="gap:var(--s-sm);margin-top:auto" onsubmit="return false">
          <input class="input" placeholder="Escreva sua mensagem" aria-label="Mensagem">
          <button class="btn btn-primary" type="submit">Enviar</button>
        </form>
      </div>
    </section>

    <aside class="stack">
      <div class="card">
        <p class="label">Atalhos</p>
        <div class="stack" style="margin-top:var(--s-sm)">
          <a class="btn btn-secondary btn-block btn-sm" href="status.html?state=completed">Status da última operação</a>
          <a class="btn btn-secondary btn-block btn-sm" href="auditoria.html?operation=PRT-20261207-0031">Trilha de auditoria</a>
          <a class="btn btn-secondary btn-block btn-sm" href="minhas-operacoes.html">Minhas operações</a>
        </div>
      </div>
      <div class="banner"><span class="mono" style="font-size:11px">LIMITE</span>
        <span class="small">O assistente não altera operação: ele lê o estado e encaminha para o humano.</span></div>
    </aside>
  </div>
</main>
"""


SCREENS = [
    # (arquivo, função, título, passo do stepper (1-based) ou None, grupo)
    ("index.html", landing, "ConsigPort — portabilidade de convênios", None, "produto"),
    ("busca.html", busca, "Buscar beneficiário", 1, "sistema"),
    ("autorizar.html", autorizar, "Autorizar convênio", 2, "sistema"),
    ("agenda.html", agenda, "Agenda de descontos", 3, "sistema"),
    ("simulador.html", simulador, "Simular economia", 3, "sistema"),
    ("portabilidade.html", portabilidade, "Solicitar portabilidade", 4, "sistema"),
    ("status.html", status, "Status da operação", 5, "sistema"),
    ("auditoria.html", auditoria, "Trilha de eventos", None, "sistema"),
    ("minhas-operacoes.html", minhas_operacoes, "Minhas operações", None, "sistema"),
    ("atendimento.html", atendimento, "Atendimento", None, "sistema"),
]
