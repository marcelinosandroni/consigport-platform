import { t } from '../i18n.ts'

interface MetricMinute {
  minuto: string
  count: number
}

interface MetricChartProps {
  minutes: MetricMinute[]
}

/**
 * Gráfico de barras: requisições por minuto dos últimos 15 minutos.
 * Sem biblioteca de gráficos: SVG direto sobre os tokens do tema.
 */
export default function MetricChart({ minutes }: MetricChartProps) {
  const width = Math.max(minutes.length * 34, 520)
  const height = 176
  const maxCount =
    Math.max(1, ...minutes.map((m) => m.count)) * 1.1
  const plotTop = 26
  const plotBottom = 156

  if (maxCount <= 1 && minutes.every((m) => m.count === 0)) {
    return (
      <section className="rounded-lg border border-border-subtle bg-surface-raised p-space-md">
        <h2 className="text-label-mono uppercase mb-space-sm">
          {t('chartTitle')}
        </h2>
        <p className="text-body-sm text-text-muted">{t('chartEmpty')}</p>
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-border-subtle bg-surface-raised p-space-md">
      <div className="flex items-center justify-between mb-space-sm">
        <h2 className="text-label-mono uppercase">{t('chartTitle')}</h2>
        <p className="text-body-sm text-text-muted">{t('chartWindow')}</p>
      </div>
      <div className="relative">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          fill="none"
          role="img"
          aria-label={t('chartTitle')}
        >
          {/* Grade horizontal */}
          <line
            x1={32}
            y1={plotBottom}
            x2={width - 24}
            y2={plotBottom}
            stroke="var(--color-border-subtle)"
            strokeWidth="1"
          />
          {[
            { label: '0', y: plotBottom },
            { label: String(Math.round(maxCount / 2)), y: (plotBottom + plotTop) / 2 },
            { label: String(Math.round(maxCount)), y: plotTop },
          ].map((tick, i) => (
            <g key={i}>
              <line
                x1={24}
                y1={tick.y}
                x2={32}
                y2={tick.y}
                stroke="var(--color-border-subtle)"
                strokeWidth="1"
              />
              <text
                x={16}
                y={tick.y + 4}
                fill="var(--color-text-muted)"
                fontFamily="var(--font-jetbrains-mono)"
                fontSize="11"
                textAnchor="end"
              >
                {tick.label}
              </text>
            </g>
          ))}
          {minutes.map((m, i) => {
            const x = 52 + i * ((width - 76) / minutes.length)
            const barWidth = ((width - 76) / minutes.length) * 0.62
            const barHeight = ((m.count / maxCount) * (plotBottom - plotTop)) || 2
            return (
              <g key={m.minuto}>
                <rect
                  x={x - barWidth / 2}
                  y={plotBottom - barHeight}
                  width={barWidth}
                  height={barHeight}
                  fill="var(--color-primary)"
                  className="hover:fill-[var(--color-primary-dim)] transition-colors"
                />
                <text
                  x={x}
                  y={plotBottom - barHeight - 6}
                  fill="var(--color-text-primary)"
                  fontFamily="var(--font-jetbrains-mono)"
                  fontSize="11"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {m.count}
                </text>
                <text
                  x={x}
                  y={plotBottom + 15}
                  fill="var(--color-text-muted)"
                  fontFamily="var(--font-jetbrains-mono)"
                  fontSize="11"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {m.minuto.slice(11, 16)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
