import { useEffect, useRef, useState } from 'react'
import { mensagemDeErro } from '@/shared/lib/api'
import { criaMapa } from './map-actions'
import { CASA_MOLDE, FILTROS, gera, MOLDES, type Molde } from './map-templates'
import { pinta } from './templates/paint'
import { elementos, sementeNova, type Planta } from './templates/plan'
import { t } from '@/shared/i18n/i18n'
import { vocabAgora } from '@/shared/state/state'
import { enviaImagemDoMapa, imagemDaPlanta } from './map-image'
import { importaMapa } from './map-import-window'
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
  return t(
    '{{portas}} portas, {{npcs}} {{Vm}} escondidos dos {{jogadores}} e 4 lugares para {{personagens}}. A névoa começa pela visão: ligue cada {{personagem}} a uma {{ficha}} ou a um {{jogador}} no formulário do {{token}}.',
    {
      portas,
      npcs,
      Vm: Vm(npcs === 1 ? 'npc' : 'npcs'),
      jogadores: vmin('jogadores'),
      personagens: vmin('personagens'),
      personagem: vmin('personagem'),
      ficha: vmin('ficha'),
      jogador: vmin('jogador'),
      token: vmin('token'),
    },
  )
}

async function criaDoMolde(p: Planta, nome: string): Promise<boolean> {
  let imagem: string
  try {
    imagem = await enviaImagemDoMapa(await imagemDaPlanta(p), nome)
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

function IconeParedes() {
  return (
    <svg viewBox="0 0 48 32" className="mmicone" aria-hidden="true">
      <path d="M4 4h40v24H28M20 28H4V4M24 4v9M24 19v3M4 18h12" />
      <path className="fina" d="M20 28a8 8 0 0 1 8-8" />
    </svg>
  )
}

function Galeria({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = vocabAgora()
  const [filtro, setFiltro] = useState(filtroAtual)
  const lista = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const cvs = [...(lista.current?.querySelectorAll<HTMLCanvasElement>('canvas[data-mm-prev]') ?? [])]
    let i = 0
    let relogio = 0
    const proxima = () => {
      const cv = cvs[i++]
      if (!cv) return
      const m = MOLDES.find((x) => x.id === cv.dataset.mmPrev)
      if (m) {
        const p = gera(m, sementeDe(m.id))
        pinta(cv, p, (300 * dpr()) / (p.cols * CASA_MOLDE), true)
      }
      relogio = globalThis.setTimeout(proxima, 0)
    }
    relogio = globalThis.setTimeout(proxima, 0)
    return () => globalThis.clearTimeout(relogio)
  }, [])

  const filtra = (f: string) => {
    filtroAtual = f
    setFiltro(f)
  }
  const escolhe = (k: string) => {
    fechar()
    if (k === 'branco') novoMapaBranco(voltar)
    else if (k === 'imagem') novoMapaImagem(voltar)
    else if (k === 'pronto') importaMapa(voltar)
    else {
      const m = MOLDES.find((x) => x.id === k)
      if (m) abreMolde(m)
    }
  }

  return (
    <>
      <p className="sm muted m0">{t('Os moldes vêm prontos e podem ser editados à vontade.')}</p>
      <fieldset className="fchips" aria-label={t('Filtrar os moldes por estilo')}>
        {FILTROS().map(([v, rot]) => (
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
              <b>{t('Grade em branco')}</b>
              <span>{t('Para desenhar do zero.')}</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="mmcard" data-mm="imagem" onClick={() => escolhe('imagem')}>
            <span className="mmprev mmsem" aria-hidden="true">
              ↑
            </span>
            <span className="mmtx">
              <b>{t('Enviar uma imagem')}</b>
              <span>{t('Use um {{mapa}} que você já tem.', { mapa: vmin('mapa') })}</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="mmcard" data-mm="pronto" onClick={() => escolhe('pronto')}>
            <span className="mmprev mmsem" aria-hidden="true">
              <IconeParedes />
            </span>
            <span className="mmtx">
              <b>{t('Importar com paredes')}</b>
              <span>{t('Arquivo .dd2vtt ou .uvtt, do Dungeondraft e de outros.')}</span>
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
  janela(t('Novo {{mapa}}', { mapa: vocabAgora().vmin('mapa') }), (fechar) => <Galeria fechar={fechar} />, {
    larga: true,
    origem,
  })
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
      aviso(t('Dê um nome ao {{mapa}}.', { mapa: vmin('mapa') }), 'aviso')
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
        t('{{mapa}} criado. Os {{npcs}} estão escondidos; os {{personagens}} esperam a {{ficha}} de cada um.', {
          mapa: Vm('mapa'),
          npcs: Vm('npcs'),
          personagens: vmin('personagens'),
          ficha: vmin('ficha'),
        }),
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
        aria-label={t('Prévia do {{mapa}} {{nome}}', { mapa: vmin('mapa'), nome: m.nome })}
      />
      <p className="sm muted m0" id="mmResumo">
        {resumo(planta)}
      </p>
      <div className="form">
        <label>
          <span className="frotx">
            {t('Nome')}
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
          {criando ? t('Criando…') : t('Criar o {{mapa}}', { mapa: vmin('mapa') })}
        </button>
        <button type="button" className="btn sec" id="mmOutro" disabled={criando} onClick={outro}>
          {t('Gerar outro')}
        </button>
      </div>
    </div>
  )
}

function abreMolde(m: Molde): void {
  janela(t('Molde · {{nome}}', { nome: m.nome }), (fechar) => <UmMolde m={m} fechar={fechar} />, {
    larga: true,
    voltar,
    foco: '#mmNome',
  })
}
