import { t as traduz } from '@/shared/i18n/i18n'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as EventoPonteiro,
  type ReactNode,
} from 'react'
import type { CenaGuia, SessaoGuia } from '@/shared/state/guide'
import { corDaCategoria } from '@/shared/state/catalog'
import { IMG } from '@/shared/lib/media'
import {
  blocoDoTipo,
  itensDe,
  lojaSessao,
  moveCena,
  moveTerritorio,
  poeCena,
  territoriosDe,
  txt,
  type ItemTrilha,
  type Territorio,
} from './session-state'
import { useVocab, vocabAgora } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { abreEdicao, LAPIS } from '@/shared/edit/inline'
import { editarTerritorio } from './session-forms'
import { anunciar, menu } from '@/shared/layers/layers'
import { abrirCena } from './scene-window'
import { nivelAgora } from '@/motion/level'
import { geometriaPainel, OPCOES_PAINEL, type Geo } from '@/shared/ui/floating-panel'
import { MarcaFeita } from './scene'
import { quadroMostra, registraQuadro } from '@/tour/state'
import { ALCA } from '@/shared/ui/sortable'

/* ---------- GEOMETRIA ---------- */

type Pos = { x: number; y: number }
type Ret = Pos & { w: number; h: number }
type Vista = { z: number; x: number; y: number }

const TPOS: Pos[] = [
  { x: 40, y: 24 },
  { x: 40, y: 186 },
  { x: 336, y: 110 },
  { x: 632, y: 40 },
  { x: 632, y: 430 },
]
const LARGURA = 244
const FOLGA = 24
const GRADE = 16
const Z_MIN = 0.22

function tposPadrao(i: number): Pos {
  return TPOS[i] ?? { x: 40 + (i % 3) * 300, y: 24 + Math.floor(i / 3) * 390 }
}

function ehAuto(t: Territorio, i: number): boolean {
  const d = tposPadrao(i)
  return typeof t.x !== 'number' || typeof t.y !== 'number' || (t.x === d.x && t.y === d.y)
}

function colide(p: Pos, w: number, h: number, o: Ret): boolean {
  return p.x < o.x + o.w + FOLGA && p.x + w + FOLGA > o.x && p.y < o.y + o.h + FOLGA && p.y + h + FOLGA > o.y
}

function retDe(n: HTMLElement): Ret {
  return { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }
}

function parado(dx: number, dy: number, lim: number): boolean {
  return Math.abs(dx) < lim && Math.abs(dy) < lim
}

function escalaRaiz(): number {
  return (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16
}

function limitaZ(z: number): number {
  return Math.min(2.2 * escalaRaiz(), Math.max(Z_MIN, z))
}

function foraDoQuadro(t: EventTarget | null): boolean {
  return !(t instanceof Element) || !!t.closest('.railfloat,.cvtools,button:not(.cabre),select,input,textarea,a')
}

/* ---------- PAINEL SOLTO ---------- */

const CHAVE_PAINEL = 'grim_painel'

function leGeo(): Geo | null {
  try {
    const g = JSON.parse(lerLocal(CHAVE_PAINEL) || 'null') as Geo | null
    return g && [g.x, g.y, g.w, g.h].every(Number.isFinite) ? g : null
  } catch {
    return null
  }
}

function PainelDoQuadro({
  aberto,
  wrap,
  mudou,
  children,
}: Readonly<{
  aberto: boolean
  wrap: React.RefObject<HTMLDivElement | null>
  mudou: () => void
  children: ReactNode
}>) {
  const ref = useRef<HTMLElement>(null)

  const aplica = useCallback(
    (g: Geo | null) => {
      const p = ref.current
      const w = wrap.current ?? p?.parentElement
      if (!p || !w) return
      const s = p.style
      if (!g) {
        s.left = ''
        s.top = ''
        s.width = ''
        s.height = ''
        s.bottom = ''
        return
      }
      const W = w.clientWidth
      const H = w.clientHeight
      const lw = Math.max(200, Math.min(g.w, W - 8))
      const lh = Math.max(140, Math.min(g.h, H - 8))
      s.width = lw + 'px'
      s.height = lh + 'px'
      s.bottom = 'auto'
      s.left = Math.max(0, Math.min(g.x, W - lw)) + 'px'
      s.top = Math.max(0, Math.min(g.y, H - lh)) + 'px'
    },
    [wrap],
  )

  const atual = (): Geo => {
    const p = ref.current
    return p ? { x: p.offsetLeft, y: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight } : { x: 0, y: 0, w: 0, h: 0 }
  }

  const guarda = (g: Geo | null) => {
    gravarLocal(CHAVE_PAINEL, g ? JSON.stringify(g) : '')
    aplica(g)
    mudou()
  }

  useLayoutEffect(() => {
    aplica(leGeo())
  }, [aplica])

  function arrasta(e: EventoPonteiro<HTMLElement>, muda: (g: Geo, dx: number, dy: number) => Geo): void {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    e.stopPropagation()
    const alvo = e.currentTarget
    const g0 = atual()
    const sx = e.clientX
    const sy = e.clientY
    alvo.setPointerCapture(e.pointerId)
    const move = (ev: PointerEvent) => aplica(muda(g0, ev.clientX - sx, ev.clientY - sy))
    const solta = () => {
      alvo.removeEventListener('pointermove', move)
      alvo.removeEventListener('pointerup', solta)
      alvo.removeEventListener('pointercancel', solta)
      guarda(atual())
    }
    alvo.addEventListener('pointermove', move)
    alvo.addEventListener('pointerup', solta)
    alvo.addEventListener('pointercancel', solta)
  }

  function posicao(b: HTMLElement): void {
    menu(
      b,
      traduz('Posição e tamanho'),
      OPCOES_PAINEL().map(([valor, r]) => ({ valor, rotulo: r })),
      (v) => {
        const w = wrap.current
        if (!w) return
        guarda(geometriaPainel(v, atual(), w.clientWidth, w.clientHeight))
        anunciar(traduz('Painel ajustado.'))
      },
    )
  }

  return (
    <aside ref={ref} className="railfloat" id="railFloat" aria-label={traduz('Painel da sessão')} hidden={!aberto}>
      <div
        className="rfhd"
        id="rfHd"
        title={traduz('Arraste para mover · clique duplo volta ao lugar')}
        onPointerDown={(e) => arrasta(e, (g, dx, dy) => ({ ...g, x: g.x + dx, y: g.y + dy }))}
        onDoubleClick={() => guarda(null)}
      >
        <span className="alca enfeite" aria-hidden="true">
          {ALCA}
        </span>
        <span className="cresce">{traduz('Painel')}</span>
        <button
          type="button"
          className="tbtn ico"
          id="rfPos"
          aria-haspopup="menu"
          aria-expanded="false"
          title={traduz('Posição e tamanho')}
          aria-label={traduz('Posição e tamanho do painel')}
          onClick={(e) => posicao(e.currentTarget)}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 1.5v13M1.5 8h13M8 1.5 6 3.5M8 1.5l2 2M8 14.5l-2-2M8 14.5l2-2M1.5 8l2-2M1.5 8l2 2M14.5 8l-2-2M14.5 8l-2 2" />
          </svg>
        </button>
      </div>
      <div className="rfbody">{children}</div>
      <span
        className="rfgrip"
        id="rfGrip"
        title={traduz('Arraste para redimensionar')}
        aria-hidden="true"
        onPointerDown={(e) => arrasta(e, (g, dx, dy) => ({ ...g, w: g.w + dx, h: g.h + dy }))}
      />
    </aside>
  )
}

/* ---------- CARTAO ---------- */

function Cartao({ sid, c, arrastando }: Readonly<{ sid: string; c: CenaGuia; arrastando: boolean }>) {
  const { vmin } = useVocab()
  const tb = blocoDoTipo(c, 'trilha')
  const te = blocoDoTipo(c, 'testes')
  const ib = blocoDoTipo(c, 'imagens')
  const faixa = tb ? itensDe<ItemTrilha>(tb)[0] : undefined
  const testes = te ? itensDe(te).length : 0
  const imagens = ib ? itensDe<string>(ib).slice(0, 4) : []
  const n = txt(c.n)
  const titulo = txt(c.titulo)
  return (
    <div className={'card' + (c.feito ? ' done' : '') + (arrastando ? ' dragging' : '')} data-scn={c.id}>
      <div className="chd">
        <span className="alca enfeite" aria-hidden="true">
          {ALCA}
        </span>
        <MarcaFeita
          sid={sid}
          c={c}
          rotulo={traduz('Marcar a {{cena}} {{titulo}} como feita', { cena: vmin('cena'), titulo })}
        />
        <span className="cn">{n}</span>
        {!!c.forcado && <span className="mini f">{traduz('Obrigatória')}</span>}
      </div>
      <div className="ct">
        <button
          type="button"
          className="cabre"
          onFocus={(e) => {
            const card = e.currentTarget.closest<HTMLElement>('.card')
            if (card) quadroMostra(card)
          }}
        >
          <span className="sr-only">{(c.feito ? traduz('Feita:') + ' ' : '') + vmin('cena') + ' ' + n + ', '}</span>
          {titulo}
        </button>
      </div>
      <div className="cfoot">
        {faixa && (
          <span
            className="mini"
            style={{
              borderColor: corDaCategoria(faixa.cat ?? ''),
              ['--cor' as string]: corDaCategoria(faixa.cat ?? ''),
            }}
          >
            {faixa.faixa}
          </span>
        )}
        {testes > 0 && (
          <span className="mini">
            {testes} {testes === 1 ? traduz('teste') : traduz('testes')}
          </span>
        )}
      </div>
      {!!imagens.length && (
        <div className="thumbs">
          {imagens.map((src, i) => (
            <img key={src + i} src={IMG(src, 'mini')} alt="" loading="lazy" />
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- QUADRO ---------- */

type Alvo = { terr: string; k: number }
type ArrasteFundo = {
  m: 'p'
  sx: number
  sy: number
  ox: number
  oy: number
  lim: boolean
  moved: boolean
  tipo: string
  amostras: { x: number; y: number; t: number }[]
}
type ArrasteCartao = {
  m: 'c'
  node: HTMLElement
  id: string
  sx: number
  sy: number
  moved: boolean
  alvo: Alvo | null
}
type ArrasteTerr = {
  m: 't'
  id: string
  node: HTMLElement
  sx: number
  sy: number
  ox: number
  oy: number
  moved: boolean
}
type Arraste = ArrasteFundo | ArrasteCartao | ArrasteTerr
type Pinca = { d: number; z: number; x: number; y: number; cx: number; cy: number }

function novaCenaNoQuadro(sid: string, tid: string, origem?: Element | null): void {
  const id = poeCena(sid, tid, vocabAgora().Vm)
  lojaSessao.set((e) => ({ ...e, aberta: id }))
  abrirCena(sid, id, { origem, novo: true })
  abreEdicao('scn:' + id, { novo: true })
}

type Props = { s: SessaoGuia; aberto: boolean; painel: ReactNode }

export function Quadro({ s, aberto, painel }: Readonly<Props>) {
  const { Vm, vmin } = useVocab()
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLDivElement>(null)
  const vista = useRef<Vista>({ z: 0.62, x: 10, y: 10 })
  const mexeu = useRef(false)
  const mexT = useRef(0)
  const quadro = useRef(0)
  const zoomAlvo = useRef<{ z: number; mx: number; my: number; cx: number; cy: number } | null>(null)
  const vistaAlvo = useRef<Vista | null>(null)
  const inercia = useRef<{ vx: number; vy: number } | null>(null)
  const suprime = useRef(false)
  const sessao = useRef(s)
  sessao.current = s
  const [auto, setAuto] = useState<Record<string, Pos>>({})
  const [tdrag, setTdrag] = useState<{ id: string; x: number; y: number } | null>(null)
  const [cdrag, setCdrag] = useState<{ id: string; alvo: Alvo | null } | null>(null)
  const terrs = territoriosDe(s)

  const pos = (t: Territorio, i: number): Pos => {
    if (tdrag?.id === t.id) return tdrag
    if (!ehAuto(t, i)) return { x: t.x ?? 0, y: t.y ?? 0 }
    return auto[t.id] ?? tposPadrao(i)
  }

  const aplica = useCallback(() => {
    const c = cv.current
    if (!c) return
    const v = vista.current
    const z = Math.round(v.z * 100) / 100
    c.style.transform = 'translate(' + Math.round(v.x) + 'px,' + Math.round(v.y) + 'px) scale(' + z + ')'
    c.classList.add('mexendo')
    clearTimeout(mexT.current)
    mexT.current = window.setTimeout(() => c.classList.remove('mexendo'), 180)
  }, [])

  const passo = useCallback(() => {
    quadro.current = 0
    const v = vista.current
    const za = zoomAlvo.current
    if (za) {
      const nz = v.z + (za.z - v.z) * 0.28
      const fim = Math.abs(za.z - nz) < 0.002
      v.z = fim ? za.z : nz
      v.x = za.mx - za.cx * v.z
      v.y = za.my - za.cy * v.z
      if (fim) zoomAlvo.current = null
    }
    const va = vistaAlvo.current
    if (va) {
      v.z += (va.z - v.z) * 0.22
      v.x += (va.x - v.x) * 0.22
      v.y += (va.y - v.y) * 0.22
      if (Math.abs(va.z - v.z) < 0.002 && Math.abs(va.x - v.x) < 0.5 && Math.abs(va.y - v.y) < 0.5) {
        vista.current = { ...va }
        vistaAlvo.current = null
      }
    }
    const ine = inercia.current
    if (ine) {
      v.x += ine.vx * 16
      v.y += ine.vy * 16
      ine.vx *= 0.92
      ine.vy *= 0.92
      if (Math.hypot(ine.vx, ine.vy) < 0.02) inercia.current = null
    }
    aplica()
    if (zoomAlvo.current || vistaAlvo.current || inercia.current) quadro.current = requestAnimationFrame(passo)
  }, [aplica])

  const anima = useCallback(() => {
    if (!quadro.current) quadro.current = requestAnimationFrame(passo)
  }, [passo])

  const para = useCallback(() => {
    zoomAlvo.current = null
    vistaAlvo.current = null
    inercia.current = null
    if (quadro.current) cancelAnimationFrame(quadro.current)
    quadro.current = 0
  }, [])

  const leva = useCallback(
    (alvo: Vista) => {
      para()
      if (nivelAgora() === 'desligado') {
        vista.current = alvo
        aplica()
        return
      }
      vistaAlvo.current = alvo
      anima()
    },
    [anima, aplica, para],
  )

  const zoomEm = useCallback(
    (mx: number, my: number, fator: number) => {
      const v = vista.current
      mexeu.current = true
      const base = zoomAlvo.current?.z ?? v.z
      const z = limitaZ(base * fator)
      vistaAlvo.current = null
      inercia.current = null
      if (nivelAgora() === 'desligado') {
        v.x = mx - (mx - v.x) * (z / v.z)
        v.y = my - (my - v.y) * (z / v.z)
        v.z = z
        aplica()
        return
      }
      zoomAlvo.current = { z, mx, my, cx: (mx - v.x) / v.z, cy: (my - v.y) / v.z }
      anima()
    },
    [anima, aplica],
  )

  const enquadra = useCallback(
    (suave = false) => {
      const w = wrap.current
      const c = cv.current
      if (!w || !c) return
      mexeu.current = false
      let maxX = 0
      let maxY = 0
      c.querySelectorAll<HTMLElement>('.terr').forEach((t) => {
        maxX = Math.max(maxX, t.offsetLeft + t.offsetWidth)
        maxY = Math.max(maxY, t.offsetTop + t.offsetHeight)
      })
      const r = w.getBoundingClientRect()
      const pad = 20
      let rw = 0
      let rr = 0
      const rf = w.querySelector<HTMLElement>('#railFloat')
      if (rf && !rf.hidden) {
        if (rf.offsetLeft + rf.offsetWidth / 2 < r.width / 2) rw = rf.offsetLeft + rf.offsetWidth + 16 - pad
        else rr = r.width - rf.offsetLeft + 16 - pad
      }
      const av = Math.max(240, r.width - pad * 2 - rw - rr)
      const ah = Math.max(200, r.height - pad * 2)
      const z = Math.max(0.16, Math.min(1.6 * escalaRaiz(), Math.min(av / (maxX || 1), ah / (maxY || 1))))
      const alvo = { z, x: pad + rw + Math.max(0, (av - maxX * z) / 2), y: pad + Math.max(0, (ah - maxY * z) / 2) }
      if (suave) leva(alvo)
      else {
        para()
        vista.current = alvo
        aplica()
      }
    },
    [aplica, leva, para],
  )

  useLayoutEffect(() => {
    const c = cv.current
    if (!c) return
    const no = (id: string) => c.querySelector<HTMLElement>('.terr[data-terr="' + CSS.escape(id) + '"]')
    const assentados: Ret[] = []
    terrs.forEach((t, i) => {
      const m = no(t.id)
      if (!ehAuto(t, i) && m) assentados.push(retDe(m))
    })
    const novo: Record<string, Pos> = {}
    terrs.forEach((t, i) => {
      if (!ehAuto(t, i)) return
      const m = no(t.id)
      if (!m) return
      const p = { ...tposPadrao(i) }
      const w = m.offsetWidth
      const h = m.offsetHeight
      for (let voltas = terrs.length; voltas > 0; voltas--) {
        const bateu = assentados.find((o) => colide(p, w, h, o))
        if (!bateu) break
        p.y = bateu.y + bateu.h + FOLGA
      }
      novo[t.id] = p
      assentados.push({ ...p, w, h })
    })
    if (JSON.stringify(novo) !== JSON.stringify(auto)) setAuto(novo)
  })

  const primeiro = useRef(true)
  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false
      const t = requestAnimationFrame(() => enquadra())
      return () => cancelAnimationFrame(t)
    }
    enquadra(true)
    return undefined
  }, [aberto, enquadra])

  useEffect(() => {
    const w = wrap.current
    if (!w) return undefined
    let medida = ''
    const ro = new ResizeObserver(() => {
      const k = w.clientWidth + 'x' + w.clientHeight
      if (k === medida) return
      medida = k
      if (!mexeu.current) enquadra()
    })
    ro.observe(w)
    return () => ro.disconnect()
  }, [enquadra])

  useEffect(() => {
    return registraQuadro((e: Element) => {
      const w = wrap.current
      if (!w || !e.closest('#cv')) return false
      const wr = w.getBoundingClientRect()
      const r = e.getBoundingClientRect()
      const pad = 24
      let L = wr.left + pad
      let R = wr.right - pad
      const T = wr.top + pad
      const B = Math.min(wr.bottom, innerHeight) - pad
      const rf = w.querySelector<HTMLElement>('#railFloat')
      if (rf && !rf.hidden) {
        const p = rf.getBoundingClientRect()
        if (p.left + p.width / 2 < wr.left + wr.width / 2) {
          if (R - (p.right + pad) >= 200) L = p.right + pad
        } else if (p.left - pad - L >= 200) R = p.left - pad
      }
      let dx = 0
      let dy = 0
      if (r.left < L || r.width > R - L) dx = L - r.left
      else if (r.right > R) dx = R - r.right
      if (r.top < T || r.height > B - T) dy = T - r.top
      else if (r.bottom > B) dy = B - r.bottom
      if (!dx && !dy) return false
      para()
      vista.current = { ...vista.current, x: vista.current.x + dx, y: vista.current.y + dy }
      aplica()
      return true
    })
  }, [aplica, para])

  useEffect(() => {
    const wr = wrap.current
    const cr = cv.current
    if (!wr || !cr) return
    const w: HTMLDivElement = wr
    const c: HTMLDivElement = cr
    let arr: Arraste | null = null
    let pinca: Pinca | null = null
    const toques = new Map<number, Pos>()

    const doisToques = (): [Pos, Pos] | null => {
      const l = [...toques.values()]
      return l.length === 2 && l[0] && l[1] ? [l[0], l[1]] : null
    }
    const captura = (id: number) => {
      try {
        w.setPointerCapture(id)
      } catch {
        /* NOSONAR */
      }
    }
    const suprimeClique = () => {
      suprime.current = true
      setTimeout(() => {
        suprime.current = false
      }, 60)
    }
    const soltaCartao = () => {
      if (arr?.m !== 'c') return
      arr.node.style.transform = ''
      arr.node.style.pointerEvents = ''
      setCdrag(null)
    }

    function comecaPinca(e: PointerEvent): boolean {
      if (e.pointerType !== 'touch') return false
      toques.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const par = doisToques()
      if (!par) return false
      soltaCartao()
      arr = null
      para()
      const r0 = w.getBoundingClientRect()
      const v = vista.current
      pinca = {
        d: Math.hypot(par[0].x - par[1].x, par[0].y - par[1].y) || 1,
        z: v.z,
        x: v.x,
        y: v.y,
        cx: (par[0].x + par[1].x) / 2 - r0.left,
        cy: (par[0].y + par[1].y) / 2 - r0.top,
      }
      e.preventDefault()
      return true
    }

    function desce(e: PointerEvent): void {
      mexeu.current = true
      if (comecaPinca(e) || foraDoQuadro(e.target)) return
      const alvo = e.target as Element
      const v = vista.current
      const card = alvo.closest<HTMLElement>('.card')
      if (card) {
        para()
        arr =
          e.pointerType === 'touch' && !alvo.closest('.alca')
            ? {
                m: 'p',
                sx: e.clientX,
                sy: e.clientY,
                ox: v.x,
                oy: v.y,
                lim: true,
                moved: false,
                tipo: e.pointerType,
                amostras: [],
              }
            : { m: 'c', node: card, id: card.dataset.scn ?? '', sx: e.clientX, sy: e.clientY, moved: false, alvo: null }
        return
      }
      const t = alvo.closest<HTMLElement>('.terr')
      if (t) {
        const ts = territoriosDe(sessao.current)
        const k = ts.findIndex((x) => x.id === t.dataset.terr)
        if (k >= 0) {
          para()
          arr = {
            m: 't',
            id: t.dataset.terr ?? '',
            node: t,
            sx: e.clientX,
            sy: e.clientY,
            ox: t.offsetLeft,
            oy: t.offsetTop,
            moved: false,
          }
          e.preventDefault()
          captura(e.pointerId)
          return
        }
      }
      para()
      arr = {
        m: 'p',
        sx: e.clientX,
        sy: e.clientY,
        ox: v.x,
        oy: v.y,
        lim: false,
        moved: false,
        tipo: e.pointerType,
        amostras: [],
      }
      e.preventDefault()
      captura(e.pointerId)
    }

    function marcaAlvo(a: ArrasteCartao, x: number, y: number): void {
      const terr = document.elementFromPoint(x, y)?.closest<HTMLElement>('.terr') ?? null
      let novo: Alvo | null = null
      if (terr) {
        const cards = [...terr.querySelectorAll<HTMLElement>('.card')].filter((n) => n !== a.node)
        let k = cards.length
        for (let i = 0; i < cards.length; i++) {
          const r = cards[i]?.getBoundingClientRect()
          if (r && y < r.top + r.height / 2) {
            k = i
            break
          }
        }
        novo = { terr: terr.dataset.terr ?? '', k }
      }
      if (novo?.terr === a.alvo?.terr && novo?.k === a.alvo?.k) return
      a.alvo = novo
      setCdrag({ id: a.id, alvo: novo })
    }

    function movePinca(): void {
      const par = doisToques()
      if (!pinca || !par) return
      const d = Math.hypot(par[0].x - par[1].x, par[0].y - par[1].y) || 1
      const nz = limitaZ((pinca.z * d) / pinca.d)
      vista.current = {
        z: nz,
        x: pinca.cx - (pinca.cx - pinca.x) * (nz / pinca.z),
        y: pinca.cy - (pinca.cy - pinca.y) * (nz / pinca.z),
      }
      aplica()
    }

    function moveCartao(a: ArrasteCartao, e: PointerEvent, dx: number, dy: number): void {
      if (!a.moved) {
        if (parado(dx, dy, 5)) return
        a.moved = true
        e.preventDefault()
        captura(e.pointerId)
        a.node.style.pointerEvents = 'none'
        setCdrag({ id: a.id, alvo: null })
      }
      const z = vista.current.z
      a.node.style.transform = 'translate(' + dx / z + 'px,' + dy / z + 'px)'
      marcaAlvo(a, e.clientX, e.clientY)
    }

    function moveFundo(a: ArrasteFundo, e: PointerEvent, dx: number, dy: number): void {
      if (a.lim && !a.moved) {
        if (parado(dx, dy, 5)) return
        captura(e.pointerId)
      }
      a.moved = true
      vista.current = { ...vista.current, x: a.ox + dx, y: a.oy + dy }
      a.amostras.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
      if (a.amostras.length > 6) a.amostras.shift()
      aplica()
    }

    function moveTerr(a: ArrasteTerr, dx: number, dy: number): void {
      if (!a.moved && parado(dx, dy, 4)) return
      a.moved = true
      const z = vista.current.z
      setTdrag({ id: a.id, x: Math.round(a.ox + dx / z), y: Math.round(a.oy + dy / z) })
    }

    function move(e: PointerEvent): void {
      if (toques.has(e.pointerId)) toques.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinca) {
        movePinca()
        return
      }
      if (!arr) return
      const dx = e.clientX - arr.sx
      const dy = e.clientY - arr.sy
      if (arr.m === 'c') moveCartao(arr, e, dx, dy)
      else if (arr.m === 'p') moveFundo(arr, e, dx, dy)
      else moveTerr(arr, dx, dy)
    }

    function encaixa(a: ArrasteTerr, x0: number, y0: number): void {
      let x = Math.max(0, Math.round(x0 / GRADE) * GRADE)
      let y = Math.max(0, Math.round(y0 / GRADE) * GRADE)
      const w0 = a.node.offsetWidth
      const h0 = a.node.offsetHeight
      const outros = [...c.querySelectorAll<HTMLElement>('.terr')].filter((o) => o !== a.node).map(retDe)
      for (let voltas = outros.length + 1; voltas > 0; voltas--) {
        const bateu = outros.find((o) => colide({ x, y }, w0, h0, o))
        if (!bateu) break
        y = Math.round((bateu.y + bateu.h + FOLGA) / GRADE) * GRADE
      }
      x = Math.max(0, x)
      moveTerritorio(sessao.current.id, a.id, x, y)
    }

    function inerciaDe(a: ArrasteFundo): void {
      if (a.tipo === 'mouse' || nivelAgora() === 'desligado') return
      const l = a.amostras
      const ultimo = l.at(-1)
      const primeiroP = l.find((p) => ultimo && ultimo.t - p.t < 100)
      if (!ultimo || !primeiroP || ultimo.t === primeiroP.t) return
      const dt = ultimo.t - primeiroP.t
      const vx = (ultimo.x - primeiroP.x) / dt
      const vy = (ultimo.y - primeiroP.y) / dt
      if (Math.hypot(vx, vy) < 0.15) return
      inercia.current = { vx, vy }
      anima()
    }

    function sobe(e: PointerEvent): void {
      toques.delete(e.pointerId)
      if (!doisToques()) pinca = null
      const a = arr
      arr = null
      if (a?.m === 'c') {
        a.node.style.transform = ''
        a.node.style.pointerEvents = ''
        setCdrag(null)
        if (a.moved) {
          suprimeClique()
          if (a.alvo) moveCena(sessao.current.id, a.id, a.alvo.terr, a.alvo.k)
        }
      } else if (a?.m === 't') {
        if (a.moved) {
          const z = vista.current.z
          encaixa(a, Math.round(a.ox + (e.clientX - a.sx) / z), Math.round(a.oy + (e.clientY - a.sy) / z))
        }
        setTdrag(null)
      } else if (a?.m === 'p' && a.moved) {
        if (a.lim) suprimeClique()
        inerciaDe(a)
      }
      try {
        w.releasePointerCapture(e.pointerId)
      } catch {
        /* NOSONAR */
      }
    }

    function cancela(e: PointerEvent): void {
      toques.delete(e.pointerId)
      if (!doisToques()) pinca = null
      soltaCartao()
      if (arr?.m === 't') setTdrag(null)
      arr = null
    }

    function roda(e: WheelEvent): void {
      if ((e.target as Element | null)?.closest?.('.railfloat,.cvtools')) return
      e.preventDefault()
      mexeu.current = true
      const r = w.getBoundingClientRect()
      const mx = e.clientX - r.left
      const my = e.clientY - r.top
      const linha = e.deltaMode === 1 ? 16 : 1
      const dx = e.deltaX * linha
      const dy = e.deltaY * linha
      const deMouse = e.deltaMode === 1 || (dx === 0 && Math.abs(dy) >= 50 && Number.isInteger(dy))
      if (e.ctrlKey || deMouse) {
        const fator = deMouse ? (dy < 0 ? 1.12 : 1 / 1.12) : Math.exp(-dy * 0.01) // NOSONAR
        zoomEm(mx, my, fator)
        return
      }
      para()
      vista.current = { ...vista.current, x: vista.current.x - dx, y: vista.current.y - dy }
      aplica()
    }

    w.addEventListener('pointerdown', desce)
    w.addEventListener('pointermove', move)
    w.addEventListener('pointerup', sobe)
    w.addEventListener('pointercancel', cancela)
    w.addEventListener('wheel', roda, { passive: false })
    return () => {
      w.removeEventListener('pointerdown', desce)
      w.removeEventListener('pointermove', move)
      w.removeEventListener('pointerup', sobe)
      w.removeEventListener('pointercancel', cancela)
      w.removeEventListener('wheel', roda)
      para()
    }
  }, [anima, aplica, para, zoomEm])

  function abre(c: CenaGuia, origem: Element): void {
    if (suprime.current) return
    abrirCena(s.id, c.id, { origem })
  }

  function clica(e: React.MouseEvent<HTMLDivElement>): void {
    const t = e.target as Element
    const card = t.closest<HTMLElement>('.card')
    if (!card || t.closest('button:not(.cabre)')) return
    const c = s.cenas.find((x) => x.id === card.dataset.scn)
    if (c) abre(c, card)
  }

  function zoomBotao(k: string): void {
    const w = wrap.current
    if (k === '0' || !w) {
      enquadra(true)
      return
    }
    zoomEm(w.clientWidth / 2, w.clientHeight / 2, k === '+' ? 1.2 : 1 / 1.2)
  }

  const pontos = terrs.map((t, i) => {
    const p = pos(t, i)
    return { x: p.x + LARGURA / 2, y: p.y + 40 }
  })
  const curvas: string[] = []
  for (let i = 0; i < pontos.length - 1; i++) {
    const A = pontos[i]
    const B = pontos[i + 1]
    if (!A || !B) continue
    const mx = (A.x + B.x) / 2
    curvas.push('M' + A.x + ' ' + A.y + ' C ' + mx + ' ' + A.y + ', ' + mx + ' ' + B.y + ', ' + B.x + ' ' + B.y)
  }

  return (
    <div className="cvwrap" id="cvwrap" ref={wrap}>
      <div // NOSONAR
        className="cv"
        id="cv"
        ref={cv}
        onClick={clica}
      >
        <svg className="cvsvg" id="cvsvg" aria-hidden="true">
          {curvas.map((d, i) => (
            <path key={i} /* NOSONAR */ d={d} />
          ))}
        </svg>
        {terrs.map((t, i) => {
          const p = pos(t, i)
          const cor = t.cor || 'var(--line2)'
          const cards = s.cenas.filter((c) => c.territorio === t.id)
          const alvo = cdrag?.alvo?.terr === t.id ? cdrag.alvo.k : -1
          let outros = 0
          const linhas: ReactNode[] = []
          for (const c of cards) {
            if (c.id !== cdrag?.id) {
              if (outros === alvo) linhas.push(<div key="dropline" className="dropline" />)
              outros++
            }
            linhas.push(<Cartao key={c.id} sid={s.id} c={c} arrastando={cdrag?.id === c.id} />)
          }
          if (alvo >= outros) linhas.push(<div key="dropline" className="dropline" />)
          return (
            <div
              key={t.id}
              className="terr"
              data-terr={t.id}
              style={{ left: p.x, top: p.y, width: LARGURA, borderColor: cor }}
            >
              <span className="tl" style={{ ['--cor' as string]: cor, borderColor: cor }}>
                <span className="alca enfeite" aria-hidden="true">
                  {ALCA}
                </span>
                {t.nome}
              </span>
              {linhas}
              <span className="addrow mt-2">
                <button
                  type="button"
                  className="addbtn"
                  data-act="scn-add"
                  data-t={t.id}
                  onClick={(e) => novaCenaNoQuadro(s.id, t.id, e.currentTarget)}
                >
                  + {Vm('cena')}
                </button>
                <button
                  type="button"
                  className="tbtn ico"
                  data-act="terr-ed"
                  data-t={t.id}
                  title={traduz('Editar {{territorio}}', { territorio: vmin('territorio') })}
                  aria-label={traduz('Editar {{territorio}} {{nome}}', {
                    territorio: vmin('territorio'),
                    nome: t.nome,
                  })}
                  onClick={(e) => editarTerritorio(s.id, t.id, e.currentTarget)}
                >
                  {LAPIS}
                </button>
              </span>
            </div>
          )
        })}
      </div>
      <PainelDoQuadro aberto={aberto} wrap={wrap} mudou={() => enquadra(true)}>
        {painel}
      </PainelDoQuadro>
      <fieldset className="cvtools" aria-label={traduz('Zoom do quadro')}>
        <button
          type="button"
          data-z="+"
          title={traduz('Aproximar')}
          aria-label={traduz('Aproximar')}
          onClick={() => zoomBotao('+')}
        >
          +
        </button>
        <button
          type="button"
          data-z="-"
          title={traduz('Afastar')}
          aria-label={traduz('Afastar')}
          onClick={() => zoomBotao('-')}
        >
          −
        </button>
        <button
          type="button"
          data-z="0"
          title={traduz('Enquadrar tudo')}
          aria-label={traduz('Enquadrar tudo')}
          onClick={() => zoomBotao('0')}
        >
          ⤢
        </button>
        <button
          type="button"
          data-act="terr-add"
          title={traduz('Novo {{territorio}}', { territorio: vmin('territorio') })}
          aria-label={traduz('Novo {{territorio}}', { territorio: vmin('territorio') })}
          onClick={(e) => editarTerritorio(s.id, null, e.currentTarget)}
        >
          ⬡
        </button>
      </fieldset>
      <div className="cvhint">
        <span className="so-mouse">{traduz('Clique para abrir · Arraste para mover · Ctrl + scroll dá zoom')}</span>
        <span className="so-toque">{traduz('Toque para abrir · Um dedo move · Dois dedos dão zoom')}</span>
      </div>
    </div>
  )
}
