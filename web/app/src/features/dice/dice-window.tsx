import { t as traduz } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { PainelSolto } from '@/shared/ui/floating-panel'
import { D20 } from '@/shared/ui/icons'
import { mensagemDeErro } from '@/shared/lib/api'
import {
  aoChegarRolagem,
  extremoDe,
  mostraNoHistorico,
  mudaPublica,
  pedeTeste,
  puxaRolagens,
  rolaLocal,
  rolar,
  useDados,
  useHistorico,
  zeraDados,
  type PedidoRolagem,
  type Rolagem,
} from './dice'
import { avisosAoVivo, useAoVivo } from '@/shared/state/live'
import { lojaApp, useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { formulario } from '@/shared/forms/form'
import { preCarregaDado3D, rolaEm3D, temDado3D, type PontoDoDado } from '@/immersion/dice3d'
import { nivelAgora } from '@/motion/level'
import { som } from '@/motion/sounds'
import { aviso, avisoRolagem, janela } from '@/shared/layers/layers'
import { avisaPedido, efeitoDaRolagem, telaCritica } from '@/immersion/moment-effects'

type OpcoesDados = PedidoRolagem & { auto?: boolean; origem?: Element | null }

type Face = '' | 'rolando' | 'caiu' | 'crit' | 'falha'

const LEGENDA = () => traduz('Escolha um dado ou escreva a rolagem')
const DADOS = [4, 6, 8, 10, 12, 20, 100]
const ATALHOS = () =>
  [
    ['2d20kh1', traduz('2d20, fica o maior')],
    ['2d20kl1', traduz('2d20, fica o menor')],
    ['4d6dl1', traduz('4d6, sai o menor')],
  ] as const

const lojaRolagens = criaLoja({ janela: false, painel: lerLocal('grim_rolp') === '1' })

let rolaNaJanela: ((c: PedidoRolagem) => void) | null = null

export function useRolagensAbertas(): { janela: boolean; painel: boolean } {
  return useLoja(lojaRolagens, (e) => e)
}

/* ---------- ROLAR ---------- */

function atrasDoEscudo(r: Rolagem): boolean {
  return lojaApp.get().papel === 'MESTRE' && !r.publica
}

export function abrirDados(o: OpcoesDados = {}): void {
  if (rolaNaJanela) {
    if (o.formula || o.lados) rolaNaJanela(o)
    return
  }
  janela(traduz('Dados'), () => <JanelaDados o={o} />, { classe: 'dadosheet', origem: o.origem })
}

async function rolarDireto(c: PedidoRolagem): Promise<void> {
  if (rolaNaJanela) {
    rolaNaJanela(c)
    return
  }
  som('dado')
  try {
    const r = await rolar(c)
    const de = await rolaEm3D(r, { escudo: atrasDoEscudo(r) })
    mostraNoHistorico(r)
    efeitoDaRolagem(r, de)
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

export function pedirTeste(rotulo = ''): void {
  const { vmin } = vocabAgora()
  formulario(
    traduz('Pedir teste à {{mesa}}', { mesa: vmin('mesa') }),
    [
      {
        k: 'rotulo',
        rot: traduz('Para quê'),
        dica: traduz('Aparece para os {{jogadores}} junto do pedido.', { jogadores: vmin('jogadores') }),
      },
      {
        k: 'formula',
        rot: traduz('Rolagem'),
        obrig: true,
        dica: traduz('Ex.: 1d20, 2d6+3, 2d20kh1 (fica o maior), 4d6dl1 (descarta o menor).'),
      },
    ],
    { rotulo, formula: lerLocal('grim_pedf') || '1d20' },
    {
      rotSalvar: traduz('Pedir'),
      espera: true,
      salvar: async (w) => {
        const formula = String(w.formula ?? '').trim()
        gravarLocal('grim_pedf', formula)
        const r = await pedeTeste(formula, String(w.rotulo ?? '').trim())
        aviso(traduz('Pedido enviado: {{rotulo}}', { rotulo: r.rotulo || r.formula }), 'ok')
      },
    },
  )
}

/* ---------- LISTA DE ROLAGENS ---------- */

function quem(r: Rolagem): string {
  return r.minha ? traduz('Você') : r.autor
}

function FeedRolagens({ id }: Readonly<{ id: string }>) {
  const hist = useHistorico()
  const novas = useDados((e) => e.novas)
  const { vmin } = useVocab()
  return (
    <div className="ddfeed" id={id} aria-live="polite">
      {hist.map((r) =>
        r.pedido ? (
          <div key={r.id} className="ddit ped">
            <span className="ddq">
              {frase(traduz('{{quem}} pede<1>{{rotulo}}</1>', { quem: quem(r), rotulo: r.rotulo || r.formula }), [
                (x) => <em>{x}</em>,
              ])}
              {r.rotulo && <i>{r.formula}</i>}
            </span>
            <button
              type="button"
              className="tbtn"
              data-resp={r.id}
              onClick={() => {
                void rolarDireto({ formula: r.formula, rotulo: r.rotulo, pedidoId: r.id })
              }}
            >
              {traduz('Rolar')}
            </button>
          </div>
        ) : (
          <div key={r.id} className={'ddit' + (novas.includes(r.id) ? ' nova' : '')} title={r.detalhe ?? ''}>
            <span className="ddq">
              {quem(r)}
              {r.rotulo && <em>{r.rotulo}</em>}
              {r.mestre && <i>{vmin('mestre')}</i>}
              {!r.publica && <i>{traduz('Fechada')}</i>}
            </span>
            <span className="ddd">{r.formula}</span>
            <b className={extremoDe(r) || undefined}>{r.valor}</b>
          </div>
        ),
      )}
    </div>
  )
}

/* ---------- JANELA DOS DADOS ---------- */

function ladosDa(formula: string | undefined): number {
  const m = /d(\d{1,4})/i.exec(formula ?? '')
  return m ? Number(m[1]) : 20
}

function legenda(r: Rolagem): string {
  let extra = ''
  if (r.extremo > 0) extra = ' · ' + traduz('máximo')
  else if (r.extremo < 0) extra = ' · ' + traduz('mínimo')
  return (r.rotulo ? r.rotulo + ' · ' : '') + r.formula + extra + (r.publica ? '' : ' · ' + traduz('Fechada'))
}

function JanelaDados({ o }: Readonly<{ o: OpcoesDados }>) {
  const { vmin } = useVocab()
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const abertas = useApp((e) => e.campanhas.find((c) => c.id === e.cid)?.rolagensAbertas !== false)
  const pub = useDados((e) => e.pub)
  const painel = useLoja(lojaRolagens, (e) => e.painel)
  const [face, setFace] = useState<Face>('')
  const [giro, setGiro] = useState(0)
  const [num, setNum] = useState('–')
  const [leg, setLeg] = useState(LEGENDA())
  const [det, setDet] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [formula, setFormula] = useState(o.formula ?? '')
  const trava = useRef(false)
  const relogio = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  async function rola(c: PedidoRolagem): Promise<void> {
    if (trava.current) return
    trava.current = true
    setOcupado(true)
    if (c.formula) setFormula(c.formula)
    const lados = c.lados ?? ladosDa(c.formula)
    setFace('rolando')
    setGiro((g) => g + 1)
    setLeg((c.rotulo ? c.rotulo + ' · ' : '') + (c.formula || 'd' + lados))
    setDet('')
    som('dado')
    const nivel = nivelAgora()
    let res: Rolagem | null = null
    const em3D = temDado3D()
    let girou = nivel === 'desligado' || em3D
    let voltas = 0
    const total = nivel === 'suave' ? 4 : 9
    const mostra = (x: Rolagem, de: PontoDoDado | null = null) => {
      setNum(String(x.valor))
      setFace(extremoDe(x) || 'caiu')
      setLeg(legenda(x))
      setDet(x.detalhe && x.detalhe !== '[' + x.valor + ']' ? x.detalhe + ' = ' + x.valor : '')
      mostraNoHistorico(x)
      trava.current = false
      setOcupado(false)
      efeitoDaRolagem(x, de)
    }
    const fim = () => {
      if (!res || !girou) return
      clearInterval(relogio.current)
      const r = res
      if (em3D) void rolaEm3D(r, { escudo: atrasDoEscudo(r) }).then((de) => mostra(r, de))
      else mostra(r)
    }
    if (!girou) {
      relogio.current = setInterval(() => {
        if (!res || voltas < total) {
          setNum(String(rolaLocal(lados)))
          voltas += 1
        }
        if (voltas >= total) {
          girou = true
          fim()
        }
      }, 70)
    }
    try {
      res = await rolar(c)
      fim()
    } catch (e) {
      clearInterval(relogio.current)
      setFace('')
      setNum('–')
      setLeg(LEGENDA())
      trava.current = false
      setOcupado(false)
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  const rolaRef = useRef(rola)
  rolaRef.current = rola

  useEffect(() => {
    rolaNaJanela = (c) => {
      void rolaRef.current(c)
    }
    preCarregaDado3D()
    lojaRolagens.set({ janela: true })
    if (o.auto && (o.formula || o.lados)) void rolaRef.current(o)
    return () => {
      rolaNaJanela = null
      lojaRolagens.set({ janela: false })
      clearInterval(relogio.current)
    }
  }, [])

  function envia(e: SubmitEvent): void {
    e.preventDefault()
    const f = formula.trim()
    if (f) void rola({ formula: f })
  }

  return (
    <div className="dados">
      <div key={giro} className={'dadoface' + (face ? ' ' + face : '')} id="ddFace">
        <D20 className="dd" />
        <b id="ddN">{num}</b>
      </div>
      <p className="ddleg" id="ddLeg">
        {leg}
      </p>
      <p className="dddet" id="ddDet">
        {det}
      </p>
      <div className="ddrow">
        {DADOS.map((l) => (
          <button
            key={l}
            type="button"
            className="btn sec"
            data-dado={l}
            disabled={ocupado}
            onClick={() => {
              void rola({ lados: l })
            }}
          >
            D{l}
          </button>
        ))}
      </div>
      <form className="ddform" id="ddForm" onSubmit={envia}>
        <input
          className="inp"
          id="ddF"
          placeholder="2d6+3"
          autoComplete="off"
          spellCheck={false}
          aria-label={traduz('Rolagem por extenso')}
          value={formula}
          onChange={(e) => setFormula(e.target.value)}
        />
        <button type="submit" className="btn" id="ddGo" disabled={ocupado}>
          {traduz('Rolar')}
        </button>
      </form>
      <div className="ddatalhos">
        {ATALHOS().map(([f, r]) => (
          <button
            key={f}
            type="button"
            className="fchip"
            data-f={f}
            disabled={ocupado}
            onClick={() => {
              void rola({ formula: f })
            }}
          >
            {r}
          </button>
        ))}
      </div>
      {mestre ? (
        <div className="fchips ddvis">
          <button type="button" className="fchip" data-vis="1" aria-pressed={pub} onClick={() => mudaPublica(true)}>
            {traduz('Mesa toda vê')}
          </button>
          <button type="button" className="fchip" data-vis="0" aria-pressed={!pub} onClick={() => mudaPublica(false)}>
            {traduz('Só eu vejo')}
          </button>
        </div>
      ) : (
        <p className="sm muted m0">
          {abertas
            ? traduz('Suas rolagens aparecem para a mesa toda.')
            : traduz('Suas rolagens aparecem só para você e para o {{mestre}}.', { mestre: vmin('mestre') })}
        </p>
      )}
      <div className="ddlistahd">
        <span className="cresce">{traduz('Rolagens da {{mesa}}', { mesa: vmin('mesa') })}</span>
        {mestre && (
          <button type="button" className="tbtn" id="ddPedir" onClick={() => pedirTeste('')}>
            {traduz('Pedir teste')}
          </button>
        )}
        <button
          type="button"
          className="tbtn"
          id="ddFixa"
          aria-pressed={painel}
          title={traduz('Mostra as rolagens num painel que fica na tela')}
          onClick={() => alternaPainelRolagens()}
        >
          {traduz('Deixar na tela')}
        </button>
      </div>
      <FeedRolagens id="ddFeed" />
    </div>
  )
}

/* ---------- PAINEL DE ROLAGENS ---------- */

export function alternaPainelRolagens(abrir?: boolean): void {
  const aberto = abrir ?? !lojaRolagens.get().painel
  gravarLocal('grim_rolp', aberto ? '1' : '0')
  lojaRolagens.set({ painel: aberto })
}

function PainelRolagens() {
  const { vmin } = useVocab()
  const [f, setF] = useState('')

  function envia(e: SubmitEvent): void {
    e.preventDefault()
    const v = f.trim()
    if (!v) return
    void rolarDireto({ formula: v }).then(() => setF(''))
  }

  return (
    <PainelSolto
      id="rolPainel"
      prefixo="rp"
      classe="rolpainel"
      rotulo={traduz('Rolagens da {{mesa}}', { mesa: vmin('mesa') })}
      chave="grim_rolp_g"
      fechar={() => alternaPainelRolagens(false)}
      cabeca={
        <>
          <D20 />
          <span className="cresce">{traduz('Rolagens da {{mesa}}', { mesa: vmin('mesa') })}</span>
        </>
      }
    >
      <div className="rpbody">
        <FeedRolagens id="rpFeed" />
      </div>
      <fieldset className="rpdados" aria-label={traduz('Rolar um dado')}>
        {DADOS.map((l) => (
          <button
            key={l}
            type="button"
            className="fchip"
            data-rpdado={l}
            onClick={() => {
              void rolarDireto({ lados: l })
            }}
          >
            d{l}
          </button>
        ))}
      </fieldset>
      <form className="rpform" id="rpForm" onSubmit={envia}>
        <input
          className="inp"
          id="rpF"
          placeholder="1d20+3"
          autoComplete="off"
          spellCheck={false}
          aria-label={traduz('Rolar daqui')}
          value={f}
          onChange={(e) => setF(e.target.value)}
        />
        <button type="submit" className="btn sec" id="rpGo">
          {traduz('Rolar')}
        </button>
      </form>
    </PainelSolto>
  )
}

/* ---------- ROLAGENS DA CAMPANHA ---------- */

export function rolaPedido(r: Rolagem): void {
  abrirDados({ formula: r.formula, rotulo: r.rotulo, pedidoId: r.id, auto: true })
}

function chegou(r: Rolagem, avisa: boolean): void {
  if (r.pedido) {
    avisaPedido(r, rolaPedido)
    return
  }
  if (avisa) {
    const oQue = r.rotulo ? r.rotulo + ' (' + r.formula + ')' : r.formula
    avisoRolagem(
      traduz('{{autor}} rolou {{oQue}}', { autor: r.autor, oQue }),
      r.valor + (r.publica ? '' : ' · ' + traduz('Fechada')),
    )
  }
  if (r.publica) telaCritica(r.extremo, false)
}

export function Rolagens() {
  const cid = useApp((e) => e.cid)
  const aviso = useAoVivo((e) => e.rolagem)
  const { janela: jan, painel } = useRolagensAbertas()
  const comPainel = painel && cid !== null

  useEffect(() => aoChegarRolagem(chegou), [])

  useEffect(() => {
    zeraDados(cid)
    if (cid !== null) void puxaRolagens(false)
  }, [cid])

  useEffect(() => {
    if (cid !== null && aviso) void puxaRolagens(true)
  }, [cid, aviso])

  useEffect(() => {
    if (cid === null || !(jan || comPainel)) return
    void puxaRolagens(false)
    const t = setInterval(() => {
      if (!document.hidden && !avisosAoVivo()) void puxaRolagens(false)
    }, 2500)
    return () => clearInterval(t)
  }, [cid, jan, comPainel])

  return comPainel ? <PainelRolagens /> : null
}
