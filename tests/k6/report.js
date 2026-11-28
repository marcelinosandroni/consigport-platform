// @ts-check

/**
 * The shared report of the performance tests.
 *
 * The summary of k6 is a JSON document; the phase asks for a report a human
 * can open, so the numbers that matter — the thresholds, the latency
 * percentiles and the share of failed requests — are rendered as HTML.
 *
 * @param {{ metrics: Record<string, { values?: Record<string, number> } | undefined>, root_group?: { checks?: Array<{ passes?: number, fails?: number }> } }} summary
 * @returns {string} the HTML of the report
 */
export function htmlReport(summary) {
  const metric = (name) => summary.metrics[name]?.values ?? {}

  const duration = metric('http_req_duration')
  const failed = metric('http_req_failed')
  const requests = metric('http_reqs')
  const accepted = metric('operations_accepted')
  const refused = metric('requests_refused')

  const checks = summary.root_group?.checks ?? []
  const passed = checks.reduce((total, check) => total + (check.passes ?? 0), 0)
  const failedChecks = checks.reduce((total, check) => total + (check.fails ?? 0), 0)

  const row = (name, value) => `<tr><th scope="row">${name}</th><td>${value}</td></tr>`
  const percent = (value) => `${((value ?? 0) * 100).toFixed(2)}%`
  const millis = (value) => `${(value ?? 0).toFixed(0)} ms`

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Relatório de performance — ConsigPort</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 2rem; color: #101828; }
      h1 { font-size: 1.5rem; }
      table { border-collapse: collapse; margin-top: 1rem; }
      th, td { border: 1px solid #d0d5dd; padding: 0.5rem 0.75rem; text-align: left; }
      th[scope="row"] { font-weight: 600; }
    </style>
  </head>
  <body>
    <h1>Relatório de performance</h1>
    <p>${requests.count ?? 0} requisições · ${(requests.rate ?? 0).toFixed(2)} req/s · ${passed} verificações approve, ${failedChecks} reprovadas.</p>
    <table>
      <tbody>
        ${row('Requisições', requests.count ?? 0)}
        ${row('Taxa de requisições falhas', percent(failed.rate))}
        ${row('Latência média', millis(duration.avg))}
        ${row('Latência p(95)', millis(duration['p(95)']))}
        ${row('Latência p(99)', millis(duration['p(99)']))}
        ${row('Latência máxima', millis(duration.max))}
        ${row('Operações aceitas', accepted.count ?? 0)}
        ${row('Operações recusadas', refused.count ?? 0)}
      </tbody>
    </table>
  </body>
</html>
`
}
