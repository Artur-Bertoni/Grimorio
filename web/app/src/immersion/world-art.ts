import { corDaPaleta } from './colors'
import { carregaAmbiente, carregaTema, ehTema } from './registry'
import type { TokenCor } from './types'
import { ceuMontando } from './sky'
import { TEMAS } from '@/theme/themes'

/* ---------- DESENHOS DO TEMA ---------- */

export type DesenhosDoMundo = { moldura: string; cena: string }

function regras(l: CSSRuleList): CSSStyleRule[] {
  return [...l].flatMap((r) => {
    if (r instanceof CSSStyleRule) return [r]
    return r instanceof CSSGroupingRule ? regras(r.cssRules) : []
  })
}

function daFolha(f: CSSStyleSheet): CSSStyleRule[] {
  try {
    return regras(f.cssRules)
  } catch {
    return []
  }
}

function endereco(v: string): string {
  const m = /^\s*url\((["']?)([\s\S]*)\1\)\s*$/.exec(v)
  return m?.[2] ?? ''
}

export async function desenhosDoMundo(tema: string): Promise<DesenhosDoMundo> {
  const vazio = { moldura: '', cena: '' }
  if (!ehTema(tema)) return vazio
  await carregaTema(tema)
  const alvo = new RegExp(String.raw`^html\[data-tema=["']?${tema}["']?\]$`)
  for (const f of document.styleSheets)
    for (const r of daFolha(f)) {
      if (!alvo.test(r.selectorText)) continue
      const moldura = endereco(r.style.getPropertyValue('--mundo-moldura'))
      if (moldura) return { moldura, cena: endereco(r.style.getPropertyValue('--mundo-cena')) }
    }
  return vazio
}

/* ---------- FOTO DO AMBIENTE ---------- */

const QUADROS = 90
const POR_VEZ = 15

const respira = (ms = 0): Promise<void> => new Promise((ok) => setTimeout(ok, ms))

export async function fotoDoMundo(tema: string, w: number, h: number, dpr: number): Promise<HTMLCanvasElement | null> {
  const def = TEMAS[tema]
  if (!def || !ehTema(tema)) return null
  const tela = document.createElement('canvas')
  tela.width = Math.round(w * dpr)
  tela.height = Math.round(h * dpr)
  const ctx = tela.getContext('2d')
  if (!ctx) return null
  const amb = await carregaAmbiente(tema)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const pintor = amb.fundo({
    ctx,
    w,
    h,
    dpr,
    intensidade: 'epico',
    densidade: 1,
    claro: def.esquema === 'light',
    cor: (k: TokenCor, a = 1) => corDaPaleta(def.v, k, a),
    mouse: { x: -1, y: -1, ativo: false },
    clima: () => 'normal',
  })
  pintor.redimensiona?.(w, h)
  for (let i = 0; i < 100 && ceuMontando(); i++) await respira(60)
  for (let i = 1; i <= QUADROS; i++) {
    pintor.quadro(0.05, i * 0.05)
    if (i % POR_VEZ === 0) await respira()
  }
  pintor.fim?.()
  return tela
}
