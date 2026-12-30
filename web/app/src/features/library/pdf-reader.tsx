import { t as traduz } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as EventoTecla } from 'react'
import { carregaCatalogo, lojaBiblioteca, nomeDoc } from '@/shared/state/catalog'
import { abrirArquivos, type OpcoesPdf } from './open-book'
import { carregaPdfjs } from './pdf'
import { teclaDaCamada } from '@/shared/lib/shortcuts'
import { lojaApp, useApp, useVocab } from '@/shared/state/state'
import { nivelAgora } from '@/motion/level'
import { som } from '@/motion/sounds'
import { DUR } from '@/motion/tokens'
import { aviso, janela } from '@/shared/layers/layers'

/* ---------- DOCUMENTOS ABERTOS ---------- */

const abertos = new Map<string, Promise<PDFDocumentProxy>>()
let listaVista: unknown = null

lojaBiblioteca.assina(() => {
  const l = lojaBiblioteca.get().listaDocs
  if (l === listaVista) return
  listaVista = l
  abertos.clear()
})

function abreDoc(url: string): Promise<PDFDocumentProxy> {
  const ja = abertos.get(url)
  if (ja !== undefined) return ja
  const p = carregaPdfjs().then((m) => m.getDocument({ url }).promise)
  p.catch(() => abertos.delete(url))
  abertos.set(url, p)
  return p
}

/* ---------- DESENHO ---------- */

const ZOOM_MIN = 0.4
const ZOOM_MAX = 4
const PASSO_ZOOM = 1.18

function mostraTexto(b: HTMLElement, texto: string): void {
  const p = document.createElement('p')
  p.className = 'empty'
  p.textContent = texto
  b.replaceChildren(p)
}

function medeCaixa(b: HTMLElement): { w: number; h: number } {
  const cs = getComputedStyle(b)
  const w = b.clientWidth - Number.parseFloat(cs.paddingLeft) - Number.parseFloat(cs.paddingRight) - 2
  const h = b.clientHeight - Number.parseFloat(cs.paddingTop) - Number.parseFloat(cs.paddingBottom) - 2
  return { w: w > 80 ? w : 900, h: h > 80 ? h : 1200 }
}

async function pintaPagina(doc: PDFDocumentProxy, n: number, b: HTMLElement, zoom: number): Promise<HTMLCanvasElement> {
  const pg = await doc.getPage(n)
  const { w, h } = medeCaixa(b)
  const v1 = pg.getViewport({ scale: 1 })
  const vp = pg.getViewport({ scale: Math.max(0.2, Math.min(w / v1.width, h / v1.height) * zoom) })
  const dpr = Math.min(2, devicePixelRatio || 1)
  const cv = document.createElement('canvas')
  cv.width = Math.round(vp.width * dpr)
  cv.height = Math.round(vp.height * dpr)
  cv.style.width = Math.round(vp.width) + 'px'
  cv.style.height = Math.round(vp.height) + 'px'
  const cx = cv.getContext('2d')
  if (!cx) throw new Error(traduz('sem canvas'))
  await pg.render({
    canvas: cv,
    canvasContext: cx,
    viewport: vp,
    transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0],
  }).promise
  return cv
}

function trocaCanvas(b: HTMLElement, cv: HTMLCanvasElement, dir: number, timer: { t: number }): void {
  const velho = b.querySelector('canvas:not(.sai)')
  const nivel = nivelAgora()
  if (dir && velho && nivel === 'completo') {
    b.querySelectorAll('canvas.sai').forEach((x) => x.remove())
    velho.className = 'sai'
    cv.className = 'vem'
    b.classList.add('virando')
    b.dataset.dir = dir > 0 ? 'f' : 'b'
    b.style.setProperty('--dir', dir > 0 ? '1' : '-1')
    b.appendChild(cv)
    clearTimeout(timer.t)
    timer.t = globalThis.setTimeout(() => {
      b.querySelectorAll('canvas.sai').forEach((x) => x.remove())
      b.querySelectorAll('canvas.vem').forEach((x) => {
        x.className = ''
      })
      b.classList.remove('virando')
    }, 650)
    return
  }
  b.replaceChildren(cv)
  b.classList.remove('virando')
  if (dir && nivel === 'suave') cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.curta * 1000 })
}

/* ---------- LEITOR ---------- */

type PropsLeitor = {
  ab: string
  url: string
  inicio: number
  alca: { id: number }
  voltar?: () => void
  fechar: () => void
}

function Leitor({ ab, url, inicio, alca, voltar, fechar }: Readonly<PropsLeitor>) {
  const box = useRef<HTMLDivElement>(null)
  const st = useRef({ p: inicio, z: 1, doc: null as PDFDocumentProxy | null, ocupado: false, refaz: false, dir: 0 })
  const timer = useRef({ t: 0 })
  const [total, setTotal] = useState<number | null>(null)
  const [num, setNum] = useState(String(inicio))

  const desenha = useCallback(async (dir: number): Promise<void> => {
    const s = st.current
    const b = box.current
    if (!s.doc || !b) return
    if (s.ocupado) {
      s.refaz = true
      s.dir = dir || s.dir
      return
    }
    s.ocupado = true
    s.p = Math.max(1, Math.min(s.doc.numPages, s.p))
    setNum(String(s.p))
    try {
      trocaCanvas(b, await pintaPagina(s.doc, s.p, b, s.z), dir, timer.current)
    } catch {
      if (!b.querySelector('canvas')) mostraTexto(b, traduz('Falha ao abrir o PDF.'))
    }
    s.ocupado = false
    if (s.refaz) {
      const d = s.dir
      s.refaz = false
      s.dir = 0
      await desenha(d)
    }
  }, [])

  const vai = useCallback(
    (d: number): void => {
      const s = st.current
      if (!s.doc) return
      const n = Math.max(1, Math.min(s.doc.numPages, s.p + d))
      if (n === s.p) return
      s.p = n
      som('pagina')
      void desenha(d)
    },
    [desenha],
  )

  useLayoutEffect(() => {
    const b = box.current
    if (b) mostraTexto(b, traduz('Abrindo o PDF…'))
  }, [])

  useEffect(() => {
    let vivo = true
    abreDoc(url)
      .then((doc) => {
        if (!vivo) return
        st.current.doc = doc
        setTotal(doc.numPages)
        globalThis.setTimeout(() => {
          if (vivo) void desenha(0)
        }, 60)
      })
      .catch(() => {
        if (vivo && box.current) mostraTexto(box.current, traduz('Falha ao abrir o PDF.'))
      })
    return () => {
      vivo = false
    }
  }, [url, desenha])

  useEffect(() => {
    const b = box.current
    if (!b) return
    let acumulado = 0
    let espera = 0
    const roda = (e: WheelEvent) => {
      if (e.ctrlKey) return
      e.preventDefault()
      acumulado += e.deltaY
      if (Math.abs(acumulado) > 120) {
        vai(acumulado > 0 ? 1 : -1)
        acumulado = 0
      }
    }
    const tecla = (e: KeyboardEvent) => {
      if (!teclaDaCamada(e, alca.id)) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault()
        vai(1)
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        vai(-1)
      }
    }
    const refaz = () => {
      clearTimeout(espera)
      espera = globalThis.setTimeout(() => {
        void desenha(0)
      }, 160)
    }
    const saiuDaTelaCheia = () => {
      if (!document.fullscreenElement) b.closest('.sheet')?.classList.remove('fs')
      refaz()
    }
    b.addEventListener('wheel', roda, { passive: false })
    document.addEventListener('keydown', tecla)
    globalThis.addEventListener('resize', refaz)
    document.addEventListener('fullscreenchange', saiuDaTelaCheia)
    const t = timer.current
    return () => {
      b.removeEventListener('wheel', roda)
      document.removeEventListener('keydown', tecla)
      globalThis.removeEventListener('resize', refaz)
      document.removeEventListener('fullscreenchange', saiuDaTelaCheia)
      clearTimeout(espera)
      clearTimeout(t.t)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
    }
  }, [alca, vai, desenha])

  function zoom(z: number): void {
    st.current.z = z
    void desenha(0)
  }

  function irPara(): void {
    const s = st.current
    const n = Number.parseInt(num, 10)
    if (!Number.isFinite(n) || n === s.p) {
      setNum(String(s.p))
      return
    }
    const a = s.p
    s.p = n
    void desenha(Math.sign(n - a))
  }

  function teclaNoNumero(e: EventoTecla<HTMLInputElement>): void {
    if (e.key !== 'Enter') return
    e.preventDefault()
    irPara()
  }

  function telaCheia(): void {
    const sheet = box.current?.closest<HTMLElement>('.sheet')
    if (!sheet) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined)
      sheet.classList.remove('fs')
      return
    }
    sheet.classList.add('fs')
    sheet.requestFullscreen().catch(() => {
      sheet.classList.remove('fs')
      aviso(traduz('Tela cheia não permitida aqui'))
    })
  }

  function texto(): void {
    const n = st.current.p
    fechar()
    import('./search-window').then((m) => m.abrePagina(ab, n, '', voltar)).catch(() => undefined)
  }

  return (
    <div className="pdfwrap">
      <div className="pdfbar">
        <span className="pnum">
          {traduz('Página')}{' '}
          <input
            id="pNum"
            type="number"
            min={1}
            max={total ?? undefined}
            value={num}
            aria-label={traduz('Página')}
            onChange={(e) => setNum(e.target.value)}
            onBlur={irPara}
            onKeyDown={teclaNoNumero}
          />{' '}
          {traduz('de')} <b id="pTot">{total ?? '?'}</b>
        </span>
        <button
          type="button"
          className="btn sec"
          id="pOut"
          aria-label={traduz('Diminuir')}
          title={traduz('Diminuir')}
          onClick={() => zoom(Math.max(ZOOM_MIN, st.current.z / PASSO_ZOOM))}
        >
          −
        </button>
        <button
          type="button"
          className="btn sec"
          id="pIn"
          aria-label={traduz('Aumentar')}
          title={traduz('Aumentar')}
          onClick={() => zoom(Math.min(ZOOM_MAX, st.current.z * PASSO_ZOOM))}
        >
          +
        </button>
        <button type="button" className="btn sec" id="pFs" onClick={telaCheia}>
          {traduz('Tela cheia')}
        </button>
        <button type="button" className="btn sec" id="pFit" onClick={() => zoom(1)}>
          {traduz('Ajustar')}
        </button>
        <button type="button" className="btn sec" id="pTxt" onClick={texto}>
          {traduz('Texto da página')}
        </button>
        <span className="muted sm">{traduz('Setas ou rolagem mudam de página')}</span>
      </div>
      <div className="pdfstage">
        <button
          type="button"
          className="pdfnav l"
          id="pPrev"
          aria-label={traduz('Página anterior')}
          onClick={() => vai(-1)}
        >
          ‹
        </button>
        <div className="pdfcanvas" id="pCanvas" ref={box} />
        <button
          type="button"
          className="pdfnav r"
          id="pNext"
          aria-label={traduz('Próxima página')}
          onClick={() => vai(1)}
        >
          ›
        </button>
      </div>
    </div>
  )
}

/* ---------- LIVRO QUE NAO FOI ENVIADO ---------- */

function Ausente({ ab, fechar }: Readonly<{ ab: string; fechar: () => void }>) {
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const { vmin } = useVocab()
  return (
    <div className="libbox">
      <p>{frase(traduz('O PDF de <1>{{ab}}</1> ainda não foi enviado.', { ab: nomeDoc(ab) }), [(x) => <b>{x}</b>])}</p>
      {mestre ? (
        <button
          type="button"
          className="btn"
          id="lc2"
          onClick={() => {
            fechar()
            abrirArquivos('livros')
          }}
        >
          {traduz('Enviar o livro')}
        </button>
      ) : (
        <p className="sm muted">{traduz('Peça ao {{mestre}} para enviar esse livro.', { mestre: vmin('mestre') })}</p>
      )}
    </div>
  )
}

/* ---------- ABRIR ---------- */

export async function abrePdf(abrev: string, pagina: number, o: OpcoesPdf = {}): Promise<void> {
  const ab = String(abrev || '')
    .toUpperCase()
    .trim()
  const cid = lojaApp.get().cid
  if (cid === null) return
  await carregaCatalogo(cid)
  const d = lojaBiblioteca.get().docs[ab]
  if (!d?.url) {
    janela(traduz('Abrir documento'), (fechar) => <Ausente ab={ab} fechar={fechar} />, {
      origem: o.origem,
      voltar: o.voltar,
    })
    return
  }
  try {
    await carregaPdfjs()
  } catch {
    aviso(traduz('Não deu para abrir o leitor de PDF'), 'erro')
    return
  }
  const alca = { id: 0 }
  const inicio = Math.max(1, Math.floor(pagina) || 1)
  const j = janela(
    d.nome || nomeDoc(ab),
    (fechar) => <Leitor ab={ab} url={d.url} inicio={inicio} alca={alca} voltar={o.voltar} fechar={fechar} />,
    { larga: true, classe: 'pdfsheet', fundo: 'pdfov', origem: o.origem, voltar: o.voltar },
  )
  alca.id = j.id
}
