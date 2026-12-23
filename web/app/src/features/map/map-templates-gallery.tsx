import { useEffect, useRef, useState } from 'react'
import { mensagemDeErro } from '@/shared/lib/api'
import { criaMapa } from './map-actions'
import { CASA_MOLDE, FILTROS, gera, MOLDES, type Molde } from './map-templates'
import { pinta } from './templates/paint'
import { elementos, sementeNova, type Planta } from './templates/plan'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { upload } from '@/shared/lib/transfer'
import { novoMapaBranco, novoMapaImagem } from './map-forms'
import { aviso, janela } from '@/shared/layers/layers'

const SEMENTES = new Map<string, number>()
let filtroAtual = 'todos'

function sementeDe(id: string): number {
  const s = SEMENTES.get(id)
  if (s) return s
  const nova = sementeNova()
  SEMENTES.set(id, nova)
  return nova
}

function dpr(): number {
  return Math.min(2, globalThis.devicePixelRatio || 1)
}

function voltar(): void {
  abrirMoldes()
}

function resumo(p: Planta): string {
  const { Vm, vmin } = vocabAgora()
  const els = elementos(p)
  const portas = els.filter((e) => e.tipo === 'PAREDE' && e.dados.kind === 'porta').length
  const npcs = els.filter((e) => e.tipo === 'TOKEN' && !e.visivel).length
  return (
    portas +
    ' portas, ' +
    npcs +
    ' ' +
    Vm(npcs === 1 ? 'npc' : 'npcs') +
    ' escondidos dos ' +
    vmin('jogadores') +
    ' e 4 lugares para ' +
    vmin('personagens') +
    '. A névoa começa pela visão: ligue cada ' +
    vmin('personagem') +
    ' a uma ' +
    vmin('ficha') +
    ' ou a um ' +
    vmin('jogador') +
    ' no formulário do ' +
    vmin('token') +
    '.'
  )
}

async function imagemDe(p: Planta): Promise<Blob> {
  const cv = document.createElement('canvas')
  pinta(cv, p, 1, false)
  const b = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/webp', 0.86))
  if (!b) throw new Error('Não consegui desenhar o ' + vocabAgora().vmin('mapa'))
  return b
}

async function enviaImagem(p: Planta, nome: string): Promise<string> {
  const b = await imagemDe(p)
  const ext = b.type === 'image/webp' ? 'webp' : 'png'
  const arquivo =
    (norm(nome)
      .replaceAll(/[^a-z0-9]+/g, '-')
      .replaceAll(/(^-)|(-$)/g, '') || 'mapa') +
    '.' +
    ext
  const fd = new FormData()
  fd.append('nome', nome)
  fd.append('arquivo', new File([b], arquivo, { type: b.type }))
  const r = await upload<{ arquivo?: string }>('/api/c/' + (lojaApp.get().cid ?? 0) + '/midia/img', fd)
  if (!r?.arquivo) throw new Error('A imagem do ' + vocabAgora().vmin('mapa') + ' não foi enviada')
  return r.arquivo
}

async function criaDoMolde(p: Planta, nome: string): Promise<boolean> {
  let imagem: string
  try {
    imagem = await enviaImagem(p, nome)
  } catch (e) {
    if ((e as { status?: number })?.status !== 507) aviso(mensagemDeErro(e), 'erro')
    return false
  }
  try {
    await criaMapa({
      nome,
      imagem,
      grid: { tipo: 'quadrado', tam: CASA_MOLDE, ox: 0, oy: 0, opac: 0.25 },
      regras: { fog: 'visao' },
      elementos: elementos(p),
    })
    return true
  } catch {
    return false
  }
}

/* ---------- GALERIA ---------- */

function Galeria({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = vocabAgora()
  const [filtro, setFiltro] = useState(filtroAtual)
  const lista = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const cvs = [...(lista.current?.querySelectorAll<HTMLCanvasElement>('canvas[data-mm-prev]') ?? [])]
    let i = 0
    let t = 0
    const proxima = () => {
      const cv = cvs[i++]
      if (!cv) return
      const m = MOLDES.find((x) => x.id === cv.dataset.mmPrev)
      if (m) {
        const p = gera(m, sementeDe(m.id))
        pinta(cv, p, (300 * dpr()) / (p.cols * CASA_MOLDE), true)
      }
      t = globalThis.setTimeout(proxima, 0)
    }
    t = globalThis.setTimeout(proxima, 0)
    return () => globalThis.clearTimeout(t)
  }, [])

  const filtra = (f: string) => {
    filtroAtual = f
    setFiltro(f)
  }
  const escolhe = (k: string) => {
    fechar()
    if (k === 'branco') novoMapaBranco(voltar)
    else if (k === 'imagem') novoMapaImagem(voltar)
    else {
      const m = MOLDES.find((x) => x.id === k)
      if (m) abreMolde(m)
    }
  }

  return (
    <>
      <p className="sm muted m0">Os moldes vêm prontos e podem ser editados à vontade.</p>
      <fieldset className="fchips" aria-label="Filtrar os moldes por estilo">
        {FILTROS.map(([v, rot]) => (
          <button
            key={v}
            type="button"
            className="fchip"
            data-mm-filtro={v}
            aria-pressed={filtro === v}
            onClick={() => filtra(v)}
          >
            {rot}
          </button>
        ))}
      </fieldset>
      <ul className="mmgal" ref={lista}>
        <li>
          <button type="button" className="mmcard" data-mm="branco" onClick={() => escolhe('branco')}>
            <span className="mmprev mmsem" aria-hidden="true">
              +
            </span>
            <span className="mmtx">
              <b>Grade em branco</b>
              <span>Para desenhar do zero.</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="mmcard" data-mm="imagem" onClick={() => escolhe('imagem')}>
            <span className="mmprev mmsem" aria-hidden="true">
              ↑
            </span>
            <span className="mmtx">
              <b>Enviar uma imagem</b>
              <span>Use um {vmin('mapa')} que você já tem.</span>
            </span>
          </button>
        </li>
        {MOLDES.map((m) => (
          <li key={m.id} hidden={filtro !== 'todos' && !m.estilos.includes(filtro)}>
            <button type="button" className="mmcard" data-mm={m.id} onClick={() => escolhe(m.id)}>
              <canvas className="mmprev" data-mm-prev={m.id} />
              <span className="mmtx">
                <b>{m.nome}</b>
                <span>{m.desc}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function abrirMoldes(origem?: Element | null): void {
  janela('Novo ' + vocabAgora().vmin('mapa'), (fechar) => <Galeria fechar={fechar} />, { larga: true, origem })
}

/* ---------- UM MOLDE ---------- */

function UmMolde({ m, fechar }: Readonly<{ m: Molde; fechar: () => void }>) {
  const { Vm, vmin } = vocabAgora()
  const [semente, setSemente] = useState(() => sementeDe(m.id))
  const [planta, setPlanta] = useState(() => gera(m, semente))
  const [nome, setNome] = useState(m.nome)
  const [criando, setCriando] = useState(false)
  const tela = useRef<HTMLCanvasElement>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (tela.current) pinta(tela.current, planta, Math.min(1, (900 * dpr()) / (planta.cols * CASA_MOLDE)), true)
  }, [planta])

  const outro = () => {
    const s = sementeNova()
    SEMENTES.set(m.id, s)
    setSemente(s)
    setPlanta(gera(m, s))
  }
  const cria = () => {
    const n = nome.trim()
    if (!n) {
      campo.current?.focus()
      aviso('Dê um nome ao ' + vmin('mapa') + '.', 'aviso')
      return
    }
    setCriando(true)
    void criaDoMolde(planta, n).then((ok) => {
      if (!ok) {
        setCriando(false)
        return
      }
      fechar()
      aviso(
        Vm('mapa') +
          ' criado. Os ' +
          Vm('npcs') +
          ' estão escondidos; os ' +
          vmin('personagens') +
          ' esperam a ' +
          vmin('ficha') +
          ' de cada um.',
        'ok',
      )
    })
  }

  return (
    <div className="mmpasso" data-semente={semente}>
      <canvas // NOSONAR
        className="mmgrande"
        id="mmGrande"
        ref={tela}
        role="img"
        aria-label={'Prévia do ' + vmin('mapa') + ' ' + m.nome}
      />
      <p className="sm muted m0" id="mmResumo">
        {resumo(planta)}
      </p>
      <div className="form">
        <label>
          <span className="frotx">
            Nome
            <span className="obrig" aria-hidden="true">
              *
            </span>
          </span>
          <input
            ref={campo}
            className="inp"
            id="mmNome"
            value={nome}
            maxLength={120}
            aria-required="true"
            autoComplete="off"
            onChange={(e) => setNome(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                cria()
              }
            }}
          />
        </label>
      </div>
      <div className="linha">
        <button type="button" className="btn" id="mmCria" disabled={criando} onClick={cria}>
          {criando ? 'Criando…' : 'Criar o ' + vmin('mapa')}
        </button>
        <button type="button" className="btn sec" id="mmOutro" disabled={criando} onClick={outro}>
          Gerar outro
        </button>
      </div>
    </div>
  )
}

function abreMolde(m: Molde): void {
  janela('Molde · ' + m.nome, (fechar) => <UmMolde m={m} fechar={fechar} />, { larga: true, voltar, foco: '#mmNome' })
}
