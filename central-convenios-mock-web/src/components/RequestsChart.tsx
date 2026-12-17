import { useMemo } from "react";

/**
 * A curva do painel: requisições por minuto na janela da API.
 *
 * O desenho é o do Stitch — linha com área suave, eixo Y com quatro marcas,
 * eixo X com as pontas da janela — mas os pontos são os que a API devolve em
 * `/_panel/metrics`. Não inventamos série de latência: o p50 e o p95 vivem nos
 * KPIs, e o gráfico mostra o que existe minuto a minuto.
 */
export function RequestsChart({
  buckets,
  label,
  legend,
}: {
  readonly buckets: readonly { minuto: string; count: number }[];
  readonly label: string;
  readonly legend: string;
}) {
  const W = 800;
  const H = 220;
  const PAD_L = 44;
  const PAD_B = 26;
  const PAD_T = 10;

  const { pontos, area, max, marcas } = useMemo(() => {
    const maximo = Math.max(1, ...buckets.map((b) => b.count));
    const topo = Math.ceil(maximo / 5) * 5 || 5;
    const n = Math.max(1, buckets.length - 1);
    const pts = buckets.map((b, i) => {
      const x = PAD_L + (i / n) * (W - PAD_L - 8);
      const y = PAD_T + (1 - b.count / topo) * (H - PAD_T - PAD_B);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const areaPath =
      pts.length > 1
        ? `M ${PAD_L},${H - PAD_B} L ${pts.join(" L ")} L ${(W - 8).toFixed(1)},${H - PAD_B} Z`
        : "";
    const marcasY = [0, 0.33, 0.66, 1].map((f) => Math.round(topo * f));
    return { pontos: pts.join(" "), area: areaPath, max: topo, marcas: marcasY };
  }, [buckets]);

  const primeiro = buckets[0]?.minuto?.slice(11, 16) ?? "";
  const ultimo = buckets[buckets.length - 1]?.minuto?.slice(11, 16) ?? "";

  return (
    <div className="flex-1">
      <div className="mb-space-sm flex flex-wrap items-center justify-between gap-space-sm">
        <div>
          <p className="font-label-sm text-label-sm text-on-surface-variant">{legend}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm text-on-surface-variant">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-secondary" />
          {buckets.length} pts
        </span>
      </div>

      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${W} ${H}`}
        className="h-[240px] w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="area-req" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {marcas.map((valor) => {
          const y = PAD_T + (1 - valor / max) * (H - PAD_T - PAD_B);
          return (
            <g key={valor}>
              <line
                x1={PAD_L}
                x2={W - 8}
                y1={y}
                y2={y}
                stroke="var(--color-outline-variant)"
                strokeWidth="1"
                strokeDasharray="3 5"
                opacity="0.6"
              />
              <text
                x={PAD_L - 8}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="var(--color-on-surface-variant)"
                fontFamily="var(--font-mono)"
              >
                {valor}
              </text>
            </g>
          );
        })}

        {area ? <path d={area} fill="url(#area-req)" /> : null}
        {pontos ? (
          <polyline
            points={pontos}
            fill="none"
            stroke="var(--color-secondary)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        <text
          x={PAD_L}
          y={H - 8}
          fontSize="10"
          fill="var(--color-on-surface-variant)"
          fontFamily="var(--font-mono)"
        >
          {primeiro}
        </text>
        <text
          x={W - 8}
          y={H - 8}
          textAnchor="end"
          fontSize="10"
          fill="var(--color-on-surface-variant)"
          fontFamily="var(--font-mono)"
        >
          {ultimo}
        </text>
      </svg>

      <div className="mt-space-sm flex items-center justify-between border-t border-outline-variant pt-space-sm">
        <span className="inline-flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
          <span aria-hidden="true" className="h-2 w-4 rounded-full bg-secondary" />
          {label}
        </span>
        <span className="font-label-sm text-label-sm text-on-surface-variant">
          máx {max} · 1 pt / min
        </span>
      </div>
    </div>
  );
}
