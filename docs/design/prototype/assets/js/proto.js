/* ─────────────────────────────────────────────────────────────
   Protótipo — interações de demonstração.
   Nenhuma regra de negócio aqui: apenas o comportamento visual
   que o protótipo precisa para ser simulado de ponta a ponta.
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var qs = new URLSearchParams(location.search);
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(v) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  /* ── 1. Autocomplete da busca ─────────────────────────────── */
  var FIXTURES = [
    { name: 'Maria Aparecida Santos', code: 'BEN-001', cpf: '•••.456.789-••', agreement: 'INSS' },
    { name: 'João Carlos Ferreira', code: 'BEN-REJ', cpf: '•••.112.334-••', agreement: 'GOVERNO' },
    { name: 'Ana Paula Ribeiro', code: 'BEN-MARGIN', cpf: '•••.908.771-••', agreement: 'INSS' },
    { name: 'Carlos Eduardo Lima', code: 'BEN-TIMEOUT', cpf: '•••.223.889-••', agreement: 'FORÇAS ARMADAS' }
  ];

  function initSearch() {
    var input = $('#search-input');
    var list = $('#search-results');
    var status = $('#search-status');
    if (!input || !list) return;

    var active = -1;
    var results = [];

    function render() {
      var term = input.value.trim();
      list.innerHTML = '';
      active = -1;
      if (term.length === 0) {
        status.textContent = 'Digite ao menos 2 caracteres para buscar.';
        list.hidden = true;
        return;
      }
      if (term.length < 2) {
        status.textContent = 'Digite ao menos 2 caracteres para buscar.';
        list.hidden = true;
        return;
      }
      var t = term.toLowerCase();
      results = FIXTURES.filter(function (f) {
        return f.name.toLowerCase().indexOf(t) >= 0 ||
          f.code.toLowerCase().indexOf(t) >= 0 ||
          f.cpf.indexOf(term) >= 0;
      });
      if (results.length === 0) {
        status.textContent = 'Nenhum beneficiário encontrado para "' + term + '".';
        list.hidden = true;
        return;
      }
      status.textContent = results.length + ' resultado(s). Use ↑ ↓ para navegar e Enter para abrir.';
      results.forEach(function (f, i) {
        var li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.tabIndex = -1;
        li.className = 'ac-item';
        li.innerHTML =
          '<span class="ac-avatar" aria-hidden="true">' + f.name.split(' ').map(function (p) { return p[0]; }).slice(0, 2).join('') + '</span>' +
          '<span class="ac-main"><strong>' + f.name + '</strong>' +
          '<span class="ac-sub"><span class="mono">' + f.code + '</span> · CPF ' + f.cpf + '</span></span>' +
          '<span class="badge badge-neutral">' + f.agreement + '</span>';
        li.addEventListener('click', function () { openBeneficiary(f.code); });
        list.appendChild(li);
      });
      list.hidden = false;
    }

    function highlight(n) {
      var items = $all('.ac-item', list);
      if (!items.length) return;
      active = (n + items.length) % items.length;
      items.forEach(function (el, i) {
        el.classList.toggle('is-active', i === active);
        el.setAttribute('aria-selected', i === active ? 'true' : 'false');
      });
    }

    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight(active + 1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); highlight(active - 1); }
      if (e.key === 'Escape') { list.hidden = true; status.textContent = ''; }
      if (e.key === 'Enter') {
        e.preventDefault();
        var chosen = active >= 0 ? results[active] : results[0];
        if (chosen) openBeneficiary(chosen.code);
      }
    });
    render();
  }

  function openBeneficiary(code) {
    location.href = 'autorizar.html?beneficiary=' + encodeURIComponent(code);
  }

  /* ── 2. Consentimento explícito ───────────────────────────── */
  function initConsent() {
    var box = $('#consent');
    var cta = $('#consent-cta');
    if (!box || !cta) return;
    function sync() {
      cta.disabled = !box.checked;
      cta.setAttribute('aria-disabled', box.checked ? 'false' : 'true');
    }
    box.addEventListener('change', sync);
    sync();
    cta.addEventListener('click', function () {
      if (!box.checked) return;
      location.href = 'agenda.html?beneficiary=' + encodeURIComponent(qs.get('beneficiary') || 'BEN-001');
    });
  }

  /* ── 3. Seleção de parcelas ───────────────────────────────── */
  function initAgenda() {
    var rows = $all('[data-installment]');
    if (!rows.length) return;
    var totalEl = $('#agenda-total');
    var countEl = $('#agenda-count');
    var cta = $('#agenda-cta');
    var formatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 });

    function sync() {
      var total = 0, count = 0;
      rows.forEach(function (r) {
        var cb = $('input[type="checkbox"]', r);
        if (cb && cb.checked && !cb.disabled) {
          total += Number(r.getAttribute('data-value'));
          count += 1;
          r.classList.add('is-selected');
        } else {
          r.classList.remove('is-selected');
        }
      });
      if (totalEl) totalEl.textContent = 'R$ ' + formatter.format(total);
      if (countEl) countEl.textContent = String(count);
      if (cta) {
        cta.setAttribute('aria-disabled', count ? 'false' : 'true');
        cta.classList.toggle('is-disabled', count === 0);
      }
    }
    rows.forEach(function (r) {
      var cb = $('input[type="checkbox"]', r);
      if (cb) cb.addEventListener('change', sync);
    });
    sync();
    if (cta) {
      cta.addEventListener('click', function () {
        if (cta.getAttribute('aria-disabled') === 'true') return;
        var ids = rows.filter(function (r) {
          var cb = $('input[type="checkbox"]', r);
          return cb && cb.checked && !cb.disabled;
        }).map(function (r) { return r.getAttribute('data-installment'); });
        location.href = 'simulador.html?beneficiary=' + encodeURIComponent(qs.get('beneficiary') || 'BEN-001') +
          '&installments=' + encodeURIComponent(ids.join(','));
      });
    }
  }

  /* ── 4. Simulador ─────────────────────────────────────────── */
  function initSimulator() {
    var slider = $('#sim-count');
    if (!slider) return;
    var current = 1480, rate = 1.85, term = 48;
    function sync() {
      var n = Number(slider.value);
      var newInstallment = 1137.2;
      var savingsMonth = current - newInstallment;
      var totalNow = current * term;
      var totalNew = newInstallment * n;
      var economy = totalNow - totalNew;
      var set = function (id, val) { var el = $('#' + id); if (el) el.textContent = val; };
      set('sim-installment', money(newInstallment));
      set('sim-savings-month', money(savingsMonth));
      set('sim-economy', money(economy));
      set('sim-count-out', n + ' de ' + term + ' parcelas');
      set('sim-rate-now', rate.toFixed(2).replace('.', ',') + '%');
      set('sim-rate-new', '1,19%');
      set('sim-total-now', money(totalNow));
      set('sim-total-new', money(totalNew));
    }
    slider.addEventListener('input', sync);
    sync();
  }

  /* ── 5. Status assíncrono ─────────────────────────────────── */
  function initStatus() {
    var badge = $('#status-badge');
    if (!badge) return;
    var preset = qs.get('state');
    var steps = [
      { key: 'pending', label: 'EM ANDAMENTO', cls: 'badge-warn', msg: 'A Central recebeu a operação. O protocolo já é válido e a conta é atualizada na conclusão.' },
      { key: 'completed', label: 'CONCLUÍDA', cls: 'badge-ok', msg: 'Operação concluída. A conta de recebimento foi atualizada.' }
    ];

    function paint(state) {
      badge.textContent = state.label;
      badge.className = 'badge ' + state.cls;
      var msg = $('#status-msg');
      if (msg) msg.textContent = state.msg;
      var live = $('#status-live');
      if (live) live.textContent = state.key === 'completed' ? 'poll encerrado' : 'polling a cada 2 s · Retry-After honrado';
      var done = $('#status-done');
      if (done) done.hidden = state.key !== 'completed';
      var pending = $('#status-pending');
      if (pending) pending.hidden = state.key !== 'pending';
    }

    if (preset === 'completed') { paint(steps[1]); return; }
    if (preset === 'rejected') {
      badge.textContent = 'REJEITADA';
      badge.className = 'badge badge-error';
      var m = $('#status-msg');
      if (m) m.textContent = 'A Central rejeitou a operação: parcela acima do limite de R$ 5.000,00. Nenhum valor foi movimentado.';
      var p = $('#status-pending'); if (p) p.hidden = true;
      return;
    }
    if (preset === 'forbidden') {
      badge.textContent = '403 · SEM AUTORIZAÇÃO';
      badge.className = 'badge badge-error';
      var m2 = $('#status-msg');
      if (m2) m2.textContent = 'Este beneficiário não autorizou a consulta da agenda. Volte para a etapa de autorização.';
      return;
    }
    if (preset === 'unavailable') {
      badge.textContent = '503 · CENTRAL INDISPONÍVEL';
      badge.className = 'badge badge-warn';
      var m3 = $('#status-msg');
      if (m3) m3.textContent = 'A Central não respondeu a tempo. A operação continua registrada e o worker retoma com backoff.';
      return;
    }
    paint(steps[0]);
    var timer = setTimeout(function () { paint(steps[1]); }, 4000);
    window.addEventListener('beforeunload', function () { clearTimeout(timer); });
  }

  /* ── 6. Console: chaos + log + modais ────────────────────── */
  function initConsole() {
    var chaos = $all('[data-chaos]');
    var active = $('#chaos-active');
    if (chaos.length && active) {
      function sync() {
        var on = chaos.filter(function (c) { return c.checked; });
        active.textContent = on.length === 0 ? 'Nenhum cenário ativo' : on.length + ' cenário(s) ativo(s)';
        active.className = 'badge ' + (on.length ? 'badge-warn' : 'badge-neutral');
      }
      chaos.forEach(function (c) { c.addEventListener('change', sync); });
      sync();
    }
    var stream = $('#log-stream');
    if (stream) {
      var paused = false;
      var btn = $('#log-pause');
      if (btn) btn.addEventListener('click', function () {
        paused = !paused;
        btn.textContent = paused ? 'Retomar stream' : 'Pausar stream';
        btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        var live = $('#log-live');
        if (live) { live.textContent = paused ? 'PAUSADO' : 'AO VIVO'; live.className = 'badge ' + (paused ? 'badge-neutral' : 'badge-ok'); }
      });
      setInterval(function () {
        if (paused) return;
        var paths = ['/beneficiarios/BEN-001/agenda', '/operacoes-portabilidade', '/autorizacoes', '/operacoes-portabilidade/PRT-20261207-0031'];
        var methods = ['GET', 'POST', 'GET', 'GET'];
        var codes = [200, 202, 201, 204];
        var i = Math.floor(Math.random() * paths.length);
        var now = new Date().toLocaleTimeString('pt-BR', { hour12: false });
        var row = document.createElement('div');
        row.className = 'logline';
        row.innerHTML = '<span class="muted">' + now + '</span><span class="m ' + methods[i] + '">' + methods[i] +
          '</span><span>' + paths[i] + '</span><span class="s-' + String(codes[i])[0] + 'xx">' + codes[i] +
          '</span><span class="muted">' + (12 + i * 9) + ' ms</span>';
        stream.prepend(row);
        while (stream.children.length > 60) stream.removeChild(stream.lastElementChild);
      }, 2600);
    }
    $all('[data-open-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dlg = document.getElementById(btn.getAttribute('data-open-modal'));
        if (dlg && dlg.showModal) dlg.showModal();
      });
    });
    $all('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    });
  }

  /* ── 7. Demo bar: trocar estado das telas ─────────────────── */
  function initDemoBar() {
    var bar = $('.demo-bar');
    if (!bar) return;
    document.body.classList.add('has-demo-bar');
    bar.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-demo-state]');
      if (!chip) return;
      var state = chip.getAttribute('data-demo-state');
      $all('[data-demo-state]', bar).forEach(function (c) {
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      var target = document.getElementById('demo-target-' + state);
      $all('[data-demo-variant]').forEach(function (el) {
        el.hidden = el.getAttribute('data-demo-variant') !== state;
      });
      if (target) target.hidden = false;
      if (state === 'loading') document.documentElement.setAttribute('data-loading', 'true');
      else document.documentElement.removeAttribute('data-loading');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    [initSearch, initConsent, initAgenda, initSimulator, initStatus, initConsole, initDemoBar].forEach(function (fn) {
      try { fn(); } catch (err) { console.warn(fn.name, err); }
    });
  });
})();
