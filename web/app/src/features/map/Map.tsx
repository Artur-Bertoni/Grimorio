import { marcaQuadro } from '@/shared/ui/board'
import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { BotaoGuia } from '@/shared/ui/guide-button'
import { ComGuia, EsqueletoLista } from '@/shared/ui/guide-gate'
import { IniciativaMestre, IniciativaPublica } from '@/features/sessions/initiative'
import { abreAjustesDoMapa, PainelDoMapa } from './map-panel'
import { IconeEngrenagem } from '@/shared/ui/icons'
import { lojaGuia, useGuia, type Guia, type SessaoGuia } from '@/shared/state/guide'
import type { Elemento } from './map-geometry'
import { FORMAS_DESENHO, type Ferramenta } from './map-options'
import {
  abrir,
  alternaSegueVez,
  alvoDasVariantes,
  camera,
  desenha,
  encaixando,
  gm,
  lojaMapa,
  movivel,
  MP,
  mudou,
  ordenados,
  pincelada,
  segueVez,
  selecao,
  selecionados,
  selecionaIds,
  sincroniza,
  useMapa,
  variantesDe,
} from './map-state'
import { usaConexao } from './map-live'
import { acaoSelecao, ativa, desfaz, leva, novoTurno, salvaRegras, trocaVariante } from './map-actions'
import { iniDe, iniOrdem, lojaSessao, mudaIni, txt, useSessaoUi } from '@/features/sessions/session-state'
import { atalho } from '@/shared/lib/shortcuts'
import { CELULAR, useMedia } from '@/shared/lib/viewport'
import { useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { criaLoja, useLoja } from '@/shared/state/store'
import { IMG } from '@/shared/lib/media'
import { abreHistorico, editaElemento, editaMeuToken, mostraAtalhos, novaMarca, novoToken } from './map-forms'
import { emCampoDeTexto } from '@/shared/layers/focus'
import { aviso, menu } from '@/shared/layers/layers'
import { abrirMoldes } from './map-templates-gallery'
import { abrirCena } from '@/features/sessions/scene-window'
import {
  alternaFerramenta,
  anda,
  ehPoli,
  fechaPoligono,
  ferramenta,
  fixaArea,
  ligaEntrada,
  limpaRascunhos,
  mira,
  reguaModo,
  terminaTrajeto,
  tiraUltimoPonto,
  trajetoAberto,
} from './engine/input'
import type { MotorMapa } from './engine/renderer'
import { som } from '@/motion/sounds'

/* ---------- ESTADO DA TELA ---------- */

const lojaTela = criaLoja({ painel: globalThis.innerWidth > 900, fly: false })

let motor: MotorMapa | null = null

function abreFly(fly: boolean): void {
  lojaTela.set((e) => ({ ...e, fly }))
}

function zoom(fator: number): void {
  if (motor) motor.zoomEm(motor.largura / 2, motor.altura / 2, fator)
}

function centroDaTela(): { x: number; y: number } | null {
  return motor ? motor.centroDoMundo() : null
}

function centraliza(e: Elemento): void {
  motor?.centraliza(e)
}

function noMapa(): boolean {
  return !!MP.mapa && !!motor
}

function focoLivre(e: KeyboardEvent): boolean {
  const t = e.target as Element | null
  return !t?.closest?.('button,a,select,input,textarea,[role=button]')
}

function escolhe(f: Ferramenta): void {
  abreFly(false)
  alternaFerramenta(f)
}

/* ---------- SESSAO E CENA ---------- */

function sessaoDoMapa(g: Guia | null): SessaoGuia | null {
  if (!g) return null
  return (
    g.sessoes.find((s) => iniDe(s).lista.length > 0) ??
    g.sessoes.find((s) => s.status !== 'encerrada') ??
    g.sessoes.at(-1) ??
    null
  )
}

function cenaLigada(g: Guia | null, cenaId: string | undefined): { sid: string; id: string; rotulo: string } | null {
  if (!g || !cenaId) return null
  const { Vm } = vocabAgora()
  for (const s of g.sessoes) {
    const c = s.cenas.find((x) => x.id === cenaId)
    if (c) return { sid: s.id, id: c.id, rotulo: Vm('cena') + ' ' + txt(c.n) + (c.titulo ? ' · ' + txt(c.titulo) : '') }
  }
  return null
}

function novoTurnoDaTela(): void {
  const s = sessaoDoMapa(lojaGuia.get().guia)
  const ini = s ? iniDe(s) : null
  if (s && ini?.lista.length) {
    mudaIni(s.id, (x) => ({ ...x, rodada: (x.rodada || 1) + 1, vez: iniOrdem(x)[0]?.id ?? '' }))
    som('vez')
    return
  }
  void novoTurno()
}

function trocaEncaixe(): void {
  const liga = !encaixando()
  salvaRegras({ encaixe: liga })
    .then(() => aviso(liga ? 'Encaixe na grade: ligado para todos' : 'Posição livre: ligada para todos', 'ok'))
    .catch(() => undefined)
}

function levaTodos(): void {
  const c = centroDaTela()
  if (!c) return
  const { vmin } = vocabAgora()
  leva({ x: c.x, y: c.y, z: camera().z })
    .then(() => aviso('Os ' + vmin('jogadores') + ' foram levados até aqui', 'ok'))
    .catch(() => undefined)
}

type DaBarra = { celular: boolean; ini: { aberta: boolean } | null }

function menuMais(ancora: HTMLElement, barra: DaBarra): void {
  const { vmin } = vocabAgora()
  const mestre = gm()
  const itens = [
    {
      valor: 'hist',
      rotulo: 'Histórico',
      dica: mestre ? 'Tudo o que foi feito, e desfazer' : 'O que você fez, e desfazer',
    },
  ]
  if (mestre) {
    itens.unshift(
      { valor: 'token', rotulo: 'Novo ' + vmin('token'), dica: 'Avulso, de uma ' + vmin('ficha') + ' ou do elenco' },
      {
        valor: 'encaixe',
        rotulo: encaixando() ? 'Encaixar na grade: ligado' : 'Encaixar na grade: desligado',
        dica: 'Segure Alt para inverter',
      },
    )
    if (barra.celular)
      itens.unshift({ valor: 'ajustes', rotulo: 'Ajustes do ' + vmin('mapa'), dica: 'Grade, névoa, clima e camadas' })
    itens.push({ valor: 'turno', rotulo: 'Novo ' + vmin('turno'), dica: 'Zera o deslocamento gasto de todos' })
    if (MP.mapa?.ativo)
      itens.push({
        valor: 'leva',
        rotulo: 'Levar todos até aqui',
        dica: 'A tela dos ' + vmin('jogadores') + ' vai para onde você está olhando',
      })
  }
  if (barra.celular && barra.ini)
    itens.unshift({
      valor: 'ini',
      rotulo: barra.ini.aberta ? 'Esconder a iniciativa' : 'Mostrar a iniciativa',
      dica: 'A ordem da vez',
    })
  itens.push(
    {
      valor: 'segue',
      rotulo: segueVez() ? 'Parar de seguir a vez' : 'Seguir a vez',
      dica: 'A tela vai até o ' + vmin('token') + ' de quem tem a vez',
    },
    { valor: 'atalhos', rotulo: 'Atalhos e gestos', dica: 'Tecla ?' },
  )
  menu(ancora, 'Mais ações do ' + vmin('mapa'), itens, (v) => {
    if (v === 'ini') lojaSessao.set((e) => ({ ...e, ini: !e.ini }))
    else if (v === 'ajustes') abreAjustesDoMapa(ancora)
    else if (v === 'token') novoToken(ancora, centroDaTela())
    else if (v === 'encaixe') trocaEncaixe()
    else if (v === 'hist') abreHistorico(ancora)
    else if (v === 'turno') novoTurnoDaTela()
    else if (v === 'leva') levaTodos()
    else if (v === 'segue') alternaSegueVez()
    else if (v === 'atalhos') mostraAtalhos(ancora)
  })
}

const NOME_EFEITO: Record<string, string> = {
  '': 'Nenhum',
  fogo: 'Fogo',
  gelo: 'Gelo',
  raio: 'Raio',
  acido: 'Ácido',
  trevas: 'Trevas',
  luz: 'Luz',
  veneno: 'Veneno',
}

function menuArea(ancora: HTMLElement): void {
  menu(
    ancora,
    'Medir uma área',
    [
      { valor: 'a-cone', rotulo: 'Cone', dica: 'A largura no fim é igual ao comprimento' },
      { valor: 'a-circulo', rotulo: 'Círculo', dica: 'Do centro até onde você arrastar' },
      { valor: 'a-linha', rotulo: 'Linha', dica: 'Uma casa de largura' },
      { valor: 'efeito', rotulo: 'Efeito da área', dica: NOME_EFEITO[MP.areaEfeito] ?? 'Nenhum' },
    ],
    (v) => {
      if (v === 'efeito') {
        menu(
          ancora,
          'Efeito da área',
          Object.entries(NOME_EFEITO).map(([valor, rotulo]) => ({
            valor,
            rotulo,
            dica: valor === MP.areaEfeito ? 'agora' : undefined,
          })),
          (ef) => {
            MP.areaEfeito = ef
          },
          { alinha: 'esquerda' },
        )
        return
      }
      abreFly(false)
      ferramenta(v as Ferramenta)
    },
    { alinha: 'esquerda' },
  )
}

/* ---------- ATALHOS ---------- */

function escape(): boolean {
  if (lojaTela.get().fly) {
    abreFly(false)
    return true
  }
  if (limpaRascunhos()) return true
  if (MP.ferramenta === 'parede' || MP.ferramenta === 'fog' || MP.ferramenta === 'pincel') {
    ferramenta('mover')
    return true
  }
  if (selecao().length) {
    selecionaIds([])
    desenha()
    mudou()
    return true
  }
  return false
}

function precisaEscape(): boolean {
  return (
    lojaTela.get().fly ||
    !!MP.regua ||
    !!MP.area ||
    !!MP.rascunho ||
    selecao().length > 0 ||
    MP.ferramenta === 'parede' ||
    MP.ferramenta === 'fog' ||
    MP.ferramenta === 'pincel'
  )
}

function ligaAtalhos(): () => void {
  const mestre = () => noMapa() && gm()
  const l: (() => void)[] = []
  const tecla = (t: string, quando: (e: KeyboardEvent) => boolean, faz: (e: KeyboardEvent) => void, ctrl = false) => {
    l.push(atalho({ tecla: t, ctrl, quando, faz }))
  }
  tecla('r', noMapa, () => escolhe('regua'))
  tecla('v', noMapa, () => escolhe('mover'))
  tecla('i', noMapa, () => escolhe('ping'))
  tecla('a', noMapa, () => escolhe(MP.ferramenta.startsWith('a-') ? MP.ferramenta : MP.areaTipo))
  tecla('s', mestre, () => escolhe('selecionar'))
  const formas: [string, Ferramenta][] = [
    ['l', 'linha'],
    ['o', 'circulo'],
    ['b', 'retangulo'],
    ['p', 'poligono'],
    ['m', 'marca'],
    ['d', 'livre'],
    ['w', 'parede'],
    ['n', 'fog'],
    ['f', 'pincel'],
  ]
  for (const [k, f] of formas) tecla(k, mestre, () => escolhe(f))
  tecla(
    ']',
    (e) => mestre() && focoLivre(e) && selecao().length > 0,
    () => acaoSelecao('frente'),
  )
  tecla(
    '[',
    (e) => mestre() && focoLivre(e) && selecao().length > 0,
    () => acaoSelecao('tras'),
  )
  tecla(
    'Escape',
    () => noMapa() && precisaEscape(),
    () => {
      escape()
    },
  )
  tecla(
    'Enter',
    (e) => noMapa() && focoLivre(e) && trajetoAberto(),
    () => terminaTrajeto(false),
  )
  tecla(
    'Enter',
    (e) => mestre() && focoLivre(e) && (!!MP.area || ehPoli(MP.rascunho)),
    () => {
      if (MP.rascunho) fechaPoligono(false)
      else fixaArea()
    },
  )
  tecla('Backspace', (e) => mestre() && focoLivre(e) && ehPoli(MP.rascunho), tiraUltimoPonto)
  for (const t of ['Delete', 'Backspace'])
    tecla(
      t,
      (e) => mestre() && focoLivre(e) && !MP.rascunho && selecao().length > 0,
      () => acaoSelecao('remover'),
    )
  tecla(
    'a',
    (e) => mestre() && !emCampoDeTexto(e.target),
    () => {
      selecionaIds(
        ordenados()
          .filter((e) => !pincelada(e))
          .map((e) => e.id),
      )
      desenha()
      mudou()
    },
    true,
  )
  tecla('0', noMapa, () => motor?.alternaEnquadre())
  tecla('?', noMapa, () => mostraAtalhos())
  tecla('+', noMapa, () => zoom(1.25))
  tecla('=', noMapa, () => zoom(1.25))
  tecla('-', noMapa, () => zoom(0.8))
  tecla(
    'z',
    (e) => noMapa() && !emCampoDeTexto(e.target),
    () => {
      void desfaz()
    },
    true,
  )
  const setas: [string, number, number][] = [
    ['ArrowLeft', -1, 0],
    ['ArrowRight', 1, 0],
    ['ArrowUp', 0, -1],
    ['ArrowDown', 0, 1],
  ]
  const naLista = (e: KeyboardEvent) => !!(e.target as Element | null)?.closest?.('[data-mp-sel]')
  for (const [k, dx, dy] of setas)
    tecla(
      k,
      (e) => noMapa() && (focoLivre(e) || naLista(e)) && selecionados().some(movivel),
      (e) => anda(dx, dy, e.shiftKey),
    )
  return () => {
    for (const f of l) f()
  }
}

/* ---------- ICONES ---------- */

function Svg({ children, cheio }: Readonly<{ children: ReactNode; cheio?: boolean }>) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill={cheio ? 'currentColor' : 'none'}
      stroke={cheio ? undefined : 'currentColor'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const ICONES: Record<string, ReactNode> = {
  selecionar: (
    <Svg>
      <path d="M3.5 2.2 12.5 8 8.6 8.9l2 3.9-1.6.8-2-3.9-2.9 2.2z" fill="currentColor" />
    </Svg>
  ),
  ping: (
    <Svg>
      <circle cx="8" cy="8" r="2" />
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2" />
    </Svg>
  ),
  regua: (
    <Svg>
      <rect x="1.5" y="5" width="13" height="6" rx="1" />
      <path d="M4.5 5v2.5M7 5v3.5M9.5 5v2.5M12 5v3.5" />
    </Svg>
  ),
  desfaz: (
    <Svg>
      <path d="M5.5 3 2.5 6l3 3" />
      <path d="M2.5 6H9a4 4 0 0 1 0 8H6" />
    </Svg>
  ),
  atalhos: (
    <Svg>
      <rect x="1.5" y="4" width="13" height="8.5" rx="1.2" />
      <path d="M4 6.5h.01M6.5 6.5h.01M9 6.5h.01M11.5 6.5h.01M4.5 9.5h7" />
    </Svg>
  ),
  desenho: (
    <Svg>
      <path d="M2.5 13.5l.9-3.4 7.4-7.4a1.6 1.6 0 0 1 2.3 2.3L5.8 12.6z" />
      <path d="M9.6 3.9l2.4 2.4M2 14.5h12" />
    </Svg>
  ),
  linha: (
    <Svg>
      <path d="M3.5 12.5 12.5 3.5" />
      <circle cx="3.5" cy="12.5" r="1.4" fill="currentColor" />
      <circle cx="12.5" cy="3.5" r="1.4" fill="currentColor" />
    </Svg>
  ),
  circulo: (
    <Svg>
      <circle cx="8" cy="8" r="5.5" />
    </Svg>
  ),
  retangulo: (
    <Svg>
      <rect x="2.5" y="4" width="11" height="8" rx=".5" />
    </Svg>
  ),
  poligono: (
    <Svg>
      <path d="M8 2l5.5 4-2 6.5h-7L2.5 6z" />
    </Svg>
  ),
  marca: (
    <Svg>
      <path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14z" />
      <circle cx="8" cy="6.5" r="1.6" />
    </Svg>
  ),
  livre: (
    <Svg>
      <path d="M2 11.5c1.5-3 3-4.5 4.2-3.6 1.3 1-.4 3.6 1 4.2 1.6.7 3-4.6 4.6-5.4 1-.5 1.8.3 2.2 1.3" />
    </Svg>
  ),
  parede: (
    <Svg>
      <path d="M2 3.5h12v9H2zM2 8h12M6 3.5V8M10 8v4.5" />
    </Svg>
  ),
  pincel: (
    <Svg>
      <path d="M12.5 3.5 7 9" />
      <path d="M6.5 8.5c-1.8 0-2.8 1.3-2.8 2.8 0 .9-.5 1.5-1.2 1.9 3 .6 6-.6 5.6-3.2" />
    </Svg>
  ),
  fog: (
    <Svg>
      <path d="M4.5 12.5a3 3 0 0 1-.3-6 4 4 0 0 1 7.6 1 2.6 2.6 0 0 1-.3 5z" />
    </Svg>
  ),
  area: (
    <Svg>
      <path d="M8 13.5 2.8 5.2a6 6 0 0 1 10.4 0z" />
    </Svg>
  ),
  painel: (
    <Svg>
      <rect x="2" y="2.5" width="12" height="11" rx="1" />
      <path d="M10 2.5v11" />
    </Svg>
  ),
  cena: (
    <Svg>
      <path d="M3 2.5h7l3 3v8H3z" />
      <path d="M10 2.5v3h3M5.5 8.5h5M5.5 11h3.5" />
    </Svg>
  ),
  mais: (
    <Svg cheio>
      <circle cx="3.5" cy="8" r="1.4" />
      <circle cx="8" cy="8" r="1.4" />
      <circle cx="12.5" cy="8" r="1.4" />
    </Svg>
  ),
}

const NOMES_FORMA: Record<string, [string, string]> = {
  linha: ['Linha', 'L'],
  circulo: ['Círculo', 'O'],
  retangulo: ['Retângulo', 'B'],
  poligono: ['Polígono: um clique por vértice, Enter ou duplo clique fecha', 'P'],
  marca: ['Marcação', 'M'],
  livre: ['Desenho livre: arraste para traçar à mão', 'D'],
}

function BotaoFerr({
  f,
  titulo,
  rotulo,
  id,
}: Readonly<{ f: Ferramenta; titulo: string; rotulo: string; id?: string }>) {
  const on = MP.ferramenta === f
  return (
    <button
      type="button"
      id={id}
      className={on ? 'on' : ''}
      data-mpf={f}
      aria-pressed={on}
      title={titulo}
      aria-label={rotulo}
      onClick={() => escolhe(f)}
    >
      {ICONES[f]}
    </button>
  )
}

/* ---------- FERRAMENTAS ---------- */

function Ferramentas() {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  const mestre = gm()
  const inteiro = camera().modo === 'inteiro'
  const enquadre = inteiro ? 'Preencher a tela com o ' + vmin('mapa') : 'Ver o ' + vmin('mapa') + ' inteiro'
  return (
    <fieldset className="cvtools">
      <legend className="sr-only">Ferramentas do {vmin('mapa')}</legend>
      {mestre && (
        <BotaoFerr f="selecionar" titulo="Selecionar (S). Arraste para pegar vários; Shift soma." rotulo="Selecionar" />
      )}
      <BotaoFerr f="ping" titulo="Apontar um ponto do mapa para todos verem (I)" rotulo="Apontar" />
      <BotaoFerr f="regua" id="mpRegua" titulo="Régua: arraste para medir (R)" rotulo="Régua" />
      <button
        type="button"
        id="mpDesfaz"
        title="Desfazer a sua última ação (Ctrl+Z)"
        aria-label="Desfazer"
        onClick={() => {
          void desfaz()
        }}
      >
        {ICONES.desfaz}
      </button>
      <span className="cvsep" aria-hidden="true" />
      <button type="button" data-mpz="+" title="Aproximar (+)" aria-label="Aproximar" onClick={() => zoom(1.25)}>
        +
      </button>
      <button type="button" data-mpz="-" title="Afastar (−)" aria-label="Afastar" onClick={() => zoom(0.8)}>
        −
      </button>
      <button
        type="button"
        data-mpz="0"
        title={enquadre + ' (0)'}
        aria-label={enquadre}
        onClick={() => {
          motor?.alternaEnquadre()
          mudou()
        }}
      >
        ⤢
      </button>
      <span className="cvsep" aria-hidden="true" />
      <button
        type="button"
        id="mpAtalhos"
        title="Atalhos e gestos (?)"
        aria-label="Atalhos e gestos"
        onClick={(e) => mostraAtalhos(e.currentTarget)}
      >
        {ICONES.atalhos}
      </button>
    </fieldset>
  )
}

function Desenho() {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  const fly = useLoja(lojaTela, (e) => e.fly)
  const mestre = gm()
  const f = MP.ferramenta
  const desAtiva = FORMAS_DESENHO.includes(f)
  const areaAtiva = f.startsWith('a-')
  return (
    <fieldset className="cvtools mpdesenho">
      <legend className="sr-only">Desenhar e medir áreas</legend>
      {mestre && (
        <>
          <button
            type="button"
            className={desAtiva ? 'on' : ''}
            id="mpDesBtn"
            data-mpf="desenho"
            aria-haspopup="true"
            aria-expanded={fly}
            aria-pressed={desAtiva}
            title="Desenhar: linha (L), círculo (O), retângulo (B), polígono (P), marcação (M) e desenho livre (D)"
            aria-label="Desenhar"
            onClick={() => abreFly(!fly)}
          >
            {ICONES.desenho}
          </button>
          <fieldset className="mpflyout" id="mpFlyout" hidden={!fly} aria-label="Formas de desenho">
            {FORMAS_DESENHO.map((k) => {
              const [nome, t] = NOMES_FORMA[k] ?? [k, '']
              return <BotaoFerr key={k} f={k as Ferramenta} titulo={nome + ' (' + t + ')'} rotulo={nome} />
            })}
          </fieldset>
          <BotaoFerr
            f="parede"
            titulo="Parede: um clique por ponto, Enter ou duplo clique termina (W). Barra o movimento e a visão."
            rotulo="Parede"
          />
          <BotaoFerr
            f="pincel"
            titulo="Pincel de névoa: pinte por cima do mapa onde revelar ou esconder (F). Diâmetro e formato estão no painel."
            rotulo="Pincel de névoa"
          />
          <BotaoFerr
            f="fog"
            titulo="Névoa: desenhe uma área para revelar ou cobrir (N). A forma fica no painel; o tipo de névoa, nos ajustes."
            rotulo="Névoa"
          />
          <span className="cvsep" aria-hidden="true" />
        </>
      )}
      <fieldset className="mpregmodo" id="mpRegModo" aria-label="Como medir com a régua" hidden={f !== 'regua'}>
        <button
          type="button"
          className={MP.reguaModo === 'reta' ? 'on' : ''}
          data-mp-rmodo="reta"
          aria-pressed={MP.reguaModo === 'reta'}
          title="Em linha reta: arraste de um ponto a outro"
          onClick={() => reguaModo('reta')}
        >
          Reta
        </button>
        <button
          type="button"
          className={MP.reguaModo === 'trajeto' ? 'on' : ''}
          data-mp-rmodo="trajeto"
          aria-pressed={MP.reguaModo === 'trajeto'}
          title="Pelo caminho: um clique por ponto, Enter ou duplo clique termina"
          onClick={() => reguaModo('trajeto')}
        >
          Trajeto
        </button>
      </fieldset>
      <button
        type="button"
        className={areaAtiva ? 'on' : ''}
        id="mpArea"
        data-mpf="area"
        aria-haspopup="menu"
        aria-pressed={areaAtiva}
        title="Medir uma área: cone, círculo, linha ou explosão (A)"
        aria-label={'Medir área no ' + vmin('mapa')}
        onClick={(e) => menuArea(e.currentTarget)}
      >
        {ICONES.area}
      </button>
    </fieldset>
  )
}

function Variantes() {
  useMapa((e) => e.v)
  const t = alvoDasVariantes()
  if (!t) return null
  const vars = variantesDe(t)
  const atual = t.dados.variante || vars[0]?.id
  return (
    <fieldset className="mpvars" aria-label={'Variações de ' + (t.dados.nome ?? '')}>
      {vars.map((v) => (
        <button
          key={v.id}
          type="button"
          className={v.id === atual ? 'mpvar on' : 'mpvar'}
          data-mpvar={v.id}
          aria-pressed={v.id === atual}
          title={v.nome || ''}
          aria-label={v.nome || 'Variação'}
          onClick={() => trocaVariante(t, v.id)}
        >
          <img src={IMG(v.img, 'mini')} alt="" draggable={false} />
        </button>
      ))}
    </fieldset>
  )
}

/* ---------- QUADRO ---------- */

function textoDoCanvas(): string {
  const { Vm, vmin } = vocabAgora()
  const n = MP.els.filter((e) => e.tipo === 'TOKEN').length
  return (
    Vm('mapa') +
    ' ' +
    (MP.mapa?.nome ?? '') +
    ', ' +
    n +
    ' ' +
    (n === 1 ? vmin('token') : vmin('tokens')) +
    '. A lista está no painel.'
  )
}

function Quadro({ novoMapa }: Readonly<{ novoMapa: (origem: Element) => void }>) {
  const { vmin } = useVocab()
  const wrap = useRef<HTMLDivElement>(null)
  const painel = useLoja(lojaTela, (e) => e.painel)
  const v = useMapa((e) => e.v)

  useEffect(() => {
    const w = wrap.current
    if (!w) return
    const cv = document.createElement('canvas')
    cv.className = 'mpcv'
    cv.id = 'mpCanvas'
    cv.setAttribute('role', 'img')
    w.prepend(cv)
    let solta = () => undefined as void
    let m: MotorMapa | null = null
    let vivo = true
    void import('./engine/renderer').then(({ MotorMapa: Motor }) => {
      if (!vivo) return
      m = new Motor(w, cv)
      void m.inicia()
      motor = m
      solta = ligaEntrada(m, cv, {
        edita: (e) => editaElemento(e),
        editaMeu: (e) => editaMeuToken(e),
        novaMarca,
      })
      mudou()
    })
    return () => {
      vivo = false
      solta()
      m?.destroi()
      if (motor === m) motor = null
      cv.remove()
    }
  }, [])

  useEffect(() => {
    const cv = wrap.current?.querySelector('#mpCanvas')
    if (!cv) return
    cv.setAttribute('aria-label', textoDoCanvas())
    cv.classList.toggle('regua', mira())
  }, [v])

  useEffect(() => {
    desenha()
  }, [painel])

  return (
    <div className="cvwrap mpwrap" id="mpWrap" ref={wrap}>
      <aside className="mppainel" id="mpPainel" aria-label={'Painel do ' + vmin('mapa')} hidden={!painel}>
        <PainelDoMapa
          novoMapa={novoMapa}
          novoToken={(origem) => novoToken(origem, centroDaTela())}
          centraliza={centraliza}
        />
      </aside>
      <Ferramentas />
      <Desenho />
      <div className="mpvarsbox" id="mpVarsBox" hidden>
        <Variantes />
      </div>
    </div>
  )
}

/* ---------- BARRA ---------- */

function fundoDaBarra(el: HTMLElement): number {
  let y = el.offsetHeight
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop
  return y
}

function useFundoDaBarra(ref: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const mede = (): void => document.documentElement.style.setProperty('--barra-mapa', fundoDaBarra(el) + 'px')
    mede()
    const ro = new ResizeObserver(mede)
    ro.observe(el)
    globalThis.addEventListener('resize', mede)
    return () => {
      ro.disconnect()
      globalThis.removeEventListener('resize', mede)
    }
  }, [ref])
}

function Barra({ s, guia }: Readonly<{ s: SessaoGuia | null; guia: Guia | null }>) {
  const barra = useRef<HTMLDivElement>(null)
  useFundoDaBarra(barra)
  const { Vm, vmin } = useVocab()
  useMapa((e) => e.v)
  const painel = useLoja(lojaTela, (e) => e.painel)
  const iniUi = useSessaoUi((e) => e.ini)
  const m = MP.mapa
  const mestre = gm()
  const cena = mestre ? cenaLigada(guia, m?.cenaId) : null
  const iniAberta = !!s && (iniUi || iniDe(s).lista.length > 0)
  const celular = useMedia(CELULAR)
  return (
    <div className="boardbar mpbar" data-monta ref={barra}>
      <h1 tabIndex={-1}>{m ? m.nome : Vm('mapa')}</h1>
      <BotaoGuia />
      {m?.ativo && mestre && <span className="chip ok">{'Os ' + vmin('jogadores') + ' veem'}</span>}
      {m && cena && (
        <button
          type="button"
          className="btn fant m mpcena"
          id="mpCena"
          title={'Abrir a ' + vmin('cena') + ' ligada a este ' + vmin('mapa') + ': ' + cena.rotulo}
          onClick={(e) => abrirCena(cena.sid, cena.id, { origem: e.currentTarget })}
        >
          {ICONES.cena} <span>{cena.rotulo}</span>
        </button>
      )}
      <span className="esp" />
      {m && (
        <div className="bbacoes">
          {s && !celular && (
            <button
              type="button"
              className={'ibtn' + (iniAberta ? ' on' : '')}
              id="iniBtn"
              aria-pressed={iniAberta}
              onClick={() => lojaSessao.set((e) => ({ ...e, ini: !e.ini }))}
            >
              Iniciativa
            </button>
          )}
          <button
            type="button"
            className={'ibtn ico' + (painel ? ' on' : '')}
            id="mpPainelBtn"
            aria-pressed={painel}
            aria-controls="mpPainel"
            title="Painel"
            aria-label="Painel"
            onClick={() => lojaTela.set((e) => ({ ...e, painel: !e.painel }))}
          >
            {ICONES.painel}
          </button>
          {mestre && (
            <button
              type="button"
              className={m.ativo ? 'btn sec m' : 'btn m'}
              id="mpAtiva"
              onClick={() => {
                ativa(m.id, !m.ativo).catch(() => undefined)
              }}
            >
              {m.ativo ? (
                'Parar de mostrar'
              ) : (
                <span>
                  Mostrar<span className="mpaos"> aos {vmin('jogadores')}</span>
                </span>
              )}
            </button>
          )}
          {mestre && !celular && (
            <button
              type="button"
              className="ibtn ico"
              id="mpAjustes"
              title={'Ajustes do ' + vmin('mapa') + ': grade, névoa, clima e camadas'}
              aria-label={'Ajustes do ' + vmin('mapa')}
              onClick={(e) => abreAjustesDoMapa(e.currentTarget)}
            >
              <IconeEngrenagem />
            </button>
          )}
          <button
            type="button"
            className="ibtn ico"
            id="mpMais"
            aria-haspopup="menu"
            aria-expanded="false"
            title={
              mestre
                ? 'Mais: novo ' +
                  vmin('token') +
                  ', encaixar na grade, histórico, novo ' +
                  vmin('turno') +
                  ', seguir a vez e atalhos'
                : 'Mais: histórico, seguir a vez e atalhos'
            }
            aria-label={'Mais ações do ' + vmin('mapa')}
            onClick={(e) => menuMais(e.currentTarget, { celular, ini: s ? { aberta: iniAberta } : null })}
          >
            {ICONES.mais}
          </button>
        </div>
      )}
    </div>
  )
}

/* ---------- TELA ---------- */

function Corpo({ novoMapa }: Readonly<{ novoMapa: (origem: Element) => void }>) {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  if (!MP.carregado)
    return (
      <div className="mpvazio">
        <CarregandoLista linhas={1} />
      </div>
    )
  if (!MP.mapa && gm()) {
    return (
      <div className="mpvazio" data-monta>
        <Vazio chave="mapas">
          Nenhum {vmin('mapa')} ainda. Comece por um molde pronto, uma grade em branco ou uma imagem.
        </Vazio>
        <button type="button" className="btn" id="mpNovo" onClick={(e) => novoMapa(e.currentTarget)}>
          Criar o primeiro {vmin('mapa')}
        </button>
      </div>
    )
  }
  if (!MP.mapa)
    return (
      <div className="mpvazio" data-monta>
        <Vazio chave="mapa-jogador">
          O {vmin('mestre')} ainda não mostrou nenhum {vmin('mapa')}.
        </Vazio>
      </div>
    )
  return <Quadro novoMapa={novoMapa} />
}

function useRotaDoMapa(cid: number, sub: string): void {
  const v = useMapa((e) => e.v)
  useEffect(() => {
    const quer = Number(sub)
    if (!gm() || !sub || !Number.isFinite(quer) || quer === MP.id) return
    if (MP.carregado && MP.lista.some((m) => m.id === quer)) void abrir(quer)
    else MP.querAbrir = quer
  }, [sub])
  useEffect(() => {
    if (!gm() || !MP.carregado) return
    const id = MP.id ? String(MP.id) : ''
    if (id !== sub) navega({ tela: 'campanha', cid, view: 'mapa', sub: id, extra: '' }, { substitui: true })
  }, [v, cid, sub])
}

function Mapa({ cid, sub, guia }: Readonly<{ cid: number; sub: string; guia: Guia | null }>) {
  const [s] = useState(() => sessaoDoMapa(guia))
  const sessao = useGuia((e) => (s ? (e.guia?.sessoes.find((x) => x.id === s.id) ?? null) : null))
  const mestre = gm()
  useRotaDoMapa(cid, sub)

  useEffect(() => {
    const solta = usaConexao(cid)
    if (!MP.carregado && !MP.carregando) void sincroniza()
    return solta
  }, [cid])

  useEffect(() => ligaAtalhos(), [])

  useEffect(() => {
    if (localStorage.getItem('grim_teste') !== '1') return
    const g = globalThis as { __mapa?: unknown }
    const meu = {
      MP,
      camera,
      tela: (x: number, y: number) => motor?.telaDe(x, y) ?? null,
      modo: () => lojaMapa.get().modo,
    }
    g.__mapa = meu
    return () => {
      if (g.__mapa === meu) delete g.__mapa
    }
  }, [])

  useEffect(() => marcaQuadro(), [])

  useEffect(
    () => () => {
      if (MP.ferramenta !== 'mover') ferramenta('mover')
      abreFly(false)
    },
    [],
  )

  const novoMapa = (origem: Element) => abrirMoldes(origem)

  return (
    <>
      <Barra s={sessao} guia={guia} />
      {mestre && sessao ? <IniciativaMestre s={sessao} /> : null}
      {!mestre && <IniciativaPublica />}
      <Corpo novoMapa={novoMapa} />
    </>
  )
}

function MapaDoMestre({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const guia = useGuia((e) => e.guia)
  return <Mapa cid={cid} sub={sub} guia={guia} />
}

export function TelaMapa({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const { Vm } = useVocab()
  const papel = useApp((e) => e.papel)
  if (papel === 'MESTRE') {
    return (
      <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={Vm('mapa')} />}>
        <MapaDoMestre cid={cid} sub={sub} />
      </ComGuia>
    )
  }
  return <Mapa cid={cid} sub="" guia={null} />
}
