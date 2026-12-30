import { t } from '@/shared/i18n/i18n'
import { menuMomentos } from '@/immersion/moments'
import { partesDesligadas, useParte } from '@/shared/state/parts'
import { useEffect, useRef, type PointerEvent as EventoPonteiro } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { BotaoGuia } from '@/shared/ui/guide-button'
import { marcaQuadro } from '@/shared/ui/board'
import { ComGuia, EsqueletoLista, useGuiaDaTela } from '@/shared/ui/guide-gate'
import { IniciativaMestre } from './initiative'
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
import { Quadro } from './session-board'
import { PainelSessao } from './session-panel'
import { ALCA, useOrdena } from '@/shared/ui/sortable'
import type { CenaGuia, SessaoGuia } from '@/shared/state/guide'
import {
  iniDe,
  lojaSessao,
  ordenaCenas,
  painelFechadoDeSaida,
  poeCena,
  progresso,
  txt,
  useSessaoUi,
} from './session-state'
import { editarSessao } from './session-list'
import { useVocab, vocabAgora } from '@/shared/state/state'
import { ESTREITA, useMedia } from '@/shared/lib/viewport'
import { abreEdicao, Lapis, LAPIS, teclaDoBloco } from '@/shared/edit/inline'
import { encerrarSessao } from './session-forms'
import { focaveis, focar } from '@/shared/layers/focus'
import { menu } from '@/shared/layers/layers'
import { abreCapitulo } from '@/immersion/moment-effects'
import { abrirLiberar } from '@/features/table/release'
import { abrirCena } from './scene-window'
import { nivelAgora } from '@/motion/level'

type Modo = 'canvas' | 'roteiro'

/* ---------- CABECALHO ---------- */

function Progresso({ s }: Readonly<{ s: SessaoGuia }>) {
  const { Vm, vmin } = useVocab()
  const p = progresso(s)
  return (
    <div className="prog">
      <span>
        {Vm('sessao')} {s.numero} · {p.feitas}/{p.total} {vmin('cenas')}
      </span>
      <span className="bar" aria-hidden="true">
        <i style={{ width: p.pc + '%' }} />
      </span>
    </div>
  )
}

function Modos({ modo, troca }: Readonly<{ modo: Modo; troca: (m: Modo) => void }>) {
  const { Vm } = useVocab()
  return (
    <fieldset className="vmodes" aria-label={t('Modo de ver a sessão')}>
      <button type="button" data-vm="canvas" aria-pressed={modo === 'canvas'} onClick={() => troca('canvas')}>
        {Vm('quadro')}
      </button>
      <button type="button" data-vm="roteiro" aria-pressed={modo === 'roteiro'} onClick={() => troca('roteiro')}>
        {Vm('roteiro')}
      </button>
    </fieldset>
  )
}

function alternaIni(): void {
  lojaSessao.set((e) => ({ ...e, ini: !e.ini }))
}

function liberar(s: SessaoGuia, origem: Element | null): void {
  abrirLiberar({
    sessaoId: s.id,
    origem,
    titulo: t('Mostrar aos {{jogadores}}', { jogadores: vocabAgora().vmin('jogadores') }),
  })
}

function Acoes({ s }: Readonly<{ s: SessaoGuia }>) {
  const { vmin } = useVocab()
  const ini = useSessaoUi((e) => e.ini) || iniDe(s).lista.length > 0
  const comIni = useParte('iniciativa') || ini
  const comMomentos = useParte('momentos')
  return (
    <>
      <button
        type="button"
        className="ibtn ico"
        id="sesEd"
        title={t('Editar a {{sessao}}', { sessao: vmin('sessao') })}
        aria-label={t('Editar a {{sessao}}', { sessao: vmin('sessao') })}
        onClick={(e) => editarSessao(s, e.currentTarget)}
      >
        {LAPIS}
      </button>
      {comIni && (
        <button
          type="button"
          className={'ibtn' + (ini ? ' on' : '')}
          id="iniBtn"
          aria-pressed={ini}
          onClick={alternaIni}
        >
          {t('Iniciativa')}
        </button>
      )}
      {comMomentos && (
        <button
          type="button"
          className="ibtn"
          id="momBtn"
          aria-haspopup="menu"
          aria-expanded="false"
          onClick={(e) => menuMomentos(e.currentTarget, s)}
        >
          {t('Momentos da {{mesa}}', { mesa: vmin('mesa') })}
        </button>
      )}
      <button type="button" className="btn m" id="libBtn" onClick={(e) => liberar(s, e.currentTarget)}>
        {t('Mostrar aos {{jogadores}}', { jogadores: vmin('jogadores') })}
      </button>
      <button
        type="button"
        className="tbtn d encerra"
        id="encBtn"
        onClick={(e) => encerrarSessao(s.id, e.currentTarget)}
      >
        {t('Encerrar {{sessao}}', { sessao: vmin('sessao') })}
      </button>
      <button
        type="button"
        className="ibtn ico sesmais"
        id="sesMais"
        aria-haspopup="menu"
        aria-expanded="false"
        title={t('Mais ações da {{sessao}}', { sessao: vmin('sessao') })}
        aria-label={t('Mais ações da {{sessao}}', { sessao: vmin('sessao') })}
        onClick={(e) => maisDoCabecalho(e.currentTarget, s, ini)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
    </>
  )
}

function foraDoMenu(valor: string): boolean {
  const off = partesDesligadas()
  return (valor === 'ini' && off.includes('iniciativa')) || (valor === 'momentos' && off.includes('momentos'))
}

function maisDoCabecalho(b: HTMLElement, s: SessaoGuia, ini: boolean): void {
  const { vmin } = vocabAgora()
  menu(
    b,
    t('Mais ações da {{sessao}}', { sessao: vmin('sessao') }),
    [
      { valor: 'ed', rotulo: t('Editar a {{sessao}}', { sessao: vmin('sessao') }) },
      { valor: 'ini', rotulo: ini ? t('Esconder a iniciativa') : t('Mostrar a iniciativa') },
      { valor: 'momentos', rotulo: t('Momentos da {{mesa}}', { mesa: vmin('mesa') }) },
      { valor: 'enc', rotulo: t('Encerrar a {{sessao}}', { sessao: vmin('sessao') }), perigo: true },
    ].filter((x) => !foraDoMenu(x.valor)),
    (v) => {
      if (v === 'ed') editarSessao(s, b)
      else if (v === 'ini') alternaIni()
      else if (v === 'momentos') menuMomentos(b, s)
      else encerrarSessao(s.id, b)
    },
  )
}

function Cabecalho({ s, modo, troca }: Readonly<{ s: SessaoGuia; modo: Modo; troca: (m: Modo) => void }>) {
  const painel = useSessaoUi((e) => e.painel)
  return (
    <div className={'boardbar' + (modo === 'roteiro' ? ' sesshead' : '')} data-monta>
      <h1 tabIndex={-1}>{s.titulo}</h1>
      <BotaoGuia />
      <Progresso s={s} />
      {s.status === 'encerrada' && <span className="chip enc">{t('encerrada')}</span>}
      <span className="esp" />
      <div className="bbacoes">
        {modo === 'canvas' && (
          <>
            <button
              type="button"
              className={'ibtn' + (painel ? ' on' : '')}
              id="railBtn"
              aria-pressed={painel}
              onClick={() => lojaSessao.set((e) => ({ ...e, painel: !e.painel }))}
            >
              {t('Painel')}
            </button>
            <span className="bbsep" aria-hidden="true" />
          </>
        )}
        <Modos modo={modo} troca={troca} />
        <span className="bbsep" aria-hidden="true" />
        <Acoes s={s} />
      </div>
    </div>
  )
}

/* ---------- ROTEIRO ---------- */

type PropsCena = {
  s: SessaoGuia
  c: CenaGuia
  k: number
  origem: boolean
  cabeca: ReturnType<ReturnType<typeof useOrdena>['cabeca']>
  alca: ReturnType<ReturnType<typeof useOrdena>['alca']>
}

function CenaRoteiro({ s, c, k, origem, cabeca, alca }: Readonly<PropsCena>) {
  const { vmin } = useVocab()
  const aberta = useSessaoUi((e) => e.aberta === c.id)
  const raiz = useRef<HTMLDivElement>(null)
  const ed = useCabecaCena(s.id, c, raiz)
  const titulo = tituloDaCena(c)
  const aberto = aberta || ed

  function troca(): void {
    lojaSessao.set((x) => ({ ...x, aberta: x.aberta === c.id ? '' : c.id }))
  }

  function alterna(e: React.MouseEvent<HTMLElement>): void {
    if ((e.target as Element).closest('button,input,select,textarea,a') || ed) return
    troca()
  }

  return (
    <div // NOSONAR
      ref={raiz}
      className={'scn' + (aberto ? ' aberta' : '') + (c.feito ? ' done' : '') + (origem ? ' ord-origem' : '')}
      id={'scn-' + c.id}
      data-item={k}
      data-nlb={ed ? 'scn:' + c.id : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div // NOSONAR
        className="scnhd"
        {...cabeca}
        onClick={alterna}
      >
        <button
          {...alca}
          aria-label={t('Mover a {{cena}} {{titulo}} (arraste, use as setas ou clique para escolher a posição)', {
            cena: vmin('cena'),
            titulo,
          })}
        >
          {ALCA}
        </button>
        <MarcaFeita sid={s.id} c={c} />
        {ed ? (
          <CamposCena s={s} c={c} />
        ) : (
          <>
            <button
              type="button"
              className="scnab"
              aria-expanded={aberto}
              aria-controls={'scnc-' + c.id}
              onClick={troca}
            >
              <span className="sn">{txt(c.n)}</span>
              <span className="st">{txt(c.titulo)}</span>
            </button>
            <MarcasCena s={s} c={c} />
          </>
        )}
        <span className="blktools">
          <BotaoMapaDaCena c={c} />
          <Lapis k={'scn:' + c.id} rotulo={t('a {{cena}} {{titulo}}', { cena: vmin('cena'), titulo })} />
        </span>
      </div>
      <div className="scncorpo" id={'scnc-' + c.id} hidden={!aberto}>
        {ed && (
          <div className="scnfim">
            <FimCena sid={s.id} c={c} />
          </div>
        )}
        <CorpoCena sid={s.id} c={c} mestre />
      </div>
    </div>
  )
}

function novaCenaNoRoteiro(s: SessaoGuia): void {
  const id = poeCena(s.id, '', vocabAgora().Vm)
  lojaSessao.set((e) => ({ ...e, aberta: id }))
  abreEdicao('scn:' + id, { novo: true })
}

function Roteiro({ s }: Readonly<{ s: SessaoGuia }>) {
  const { Vm, vmin } = useVocab()
  const ord = useOrdena<HTMLDivElement>({
    n: s.cenas.length,
    rotulo: (i) => {
      const c = s.cenas[i]
      return c ? tituloDaCena(c) : ''
    },
    move: (de, para) => ordenaCenas(s.id, de, para),
  })
  return (
    <div className="roteiro" ref={ord.lista}>
      {ord.ordem().map((i) => {
        const c = s.cenas[i]
        if (!c) return null
        return (
          <CenaRoteiro
            key={c.id}
            s={s}
            c={c}
            k={i}
            origem={ord.arrastando === i}
            cabeca={ord.cabeca(i)}
            alca={ord.alca(i)}
          />
        )
      })}
      {s.cenas.length ? (
        <button type="button" className="btn sec m addcena" data-act="scn-add" onClick={() => novaCenaNoRoteiro(s)}>
          + {Vm('cena')}
        </button>
      ) : (
        <div className="empty sessvazia">
          <p className="m0">{t('Nenhuma {{cena}} ainda.', { cena: vmin('cena') })}</p>
          <button type="button" className="btn" data-act="scn-add" onClick={() => novaCenaNoRoteiro(s)}>
            {t('Criar a primeira {{cena}}', { cena: vmin('cena') })}
          </button>
        </div>
      )}
    </div>
  )
}

/* ---------- CELULAR ---------- */

function useBarrasAoRolar(ativo: boolean): void {
  useEffect(() => {
    const b = document.body.classList
    if (!ativo) {
      b.remove('barras-fora')
      return
    }
    let y0 = scrollY
    const rola = () => {
      const y = scrollY
      const dy = y - y0
      if (Math.abs(dy) < 8) return
      y0 = y
      const noFim = y + innerHeight >= document.documentElement.scrollHeight - 8
      b.toggle('barras-fora', dy > 0 && y > 64 && !noFim && !b.contains('painel-aberto'))
    }
    const foco = (e: FocusEvent) => {
      if ((e.target as Element | null)?.closest?.('nav.tabs,.sessbarra')) b.remove('barras-fora')
    }
    addEventListener('scroll', rola, { passive: true })
    document.addEventListener('focusin', foco)
    return () => {
      removeEventListener('scroll', rola)
      document.removeEventListener('focusin', foco)
      b.remove('barras-fora')
    }
  }, [ativo])
}

function gaveta(abre: boolean): void {
  document.body.classList.toggle('painel-aberto', abre)
  if (abre) document.body.classList.remove('barras-fora')
  document.querySelector('[data-sb="painel"]')?.setAttribute('aria-expanded', String(abre))
}

function alternaGaveta(b: HTMLElement): void {
  const abre = !document.body.classList.contains('painel-aberto')
  gaveta(abre)
  if (abre) requestAnimationFrame(() => focar(focaveis(document.getElementById('railSessao'))[0]))
  else b.focus()
}

function BarraDeJogo({ s, troca }: Readonly<{ s: SessaoGuia; troca: (m: Modo) => void }>) {
  const { vmin } = useVocab()
  const comIni = useParte('iniciativa') || iniDe(s).lista.length > 0
  function mais(b: HTMLElement): void {
    menu(
      b,
      t('Mais ações da {{sessao}}', { sessao: vmin('sessao') }),
      [
        { valor: 'ed', rotulo: t('Editar a {{sessao}}', { sessao: vmin('sessao') }) },
        { valor: 'quadro', rotulo: t('Ver no {{quadro}}', { quadro: vmin('quadro') }) },
        { valor: 'momentos', rotulo: t('Momentos da {{mesa}}', { mesa: vmin('mesa') }) },
        { valor: 'enc', rotulo: t('Encerrar a {{sessao}}', { sessao: vmin('sessao') }), perigo: true },
      ].filter((x) => !foraDoMenu(x.valor)),
      (v) => {
        if (v === 'ed') editarSessao(s, b)
        else if (v === 'quadro') troca('canvas')
        else if (v === 'momentos') menuMomentos(b, s)
        else encerrarSessao(s.id, b)
      },
    )
  }
  return (
    <div className="sessbarra" role="toolbar" aria-label={t('Ações da sessão')}>
      <button
        type="button"
        className="sbb"
        data-sb="painel"
        aria-expanded="false"
        aria-controls="railSessao"
        onClick={(e) => alternaGaveta(e.currentTarget)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        <span>{t('Painel')}</span>
      </button>
      {comIni && (
        <button type="button" className="sbb" data-sb="ini" onClick={alternaIni}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 5h10M5 12h14M5 19h7" />
            <circle cx="19" cy="5" r="1.6" />
          </svg>
          <span>{t('Iniciativa')}</span>
        </button>
      )}
      <button type="button" className="btn m sbprim" data-sb="lib" onClick={(e) => liberar(s, e.currentTarget)}>
        {t('Mostrar')}
      </button>
      <button
        type="button"
        className="sbb"
        data-sb="mais"
        aria-haspopup="menu"
        aria-expanded="false"
        onClick={(e) => mais(e.currentTarget)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
        <span>{t('Mais')}</span>
      </button>
    </div>
  )
}

function useArrasteDaGaveta() {
  const ini = useRef<{ y: number; id: number } | null>(null)
  function desce(e: EventoPonteiro<HTMLElement>): void {
    if (
      e.pointerType === 'mouse' ||
      e.currentTarget.scrollTop > 0 ||
      !document.body.classList.contains('painel-aberto')
    )
      return
    if ((e.target as Element).closest('button,input,select,textarea,a,[role="button"]')) return
    ini.current = { y: e.clientY, id: e.pointerId }
  }
  function move(e: EventoPonteiro<HTMLElement>): void {
    const i = ini.current
    if (i?.id !== e.pointerId) return
    const dy = Math.max(0, e.clientY - i.y)
    e.currentTarget.style.transition = 'none'
    e.currentTarget.style.transform = dy ? 'translateY(' + dy + 'px)' : ''
  }
  function sobe(e: EventoPonteiro<HTMLElement>): void {
    const i = ini.current
    ini.current = null
    if (i?.id !== e.pointerId) return
    const dy = e.clientY - i.y
    e.currentTarget.style.transition = ''
    e.currentTarget.style.transform = ''
    if (dy > 80) gaveta(false)
  }
  return { onPointerDown: desce, onPointerMove: move, onPointerUp: sobe, onPointerCancel: sobe }
}

/* ---------- TELA ---------- */

function rolaAte(id: string): void {
  requestAnimationFrame(() => {
    const d = document.getElementById('scn-' + id)
    d?.scrollIntoView({ behavior: nivelAgora() === 'desligado' ? 'auto' : 'smooth', block: 'center' })
  })
}

const VISTAS_DA_ROTA = new Set(['roteiro', 'quadro', 'jogar'])

function Sessao({ cid, sid, extra }: Readonly<{ cid: number; sid: string; extra: string }>) {
  const guia = useGuiaDaTela()
  const estreita = useMedia(ESTREITA)
  const escolheu = useSessaoUi((e) => e.escolheu)
  const painel = useSessaoUi((e) => e.painel)
  const s = guia.sessoes.find((x) => x.id === sid) ?? null
  const cenaDaRota = extra && !VISTAS_DA_ROTA.has(extra) ? s?.cenas.find((c) => c.id === extra) : undefined
  const roteiro = extra === 'roteiro' || !!cenaDaRota || (extra !== 'quadro' && estreita && !escolheu)
  const modo: Modo = roteiro ? 'roteiro' : 'canvas'
  const arraste = useArrasteDaGaveta()

  useEffect(() => {
    if (!s) navega({ tela: 'campanha', cid, view: 'sessoes', sub: '', extra: '' }, { substitui: true })
  }, [s, cid])

  useEffect(() => {
    if (extra !== 'jogar') return
    navega({ tela: 'campanha', cid, view: 'sessao', sub: sid, extra: '' }, { substitui: true })
  }, [extra, cid, sid])

  useEffect(() => {
    if (!cenaDaRota) return
    lojaSessao.set((e) => ({ ...e, aberta: cenaDaRota.id }))
    navega({ tela: 'campanha', cid, view: 'sessao', sub: sid, extra: 'roteiro' }, { substitui: true })
    rolaAte(cenaDaRota.id)
  }, [cenaDaRota, cid, sid])

  const capitulo = useRef('')
  useEffect(() => {
    if (!s || capitulo.current === s.id) return
    capitulo.current = s.id
    abreCapitulo(cid, { id: s.id, numero: Number(s.numero) || undefined, titulo: s.titulo })
  }, [s, cid])

  const atual = useRef(s)
  atual.current = s
  useEffect(() => {
    const ids = atual.current?.cenas.map((c) => c.id) ?? []
    lojaSessao.set((e) => ({
      ...e,
      aberta: ids.includes(e.aberta) ? e.aberta : '',
      painel: painelFechadoDeSaida() ? false : e.painel,
    }))
  }, [sid])

  useEffect(() => {
    const solta = modo === 'canvas' ? marcaQuadro() : undefined
    return () => {
      solta?.()
      document.body.classList.remove('painel-aberto')
    }
  }, [modo])

  useBarrasAoRolar(estreita && modo === 'roteiro')

  if (!s) return null

  function troca(m: Modo): void {
    lojaSessao.set((e) => ({ ...e, escolheu: true }))
    gaveta(false)
    navega(
      { tela: 'campanha', cid, view: 'sessao', sub: sid, extra: m === 'roteiro' ? 'roteiro' : 'quadro' },
      { substitui: true },
    )
  }

  function vaiCena(id: string, origem: Element): void {
    if (!s) return
    if (modo === 'canvas') {
      abrirCena(s.id, id, { origem })
      return
    }
    gaveta(false)
    lojaSessao.set((e) => ({ ...e, aberta: id }))
    rolaAte(id)
  }

  const painelSessao = <PainelSessao s={s} vai={vaiCena} />

  if (modo === 'canvas') {
    return (
      <>
        <Cabecalho s={s} modo={modo} troca={troca} />
        <IniciativaMestre s={s} />
        <Quadro s={s} aberto={painel} painel={painelSessao} />
      </>
    )
  }

  return (
    <>
      <Cabecalho s={s} modo={modo} troca={troca} />
      <IniciativaMestre s={s} />
      <BarraDeJogo s={s} troca={troca} />
      <div // NOSONAR
        className="sessveu"
        aria-hidden="true"
        onClick={() => gaveta(false)}
      />
      <div className="sess">
        <aside // NOSONAR
          className="rail"
          id="railSessao"
          aria-label={t('Painel da sessão')}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || !document.body.classList.contains('painel-aberto') || e.defaultPrevented) return
            e.stopPropagation()
            gaveta(false)
            focar(document.querySelector('[data-sb="painel"]'))
          }}
          {...arraste}
        >
          {painelSessao}
        </aside>
        <section className="minw0" data-monta>
          {s.resumo && <p className="lead sm sectxt sessresumo">{s.resumo}</p>}
          <Roteiro s={s} />
        </section>
      </div>
    </>
  )
}

export function TelaSessao({ cid, sub, extra }: Readonly<{ cid: number; sub: string; extra: string }>) {
  const { Vm } = useVocab()
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={Vm('sessao')} />}>
      <Sessao cid={cid} sid={sub} extra={extra} />
    </ComGuia>
  )
}
