import { t } from '@/shared/i18n/i18n'
import { useEffect, useRef } from 'react'
import {
  BotaoMapaDaCena,
  CamposCena,
  CorpoCena,
  FimCena,
  MarcaFeita,
  MarcasCena,
  tituloDaCena,
  useCabecaCena,
} from './scene'
import { lojaGuia, useGuia } from '@/shared/state/guide'
import { cenaDe, sessaoDe } from './session-state'
import { criaLoja, useLoja } from '@/shared/state/store'
import { edicaoAberta, fechaEdicao, Lapis, teclaDoBloco } from '@/shared/edit/inline'
import { emCampoDeTexto } from '@/shared/layers/focus'
import { camadaDoTopo, fecharCamada, janela, lojaCamadas, mudaJanela } from '@/shared/layers/layers'
import { useVocab } from '@/shared/state/state'

/* ---------- ESTADO ---------- */

const lojaJanelaCena = criaLoja({ jid: 0, sid: '', id: '' })

function vaiPara(id: string): void {
  if (/^(blk|scn):/.test(edicaoAberta())) fechaEdicao(false)
  lojaJanelaCena.set((e) => ({ ...e, id }))
}

/* ---------- CABECALHO ---------- */

function Navega({ sid }: Readonly<{ sid: string }>) {
  const { Vm } = useVocab()
  const id = useLoja(lojaJanelaCena, (e) => e.id)
  const ids = useGuia(
    (e) =>
      sessaoDe(e.guia, sid)
        ?.cenas.map((c) => c.id)
        .join('\n') ?? '',
  )
  const lista = ids ? ids.split('\n') : []
  const k = lista.indexOf(id)
  return (
    <>
      <button
        type="button"
        className="ibtn"
        id="cmPrev"
        title={t('{{cena}} anterior', { cena: Vm('cena') })}
        aria-label={t('{{cena}} anterior', { cena: Vm('cena') })}
        disabled={k <= 0}
        onClick={() => vaiPara(lista[k - 1] ?? id)}
      >
        &#8249;
      </button>
      <span className="sm muted semquebra">
        {k + 1}/{lista.length}
      </span>
      <button
        type="button"
        className="ibtn"
        id="cmNext"
        title={t('Próxima {{x}}', { x: Vm('cena').toLowerCase() })}
        aria-label={t('Próxima {{x}}', { x: Vm('cena').toLowerCase() })}
        disabled={k < 0 || k >= lista.length - 1}
        onClick={() => vaiPara(lista[k + 1] ?? id)}
      >
        &#8250;
      </button>
    </>
  )
}

/* ---------- CORPO ---------- */

function CorpoJanela({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = useVocab()
  const { jid, sid, id } = useLoja(lojaJanelaCena, (e) => e)
  const s = useGuia((e) => sessaoDe(e.guia, sid))
  const c = cenaDe(s, id)
  const cab = useRef<HTMLDivElement>(null)
  const ed = useCabecaCena(sid, c ?? { id, blocos: [] }, cab)
  const titulo = c ? tituloDaCena(c) : ''

  useEffect(() => {
    if (!c) {
      fechar()
      return
    }
    mudaJanela(jid, { titulo })
  }, [c, fechar, jid, titulo])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.defaultPrevented || camadaDoTopo()?.id !== jid || emCampoDeTexto(e.target) || edicaoAberta()) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      const lista = s?.cenas ?? []
      const k = lista.findIndex((x) => x.id === id)
      const alvo = lista[e.key === 'ArrowLeft' ? k - 1 : k + 1]
      if (!alvo) return
      e.preventDefault()
      vaiPara(alvo.id)
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [s, id, jid])

  if (!s || !c) return null
  return (
    <div id="cmBody" key={c.id}>
      <div // NOSONAR
        ref={cab}
        className="cmhd"
        data-nlb={ed ? 'scn:' + c.id : undefined}
        onKeyDown={ed ? teclaDoBloco : undefined}
      >
        <MarcaFeita sid={sid} c={c} />
        {ed ? (
          <CamposCena s={s} c={c} />
        ) : (
          <>
            <span className="sm muted">{t('Marcar como feita')}</span>
            <MarcasCena s={s} c={c} />
            <span className="cresce" />
          </>
        )}
        <span className="blktools">
          <BotaoMapaDaCena c={c} antes={() => fecharCamada(jid)} />
          <Lapis k={'scn:' + c.id} rotulo={t('a {{cena}} {{titulo}}', { cena: vmin('cena'), titulo })} />
        </span>
        {ed && <FimCena sid={sid} c={c} />}
      </div>
      <CorpoCena sid={sid} c={c} mestre />
    </div>
  )
}

/* ---------- ABRIR ---------- */

export function abrirCena(sid: string, id: string, o: { origem?: Element | null; novo?: boolean } = {}): void {
  const atual = lojaJanelaCena.get()
  if (atual.jid && lojaCamadas.get().lista.some((c) => c.id === atual.jid)) {
    if (atual.sid === sid) {
      vaiPara(id)
      return
    }
    fecharCamada(atual.jid, true)
  }
  const c = cenaDe(sessaoDe(lojaGuia.get().guia, sid), id)
  if (!c) return
  const alca = janela(tituloDaCena(c), (fechar) => <CorpoJanela fechar={fechar} />, {
    larga: true,
    classe: 'cenasheet',
    origem: o.origem,
    foco: o.novo ? '[data-nl-foco]' : '.cmhd .ckbox',
    cabeca: () => <Navega sid={sid} />,
    aoFechar: () => {
      if (/^(blk|scn):/.test(edicaoAberta())) fechaEdicao(false)
      lojaJanelaCena.set({ jid: 0, sid: '', id: '' })
    },
  })
  lojaJanelaCena.set({ jid: alca.id, sid, id })
}
