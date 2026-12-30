import { aviso } from '@/shared/layers/layers'
import { useVocab } from '@/shared/state/state'
import { fraseDaParte, ligaParte, mudaPartes, nomeDaParte, PARTES, usePartesDesligadas } from '@/shared/state/parts'
import { t } from '@/shared/i18n/i18n'

/* ---------- ESSENCIAL OU COMPLETO ---------- */

export type ModoDaCampanha = 'essencial' | 'completo'

const TRACOS: Record<ModoDaCampanha, number> = { essencial: 4, completo: 6 }

function Desenho({ modo }: Readonly<{ modo: ModoDaCampanha }>) {
  const n = TRACOS[modo]
  const passo = 128 / n
  return (
    <svg viewBox="0 0 160 90" className="modesenho" aria-hidden="true">
      <rect x="8" y="8" width="144" height="74" rx="4" className="mdtela" />
      <path d="M8 24h144" className="mdlinha" />
      {Array.from({ length: n }, (_, i) => (
        <rect
          key={i}
          x={16 + i * passo}
          y="13.5"
          width={passo - 7}
          height="5"
          rx="2.5"
          className={i ? 'mdaba' : 'mdaba viva'}
        />
      ))}
      <rect x="16" y="32" width="56" height="7" rx="2" className="mdtit" />
      {modo === 'essencial' ? (
        <>
          <rect x="16" y="46" width="128" height="28" rx="3" className="mdbloco" />
          <path d="M24 55h70M24 63h44" className="mdlinha" />
        </>
      ) : (
        <>
          <rect x="16" y="46" width="60" height="28" rx="3" className="mdbloco" />
          <rect x="84" y="46" width="60" height="12" rx="3" className="mdbloco" />
          <rect x="84" y="62" width="28" height="12" rx="3" className="mdbloco" />
          <rect x="116" y="62" width="28" height="12" rx="3" className="mdbloco" />
          <path d="M24 55h40M24 63h26" className="mdlinha" />
          <circle cx="112" cy="35.5" r="3.4" className="mdaba" />
          <circle cx="124" cy="35.5" r="3.4" className="mdaba" />
          <circle cx="136" cy="35.5" r="3.4" className="mdaba" />
        </>
      )}
    </svg>
  )
}

export function EscolheModo({ modo, muda }: Readonly<{ modo: ModoDaCampanha; muda: (m: ModoDaCampanha) => void }>) {
  const { Vm, vmin } = useVocab()
  const opcoes: { v: ModoDaCampanha; tit: string; desc: string }[] = [
    {
      v: 'essencial',
      tit: t('Essencial'),
      desc: t('{{campanha}}, {{sessoes}}, Elenco e {{mapa}}. O resto você liga quando precisar.', {
        campanha: Vm('campanha'),
        sessoes: Vm('sessoes'),
        mapa: Vm('mapa'),
      }),
    },
    {
      v: 'completo',
      tit: t('Completo'),
      desc: t('Tudo à vista desde o começo: biblioteca, trilha, iniciativa e o que os {{jogadores}} veem.', {
        jogadores: vmin('jogadores'),
      }),
    },
  ]
  return (
    <fieldset className="origens">
      <legend className="frotx">{t('Quanto mostrar')}</legend>
      <div className="origgrid modos">
        {opcoes.map((o) => (
          <label key={o.v} className="origem">
            <input type="radio" name="ncModo" value={o.v} checked={modo === o.v} onChange={() => muda(o.v)} />
            <span className="origimg">
              <Desenho modo={o.v} />
            </span>
            <span className="origtx">
              <b>{o.tit}</b>
              <span className="origds">{o.desc}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="dica">{t('Dá para mudar depois, em Configurações › Partes.')}</p>
    </fieldset>
  )
}

/* ---------- LIGAR DEPOIS ---------- */

function avisaLigada(nome: string): void {
  aviso(t('{{parte}}: ligada', { parte: nome }), 'ok')
}

export function PartesParaLigar() {
  const off = usePartesDesligadas()
  const { vmin } = useVocab()
  if (!off.length) return null
  return (
    <section className="partesoff" aria-labelledby="ptT" data-monta>
      <header>
        <h2 className="flb" id="ptT">
          {t('Quando precisar')}
        </h2>
        <button type="button" className="btn fant m" id="ptTudo" onClick={() => mudaPartes([])}>
          {t('Ligar tudo')}
        </button>
      </header>
      <ul>
        {off.map((p) => {
          const nome = nomeDaParte(p, vmin)
          return (
            <li key={p}>
              <div>
                <b>{nome}</b>
                <p className="sm muted m0">{fraseDaParte(p, vmin)}</p>
              </div>
              <button
                type="button"
                className="btn sec m"
                data-liga={p}
                onClick={() => {
                  if (ligaParte(p)) avisaLigada(nome)
                }}
              >
                {t('Ligar')}
                <span className="sr-only"> {nome}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function PartesDaCampanha() {
  const off = usePartesDesligadas()
  const { vmin } = useVocab()
  return (
    <section className="fld form" aria-labelledby="ptcT" data-monta>
      <h3 className="flb" id="ptcT">
        {t('Partes da {{campanha}}', { campanha: vmin('campanha') })}
      </h3>
      <p className="sm muted m0">
        {t('Desligar só tira da sua tela. Nada é apagado, e nada muda para os {{jogadores}}.', {
          jogadores: vmin('jogadores'),
        })}
      </p>
      {PARTES.map((p) => (
        <label key={p} className="sw">
          <input
            type="checkbox"
            role="switch"
            data-parte={p}
            checked={!off.includes(p)}
            aria-describedby={'pt-' + p}
            onChange={(e) => mudaPartes(e.target.checked ? off.filter((x) => x !== p) : [...off, p])}
          />
          <span>{nomeDaParte(p, vmin)}</span>
          <span className="dica" id={'pt-' + p}>
            {fraseDaParte(p, vmin)}
          </span>
        </label>
      ))}
      <div className="linha">
        <button type="button" className="btn sec m" id="ptLiga" disabled={!off.length} onClick={() => mudaPartes([])}>
          {t('Ligar tudo')}
        </button>
      </div>
    </section>
  )
}
