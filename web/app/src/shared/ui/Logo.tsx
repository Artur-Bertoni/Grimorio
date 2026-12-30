const PONTOS: Record<string, string> = {
  t: '12,1.5',
  ur: '21.1,6.75',
  dr: '21.1,17.25',
  b: '12,22.5',
  dl: '2.9,17.25',
  ul: '2.9,6.75',
  a: '7,8.5',
  bb: '17,8.5',
  cc: '12,17.2',
}

const FACES: [string, number][] = [
  ['t a bb', 0.55],
  ['t ul a', 0.3],
  ['t ur bb', 0.12],
  ['ul dl a', -0.1],
  ['ur dr bb', -0.42],
  ['dl a cc', -0.22],
  ['dr bb cc', -0.5],
  ['dl b cc', -0.45],
  ['dr b cc', -0.68],
  ['a bb cc', 0.62],
]

type Poligono = { pontos: string; cor: string; opacidade: string | null }

const POLIGONOS: Poligono[] = FACES.flatMap(([faces, s]) => {
  const pontos = faces
    .split(' ')
    .map((k) => PONTOS[k])
    .join(' ')
  return [
    { pontos, cor: 'blood', opacidade: null },
    { pontos, cor: s > 0 ? 'fg' : 'bg', opacidade: Math.abs(s * (s > 0 ? 0.5 : 0.75)).toFixed(2) },
  ]
})

const ARESTAS =
  'M12 1.5 7 8.5M12 1.5 17 8.5M2.9 6.75 7 8.5M21.1 6.75 17 8.5M2.9 17.25 7 8.5M2.9 17.25 12 17.2M21.1 17.25 17 8.5M21.1 17.25 12 17.2M12 22.5V17.2'

const css = (k: string) => `var(--${k})`

export function Logo({ className, solta }: Readonly<{ className?: string; solta?: boolean }>) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      {!solta && <ellipse cx="12" cy="23.1" rx="7.5" ry=".9" fill={css('bg')} fillOpacity=".55" />}
      {POLIGONOS.map((p) => (
        <polygon key={p.pontos + p.cor} points={p.pontos} fill={css(p.cor)} fillOpacity={p.opacidade ?? undefined} />
      ))}
      <g
        fill="none"
        stroke={css('gold')}
        strokeWidth=".45"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeOpacity=".9"
      >
        <polygon points="12,1.5 21.1,6.75 21.1,17.25 12,22.5 2.9,17.25 2.9,6.75" />
        <polygon points="7,8.5 17,8.5 12,17.2" />
        <path d={ARESTAS} />
      </g>
      <text
        x="12"
        y="13.05"
        textAnchor="middle"
        fontSize="4.4"
        fontWeight="800"
        fontFamily="Cinzel, Georgia, serif"
        fill={css('bg')}
        fillOpacity=".82"
      >
        20
      </text>
      <path d="M8.4 4.1 11.1 2.5" stroke={css('fg')} strokeOpacity=".75" strokeWidth=".6" strokeLinecap="round" />
    </svg>
  )
}

export function logoTexto(cor: (k: string) => string): string {
  const poligonos = POLIGONOS.map(
    (p) =>
      `<polygon points="${p.pontos}" fill="${cor(p.cor)}"${p.opacidade === null ? '' : ` fill-opacity="${p.opacidade}"`}/>`,
  ).join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
    `<ellipse cx="12" cy="23.1" rx="7.5" ry=".9" fill="${cor('bg')}" fill-opacity=".55"/>` +
    poligonos +
    `<g fill="none" stroke="${cor('gold')}" stroke-width=".45" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".9">` +
    '<polygon points="12,1.5 21.1,6.75 21.1,17.25 12,22.5 2.9,17.25 2.9,6.75"/><polygon points="7,8.5 17,8.5 12,17.2"/>' +
    `<path d="${ARESTAS}"/></g>` +
    `<text x="12" y="13.05" text-anchor="middle" font-size="4.4" font-weight="800" font-family="Cinzel, Georgia, serif" fill="${cor('bg')}" fill-opacity=".82">20</text>` +
    `<path d="M8.4 4.1 11.1 2.5" stroke="${cor('fg')}" stroke-opacity=".75" stroke-width=".6" stroke-linecap="round"/></svg>`
  )
}
