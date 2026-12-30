import { t as traduz } from '@/shared/i18n/i18n'
import {
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  usePresence,
  type PanInfo,
  type TargetAndTransition,
} from 'motion/react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as EventoTecla,
  type PointerEvent as EventoPonteiro,
} from 'react'
import { D20, IconeFechar } from '@/shared/ui/icons'
import { ContornoDoAviso } from '@/shared/ui/toast-outline'
import { entraAviso, entraJanela, saiAviso, saiJanela, temAvisoDoTema } from '@/immersion'
import { CELULAR, useMedia } from '@/shared/lib/viewport'
import { nivelAgora, useNivel, type Nivel } from '@/motion/level'
import { som } from '@/motion/sounds'
import { CURVA, DIST, DUR, MOLA } from '@/motion/tokens'
import {
  fecharCamada,
  lojaCamadas,
  tiraAviso,
  useAvisos,
  useCamadas,
  type Aviso,
  type Camada,
  type CamadaJanela,
  type CamadaMenu,
} from './layers'
import { devolveFoco, focar, prendeTab, primeiroCampo } from './focus'

const CURVA_CSS = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

function umaVez(f: (() => void) | undefined): () => void {
  let feito = false
  return () => {
    if (feito) return
    feito = true
    f?.()
  }
}
const ms = (s: number) => s * 1000

/* ---------- JANELA ---------- */

function volta(c: CamadaJanela): void {
  fecharCamada(c.id)
  if (!lojaCamadas.get().lista.some((x) => x.id === c.id)) c.o.voltar?.()
}

const DOCUMENTO = /pdfsheet|fichasheet|cenasheet|cheiosheet|pgsheet/

function ehDocumento(c: CamadaJanela): boolean {
  return DOCUMENTO.test(c.o.classe ?? '')
}

function ehLateral(c: CamadaJanela): boolean {
  return /\blateral\b/.test(c.o.classe ?? '')
}

function entradaDaJanela(caixa: HTMLElement, c: CamadaJanela, folha: boolean): void {
  const nivel = nivelAgora()
  if (nivel === 'desligado') return
  if (!folha && !ehLateral(c) && entraJanela(caixa, c.origem ?? null, ehDocumento(c))) return
  if (nivel === 'suave') {
    caixa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(DUR.curta), fill: 'backwards' })
    return
  }
  if (ehLateral(c)) {
    caixa.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], {
      duration: ms(DUR.tela),
      easing: CURVA_CSS(CURVA.move),
      fill: 'backwards',
    })
    return
  }
  if (folha) {
    caixa.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], {
      duration: ms(DUR.tela + 0.04),
      easing: CURVA_CSS(CURVA.move),
      fill: 'backwards',
    })
    return
  }
  const o = c.origem
  if (o && o.width > 0 && o.height > 0) {
    const f = caixa.getBoundingClientRect()
    const de = `translate(${o.left - f.left}px, ${o.top - f.top}px) scale(${o.width / f.width}, ${o.height / f.height})`
    caixa.animate(
      [
        { transformOrigin: 'top left', transform: de, opacity: 0 },
        { transformOrigin: 'top left', opacity: 1, offset: 0.35 },
        { transformOrigin: 'top left', transform: 'none', opacity: 1 },
      ],
      { duration: ms(DUR.tela + 0.04), easing: CURVA_CSS(CURVA.move), fill: 'backwards' },
    )
    return
  }
  caixa.animate(
    [
      { opacity: 0, transform: `translateY(${DIST.media}px) scale(.975)` },
      { opacity: 1, transform: 'none' },
    ],
    { duration: ms(DUR.tela), easing: CURVA_CSS(CURVA.entra), fill: 'backwards' },
  )
}

function saidaDaJanela(caixa: HTMLElement, c: CamadaJanela, folha: boolean, y: number): Promise<unknown> {
  const nivel = nivelAgora()
  if (nivel === 'desligado') return Promise.resolve()
  const opcoes: KeyframeAnimationOptions = {
    duration: ms(nivel === 'suave' ? DUR.curta : DUR.media),
    easing: CURVA_CSS(CURVA.sai),
    fill: 'forwards',
  }
  if (nivel === 'suave') return caixa.animate([{ opacity: 1 }, { opacity: 0 }], opcoes).finished
  if (ehLateral(c)) return caixa.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], opcoes).finished
  const alvo = c.o.origem?.isConnected ? c.o.origem.getBoundingClientRect() : null
  const tematica = folha ? null : saiJanela(caixa, alvo, ehDocumento(c))
  if (tematica) return tematica
  if (folha)
    return caixa.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(100%)' }], opcoes).finished
  if (alvo && alvo.width > 0) {
    const f = caixa.getBoundingClientRect()
    const para = `translate(${alvo.left - f.left}px, ${alvo.top - f.top}px) scale(${alvo.width / f.width}, ${alvo.height / f.height})`
    return caixa.animate(
      [
        { transformOrigin: 'top left', transform: 'none', opacity: 1 },
        { transformOrigin: 'top left', opacity: 1, offset: 0.6 },
        { transformOrigin: 'top left', transform: para, opacity: 0 },
      ],
      opcoes,
    ).finished
  }
  return caixa.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(6px) scale(.985)' },
    ],
    opcoes,
  ).finished
}

function Janela({ c, topo, atras }: Readonly<{ c: CamadaJanela; topo: boolean; atras: boolean }>) {
  const fundo = useRef<HTMLDivElement>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const desceu = useRef<EventTarget | null>(null)
  const [presente, solta] = usePresence()
  const folha = useMedia(CELULAR) && !ehLateral(c)
  const nivel = useNivel()
  const y = useMotionValue(0)
  const arraste = useDragControls()
  const fechar = useCallback(() => fecharCamada(c.id), [c.id])
  const tid = 'ovt' + c.id

  useLayoutEffect(() => {
    const cx = caixa.current
    const fd = fundo.current
    if (!cx || !fd) return
    som('abre')
    if (nivelAgora() !== 'desligado')
      fd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(DUR.media), fill: 'backwards' })
    entradaDaJanela(cx, c, folha)
    if (!focar(primeiroCampo(cx, c.o.foco))) focar(cx)
  }, [])

  useLayoutEffect(() => {
    if (presente) return
    const cx = caixa.current
    const fd = fundo.current
    if (!cx || !fd) {
      solta?.()
      return
    }
    som('fecha')
    fd.inert = true
    const fim = umaVez(solta)
    if (nivelAgora() !== 'desligado')
      fd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(DUR.media), fill: 'forwards' })
    saidaDaJanela(cx, c, folha, y.get()).then(fim, fim)
    const limite = setTimeout(fim, 700)
    return () => clearTimeout(limite)
  }, [presente, solta, c, folha, y])

  function soltou(_: unknown, info: PanInfo): void {
    const altura = caixa.current?.offsetHeight ?? 400
    if (info.offset.y > altura * 0.3 || info.velocity.y > 600) fechar()
  }

  function puxa(e: EventoPonteiro<HTMLElement>): void {
    if (!folha || c.o.travada || (e.target as HTMLElement).closest('button')) return
    arraste.start(e)
  }

  const classes = [
    'ov',
    folha ? 'folha' : '',
    atras ? 'atras' : '',
    c.o.alerta ? 'alerta' : '',
    c.o.travada ? 'ocupada' : '',
    c.o.fundo ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  const sheet = ['sheet', c.o.larga ? 'wide' : '', c.o.classe ?? ''].filter(Boolean).join(' ')

  return (
    <div // NOSONAR
      ref={fundo}
      className={classes}
      data-camada={c.id}
      aria-hidden={topo ? undefined : true}
      onPointerDown={(e) => {
        desceu.current = e.target
      }}
      onClick={(e) => {
        if (!c.o.firme && e.target === e.currentTarget && desceu.current === e.currentTarget) fechar()
      }}
    >
      <motion.div
        ref={caixa}
        className={sheet}
        role={c.o.alerta ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={tid}
        tabIndex={-1}
        style={{ y }}
        drag={folha ? 'y' : false}
        dragListener={false}
        dragControls={arraste}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        dragTransition={
          nivel === 'desligado'
            ? { bounceStiffness: 2000, bounceDamping: 100 }
            : { bounceStiffness: 420, bounceDamping: 34 }
        }
        onDragEnd={soltou}
      >
        {folha && <span className="puxador" aria-hidden="true" onPointerDown={puxa} />}
        <div className="shead" onPointerDown={puxa}>
          {c.o.voltar && (
            <button type="button" className="backb" data-back onClick={() => volta(c)}>
              {traduz('‹ Voltar')}
            </button>
          )}
          <h2 id={tid} className="stit">
            {c.titulo}
          </h2>
          {c.o.cabeca?.()}
          {!c.o.travada && (
            <button
              type="button"
              className="x"
              aria-label={traduz('Fechar')}
              title={traduz('Fechar (Esc)')}
              onClick={fechar}
            >
              <IconeFechar />
            </button>
          )}
        </div>
        <div className="sbodyscroll">{c.corpo(fechar)}</div>
      </motion.div>
    </div>
  )
}

/* ---------- PROJECAO ---------- */

function voo(img: HTMLElement, o: DOMRect): Keyframe {
  const f = img.getBoundingClientRect()
  const s = o.width / (f.width || 1)
  const dx = o.left + o.width / 2 - (f.left + f.width / 2)
  const dy = o.top + o.height / 2 - (f.top + f.height / 2)
  return { transform: `translate(${dx}px, ${dy}px) scale(${s})` }
}

function Projecao({ c, topo }: Readonly<{ c: CamadaJanela; topo: boolean }>) {
  const ref = useRef<HTMLDivElement>(null)
  const [presente, solta] = usePresence()
  const fechar = useCallback(() => fecharCamada(c.id), [c.id])

  useLayoutEffect(() => {
    const raiz = ref.current
    if (!raiz) return
    som('abre')
    focar(raiz.querySelector('[data-close]'))
    const nivel = nivelAgora()
    if (nivel === 'desligado') return
    raiz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(DUR.media), fill: 'backwards' })
    const img = raiz.querySelector('img')
    const o = c.origem
    if (nivel !== 'completo' || !img || !o || o.width <= 0) return
    img.style.opacity = '0'
    let feito = false
    const voa = () => {
      if (feito) return
      feito = true
      img.style.opacity = ''
      img.animate([voo(img, o), { transform: 'none' }], {
        duration: ms(DUR.tela + 0.06),
        easing: CURVA_CSS(CURVA.move),
        fill: 'backwards',
      })
    }
    img.decode().then(voa, voa)
    const limite = setTimeout(voa, 350)
    return () => clearTimeout(limite)
  }, [])

  useLayoutEffect(() => {
    if (presente) return
    const raiz = ref.current
    if (!raiz) {
      solta?.()
      return
    }
    som('fecha')
    raiz.inert = true
    const nivel = nivelAgora()
    if (nivel === 'desligado') {
      solta?.()
      return
    }
    const fim = umaVez(solta)
    const opcoes: KeyframeAnimationOptions = { duration: ms(DUR.media), easing: CURVA_CSS(CURVA.sai), fill: 'forwards' }
    const img = raiz.querySelector('img')
    const alvo = c.o.origem?.isConnected ? c.o.origem.getBoundingClientRect() : null
    if (nivel === 'completo' && img && alvo && alvo.width > 0)
      img.animate([{ transform: 'none' }, voo(img, alvo)], opcoes)
    raiz.animate([{ opacity: 1 }, { opacity: 0 }], opcoes).finished.then(fim, fim)
    const limite = setTimeout(fim, 600)
    return () => clearTimeout(limite)
  }, [presente, solta, c])

  return (
    <div // NOSONAR
      ref={ref}
      className="proj"
      data-camada={c.id}
      data-flip
      role="dialog"
      aria-modal="true"
      aria-label={c.titulo}
      aria-hidden={topo ? undefined : true}
      onClick={(e) => {
        if (e.target === e.currentTarget) fechar()
      }}
    >
      {c.corpo(fechar)}
    </div>
  )
}

/* ---------- MENU ---------- */

function posiciona(m: HTMLElement, ancora: HTMLElement, alinha: CamadaMenu['alinha']): void {
  const r = ancora.getBoundingClientRect()
  const w = m.offsetWidth
  const h = m.offsetHeight
  const left = Math.max(8, Math.min(alinha === 'esquerda' ? r.left : r.right - w, innerWidth - w - 8))
  let top = r.bottom + 6
  const acima = top + h > innerHeight - 8
  if (acima) top = Math.max(8, r.top - h - 6)
  Object.assign(m.style, { position: 'fixed', left: left + 'px', top: top + 'px' })
  const lado = r.left + r.width / 2 - left
  m.style.transformOrigin = `${Math.max(0, Math.min(w, lado))}px ${acima ? '100%' : '0'}`
  m.dataset.lado = acima ? 'acima' : 'abaixo'
}

const ITEM_DO_MENU = '[role^=menuitem]:not([disabled])'

const TECLA_MENU: Record<string, (i: number, n: number) => number> = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
}

function Menu({ c }: Readonly<{ c: CamadaMenu }>) {
  const ref = useRef<HTMLDivElement>(null)
  const [presente, solta] = usePresence()

  const fecha = useCallback(
    (devolve: boolean) => {
      fecharCamada(c.id)
      if (devolve) focar(c.ancora)
    },
    [c],
  )

  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    posiciona(m, c.ancora, c.alinha)
    const nivel = nivelAgora()
    if (nivel === 'completo') {
      const dy = m.dataset.lado === 'acima' ? 6 : -6
      m.animate(
        [
          { opacity: 0, transform: `translateY(${dy}px) scale(.96)` },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: ms(DUR.media),
          easing: CURVA_CSS(CURVA.entra),
          fill: 'backwards',
        },
      )
    } else if (nivel === 'suave') {
      m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(DUR.curta), fill: 'backwards' })
    }
    focar(m.querySelector('[aria-checked=true]') ?? m.querySelector(ITEM_DO_MENU))
  }, [c])

  useLayoutEffect(() => {
    if (presente) return
    const m = ref.current
    if (!m || nivelAgora() === 'desligado') {
      solta?.()
      return
    }
    m.inert = true
    m.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: ms(DUR.curta),
      easing: 'ease-in',
      fill: 'forwards',
    }).finished.then(
      () => solta?.(),
      () => solta?.(),
    )
  }, [presente, solta])

  useEffect(() => {
    if (!presente) return
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (!ref.current?.contains(alvo) && !c.ancora.contains(alvo)) fecha(false)
    }
    const redimensiona = () => fecha(false)
    document.addEventListener('pointerdown', fora, true)
    addEventListener('resize', redimensiona)
    return () => {
      document.removeEventListener('pointerdown', fora, true)
      removeEventListener('resize', redimensiona)
    }
  }, [presente, c, fecha])

  function tecla(e: EventoTecla<HTMLDivElement>): void {
    const itens = [...(ref.current?.querySelectorAll<HTMLElement>(ITEM_DO_MENU) ?? [])]
    const anda = TECLA_MENU[e.key]
    if (anda && itens.length) {
      e.preventDefault()
      focar(itens[anda(itens.indexOf(document.activeElement as HTMLElement), itens.length)])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      fecha(true)
    } else if (e.key === 'Tab') {
      fecha(false)
    }
  }

  return (
    <div className="menucamada" data-camada={c.id}>
      <div ref={ref} className="menu" role="menu" tabIndex={-1} aria-label={c.titulo} onKeyDown={tecla}>
        {c.itens.map((x, i) => (
          <button
            key={x.rotulo + i}
            type="button"
            className={'mi' + (x.perigo ? ' dang' : '')}
            role={x.marcado === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={x.marcado}
            lang={x.idioma}
            disabled={x.desligado}
            onClick={() => {
              fecha(true)
              c.escolheu(x.valor)
            }}
          >
            {x.imagem && <img className="mibandeira" src={x.imagem} alt="" />}
            <span className="mt">{x.rotulo}</span>
            {x.dica && <span className="ms">{x.dica}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- AVISOS ---------- */

const ICONE_AVISO: Partial<Record<Aviso['tipo'], string>> = { ok: '✓', erro: '!', aviso: '!' }

type Gesto = { de: TargetAndTransition; sai: TargetAndTransition; vai?: TargetAndTransition['transition'] }

const GESTO_PADRAO: Gesto = { de: { opacity: 0, x: DIST.media }, sai: { opacity: 0, scale: 0.96 } }

const GESTO_DO_ESTILO: Record<string, Gesto> = {
  fantasia: { de: { opacity: 0, y: -DIST.curta, scale: 0.98 }, sai: { opacity: 0, y: -DIST.curta / 2 } },
  terror: {
    de: { opacity: 0, scale: 1.03 },
    sai: { opacity: 0, transition: { duration: DUR.tela } },
    vai: { duration: DUR.painel, ease: CURVA.entra },
  },
  misterio: { de: { opacity: 0, scale: 1.05 }, sai: { opacity: 0, scale: 0.97 } },
  investigacao: {
    de: { opacity: 0, scale: 1.12, rotate: -2 },
    sai: { opacity: 0, x: DIST.longa },
    vai: { duration: DUR.media, ease: CURVA.move },
  },
  ficcao: {
    de: { opacity: 0, scaleX: 0.25, originX: 1 },
    sai: { opacity: 0, scaleX: 0.25, originX: 1 },
    vai: { duration: DUR.media, ease: CURVA.move },
  },
  steampunk: { de: { opacity: 0, y: -DIST.media }, sai: { opacity: 0, y: -DIST.curta }, vai: MOLA.firme },
}

function gestoDoAviso(): Gesto {
  return GESTO_DO_ESTILO[document.documentElement.dataset.estilo ?? ''] ?? GESTO_PADRAO
}

type MovimentoDoAviso = {
  entrada: TargetAndTransition | false
  saida?: TargetAndTransition
  vai: TargetAndTransition['transition']
}

function movimentoDoAviso(nivel: Nivel, tematico: boolean, gesto: Gesto): MovimentoDoAviso {
  const vai = nivel === 'completo' ? (gesto.vai ?? { duration: DUR.tela, ease: CURVA.entra }) : { duration: DUR.curta }
  if (tematico) return { entrada: false, vai }
  if (nivel === 'desligado') return { entrada: false, saida: { opacity: 0, transition: { duration: 0 } }, vai }
  if (nivel === 'completo') return { entrada: gesto.de, saida: gesto.sai, vai }
  return { entrada: { opacity: 0 }, saida: { opacity: 0 }, vai }
}

function AvisoItem({ a }: Readonly<{ a: Aviso }>) {
  const nivel = useNivel()
  const el = useRef<HTMLDivElement>(null)
  const [tematico] = useState(temAvisoDoTema)
  const [gesto] = useState(gestoDoAviso)
  const [presente, solta] = usePresence()

  useLayoutEffect(() => {
    if (tematico && el.current) entraAviso(el.current)
  }, [tematico])

  useLayoutEffect(() => {
    if (presente) return
    const p = tematico && el.current ? saiAviso(el.current) : null
    if (!p) {
      solta?.()
      return
    }
    const fim = umaVez(solta)
    p.then(fim, fim)
    const t = setTimeout(fim, 1500)
    return () => clearTimeout(t)
  }, [presente, solta, tematico])
  const [pausado, setPausado] = useState(false)
  const resta = useRef(a.duracao)
  const inicio = useRef(0)

  useEffect(() => {
    if (pausado) return
    inicio.current = Date.now()
    const t = setTimeout(() => tiraAviso(a.id), resta.current)
    return () => {
      clearTimeout(t)
      resta.current = Math.max(0, resta.current - (Date.now() - inicio.current))
    }
  }, [pausado, a.id])

  const pausa = () => setPausado(true)
  const segue = () => setPausado(false)
  const completo = nivel === 'completo'
  const mov = movimentoDoAviso(nivel, tematico, gesto)

  return (
    <motion.div
      ref={el}
      layout={completo && !tematico ? 'position' : false}
      className={
        'toast' +
        (a.tipo ? ' ' + a.tipo : '') +
        (a.acao ? ' act' : '') +
        (a.rol ? ' rol' : '') +
        (pausado ? ' pausa' : '')
      }
      initial={mov.entrada}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1, scaleX: 1, rotate: 0 }}
      exit={mov.saida}
      transition={mov.vai}
      onPointerEnter={pausa}
      onPointerLeave={segue}
      onFocus={pausa}
      onBlur={segue}
    >
      <i className="tamb" aria-hidden="true">
        <i />
        <i />
        <i />
      </i>
      {ICONE_AVISO[a.tipo] && (
        <span className="tico" aria-hidden="true">
          {ICONE_AVISO[a.tipo]}
        </span>
      )}
      {a.rol && <D20 />}
      {a.rol ? (
        <span className="ttx">
          {a.rol.texto}: <b>{a.rol.valor}</b>
        </span>
      ) : (
        <span className="ttx">{a.msg}</span>
      )}
      {a.acao && (
        <button
          type="button"
          data-acao="1"
          onClick={() => {
            tiraAviso(a.id)
            a.acao?.faz()
          }}
        >
          {a.acao.rotulo}
        </button>
      )}
      <button type="button" className="tx" aria-label={traduz('Fechar aviso')} onClick={() => tiraAviso(a.id)}>
        <IconeFechar />
      </button>
      <ContornoDoAviso duracao={a.duracao} />
    </motion.div>
  )
}

function Avisos() {
  const lista = useAvisos()
  return (
    <div className="toasts" role="status" aria-live="polite" aria-atomic="false">
      <AnimatePresence initial={false}>
        {lista.map((a) => (
          <AvisoItem key={a.id} a={a} />
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ---------- CAMADAS ---------- */

function sheetDe(c: Camada | undefined): HTMLElement | null {
  return c
    ? document.querySelector<HTMLElement>(`[data-camada="${c.id}"] [role$=dialog],[data-camada="${c.id}"][role=dialog]`)
    : null
}

export function Camadas() {
  const lista = useCamadas()
  const janelas = lista.filter((c): c is CamadaJanela => c.tipo === 'janela')
  const topo = janelas.at(-1)
  const anterior = useRef<CamadaJanela[]>([])

  useLayoutEffect(() => {
    const fundo = document.getElementById('fundo')
    if (fundo) fundo.inert = janelas.length > 0
    const antes = anterior.current
    anterior.current = janelas
    const ultima = antes.at(-1)
    if (ultima && !janelas.some((j) => j.id === ultima.id)) devolveFoco(ultima.volta)
  }, [janelas])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (!topo || e.defaultPrevented) return
      const raiz = sheetDe(topo)
      if (!raiz) return
      if (e.key === 'Escape') {
        e.preventDefault()
        fecharCamada(topo.id)
      } else if (e.key === 'Tab') {
        prendeTab(e, raiz)
      }
    }
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('keydown', tecla)
    }
  }, [topo])

  return (
    <>
      <div id="layer">
        <AnimatePresence>
          {lista.map((c) => {
            if (c.tipo === 'menu') return <Menu key={c.id} c={c} />
            if (c.o.projecao) return <Projecao key={c.id} c={c} topo={c === topo} />
            return <Janela key={c.id} c={c} topo={c === topo} atras={!!topo && c !== topo} />
          })}
        </AnimatePresence>
      </div>
      <Avisos />
    </>
  )
}
