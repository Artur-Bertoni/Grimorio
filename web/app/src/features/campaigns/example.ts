import { api } from '@/shared/lib/api'
import { upload } from '@/shared/lib/transfer'
import { elementos, type ElementoMolde, type Planta } from '@/features/map/templates/plan'
import { CASA_MOLDE, gera, MOLDES } from '@/features/map/map-templates'
import { imagemDaPlanta } from '@/features/map/map-image'
import type { tarefaLonga } from '@/shared/layers/task'
import { t } from '@/shared/i18n/i18n'
import { bilheteDoExemplo, fichasDoExemplo, guiaDoExemplo, tituloDoExemplo, type IdsDoExemplo } from './example-story'

const SEMENTE = 1998

/* ---------- PISTAS DESENHADAS ---------- */

const PAPEL = ['#e9dcbd', '#c8b48a', '#4a3a24', '#7a2f22'] as const

function papel(w: number, h: number): { cv: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d')
  if (!c) throw new Error(t('Não consegui desenhar as evidências'))
  const luz = c.createRadialGradient(w * 0.45, h * 0.4, 40, w / 2, h / 2, w * 0.75)
  luz.addColorStop(0, PAPEL[0])
  luz.addColorStop(1, PAPEL[1])
  c.fillStyle = luz
  c.fillRect(0, 0, w, h)
  let s = SEMENTE
  const acaso = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  for (let i = 0; i < 2600; i++) {
    c.globalAlpha = 0.03 + acaso() * 0.05
    c.fillStyle = acaso() > 0.5 ? PAPEL[2] : PAPEL[0]
    c.fillRect(acaso() * w, acaso() * h, 1 + acaso() * 5, 1)
  }
  for (const [x, y, r] of [
    [0.82, 0.78, 90],
    [0.16, 0.2, 60],
  ] as const) {
    const m = c.createRadialGradient(x * w, y * h, r * 0.7, x * w, y * h, r)
    m.addColorStop(0, 'transparent')
    m.addColorStop(0.85, PAPEL[2])
    m.addColorStop(1, 'transparent')
    c.globalAlpha = 0.16
    c.fillStyle = m
    c.beginPath()
    c.arc(x * w, y * h, r, 0, 7)
    c.fill()
  }
  c.globalAlpha = 1
  return { cv, c }
}

function bilhete(): HTMLCanvasElement {
  const { cv, c } = papel(900, 640)
  c.fillStyle = PAPEL[2]
  c.font = 'italic 500 46px "Cormorant Garamond", Georgia, serif'
  c.translate(110, 180)
  c.rotate(-0.025)
  bilheteDoExemplo()
    .split('\n')
    .forEach((l, i) => c.fillText(l, i === 4 ? 560 : 0, i * 74, 700))
  return cv
}

function carta(): HTMLCanvasElement {
  const { cv, c } = papel(1000, 700)
  c.strokeStyle = PAPEL[2]
  c.lineWidth = 1
  c.globalAlpha = 0.28
  for (let i = 1; i < 10; i++) {
    c.beginPath()
    c.moveTo(i * 100, 0)
    c.lineTo(i * 100, 700)
    c.moveTo(0, i * 78)
    c.lineTo(1000, i * 78)
    c.stroke()
  }
  c.globalAlpha = 0.9
  c.lineWidth = 3
  for (let k = 0; k < 4; k++) {
    c.globalAlpha = 0.9 - k * 0.2
    c.lineWidth = k ? 1 : 3
    c.beginPath()
    c.moveTo(0, 470 + k * 16)
    c.bezierCurveTo(180, 400 + k * 18, 260, 560 + k * 14, 420, 520 + k * 16)
    c.bezierCurveTo(560, 480 + k * 18, 600, 640 + k * 10, 1000, 590 + k * 16)
    c.stroke()
  }
  c.strokeStyle = PAPEL[3]
  c.globalAlpha = 0.34
  c.lineWidth = 2.4
  for (let k = 0; k < 20; k++) {
    const d = Math.sin(k * 2.1) * 9
    c.beginPath()
    c.moveTo(900 + d, 90 - d)
    c.bezierCurveTo(700, 130 + d * 2, 560 + d, 240, 424 + d / 3, 500 + d / 3)
    c.stroke()
  }
  c.globalAlpha = 1
  c.fillStyle = PAPEL[3]
  c.beginPath()
  c.arc(424, 505, 9, 0, 7)
  c.fill()
  c.fillStyle = PAPEL[2]
  c.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif'
  c.fillText(t('Porto Raso'), 170, 610)
  c.fillText(t('ela volta por aqui'), 610, 220)
  return cv
}

function emWebp(cv: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, erro) => {
    cv.toBlob((b) => (b ? ok(b) : erro(new Error(t('Não consegui desenhar as evidências')))), 'image/webp', 0.86)
  })
}

/* ---------- MONTAGEM ---------- */

async function enviaImagem(cid: number, nome: string, arquivo: string, b: Blob): Promise<string> {
  const fd = new FormData()
  fd.append('nome', nome)
  fd.append('arquivo', new File([b], arquivo, { type: b.type }))
  const r = await upload<{ arquivo?: string }>('/api/c/' + cid + '/midia/img', fd)
  return r.arquivo ?? ''
}

async function grava(
  cid: number,
  qual: 'guia' | 'mesa',
  muda: (atual: Record<string, unknown>) => unknown,
): Promise<void> {
  const rota = '/api/c/' + cid + '/' + qual
  const r = await api<{ versao: number; json: string }>(rota)
  const atual = JSON.parse(r.json || '{}') as Record<string, unknown>
  await api(rota, { method: 'PUT', body: { versao: r.versao, json: JSON.stringify(muda(atual)) } })
}

function genteDaHistoria(p: Planta, fichas: IdsDoExemplo['fichas']): ElementoMolde[] {
  const porNome = new Map(fichasDoExemplo().map((f) => [f.chave, f.nome]))
  const npcs = p.tokens.filter((x) => x.npc)
  const mesa = p.tokens.find((x) => !x.npc)
  const poe = (x: Planta['tokens'][number] | undefined, chave: keyof typeof fichas, dx: number) =>
    x ? [{ ...x, x: x.x + dx, nome: porNome.get(chave) ?? x.nome }] : []
  const tokens = [
    ...poe(npcs[0], 'ilda', 0),
    ...npcs.slice(1).map((x, i) => ({ ...x, nome: t('Pescador {{n}}', { n: i + 1 }) })),
    ...poe(mesa, 'nina', -2),
    ...poe(mesa, 'tadeu', 2),
  ]
  const ficha = new Map(fichasDoExemplo().map((f) => [f.nome, Number(fichas[f.chave])]))
  return elementos({ ...p, tokens }).map((e) => {
    const fichaId = e.tipo === 'TOKEN' ? ficha.get(String(e.dados.nome)) : undefined
    return fichaId ? { ...e, dados: { ...e.dados, fichaId } } : e
  })
}

async function criaOMapa(cid: number, fichas: IdsDoExemplo['fichas']): Promise<string> {
  const molde = MOLDES.find((m) => m.id === 'taverna') ?? MOLDES[0]
  if (!molde) return ''
  const p = gera(molde, SEMENTE)
  const imagem = await enviaImagem(cid, t('Taverna Rede Seca'), 'taverna-rede-seca.webp', await imagemDaPlanta(p))
  const m = await api<{ id: number }>('/api/c/' + cid + '/mapas', {
    method: 'POST',
    body: {
      nome: t('Taverna Rede Seca'),
      imagem,
      grid: { tipo: 'quadrado', tam: CASA_MOLDE, ox: 0, oy: 0, opac: 0.25 },
      regras: { fog: 'visao' },
      elementos: genteDaHistoria(p, fichas),
    },
  })
  return String(m.id)
}

async function criaAsFichas(cid: number): Promise<IdsDoExemplo['fichas']> {
  const ids = { nina: '', tadeu: '', ilda: '', anselmo: '' }
  for (const f of fichasDoExemplo()) {
    const criaUma = api<{ id: number }>('/api/c/' + cid + '/fichas', {
      method: 'POST',
      body: { nome: f.nome, json: JSON.stringify({ campos: f.campos }) },
    })
    ids[f.chave] = String((await criaUma).id) // NOSONAR
  }
  return ids
}

export async function montaExemplo(cid: number, h: ReturnType<typeof tarefaLonga>): Promise<void> {
  h.passo(t('Chamando o elenco…'), 0.15)
  const fichas = await criaAsFichas(cid)
  h.passo(t('Desenhando a taverna…'), 0.4)
  const mapa = await criaOMapa(cid, fichas)
  h.passo(t('Escrevendo os bilhetes…'), 0.7)
  await document.fonts?.load('italic 500 46px "Cormorant Garamond"').catch(() => undefined)
  const b = await enviaImagem(cid, t('Bilhete debaixo do copo'), 'bilhete.webp', await emWebp(bilhete()))
  const c = await enviaImagem(cid, t('Carta náutica riscada'), 'carta-nautica.webp', await emWebp(carta()))
  h.passo(t('Acendendo o farol…'), 0.9)
  const g = guiaDoExemplo({ mapa, bilhete: b, carta: c, fichas })
  await grava(cid, 'guia', () => g)
  await grava(cid, 'mesa', (m) => ({
    ...m,
    titulo: tituloDoExemplo(),
    sistema: g.campanha.sistema,
    vocab: {},
    referencia: g.campanha.referencia,
    at: Date.now(),
  }))
}
