import { t as traduz } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { rolaLocal } from '@/features/dice/dice'
import { lojaGuia, type ItemElenco, type SessaoGuia } from '@/shared/state/guide'
import { uid } from '@/shared/lib/paths'
import {
  iniDe,
  iniOrdem,
  INI_VAZIA,
  leFormulaIni,
  lojaSessao,
  mudaIni,
  passaVez,
  primeiroDaVez,
  semValor,
  useSessaoUi,
  type EntradaIni,
  type Ini,
} from './session-state'
import { lojaApp, useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { norm } from '@/shared/lib/text'
import { comDesfazer } from '@/shared/state/undo'
import { formulario } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { avisaTurno } from '@/immersion/moment-effects'
import { Contador } from '@/motion/Counter'
import { som } from '@/motion/sounds'

type Entrada = { nome?: string; v?: string | number | null }
type Espelho = { rodada?: number; vez?: number; lista?: Entrada[] }

function espelho(v: unknown): Espelho | null {
  return v && typeof v === 'object' ? (v as Espelho) : null
}

export function IniciativaPublica() {
  const ini = useApp((e) => espelho(e.mesaBruta?.ini))
  const { Vm } = useVocab()
  const lista = Array.isArray(ini?.lista) ? ini.lista : []
  if (!ini || !lista.length) return null
  return (
    <div className="inibar pub" id="mIni" data-monta>
      <span className="inirod">
        {Vm('turno')} <Contador valor={Number(ini.rodada) || 1} />
      </span>
      <div className="inilist">
        {lista.map((x, i) => (
          <span
            key={i /* NOSONAR */}
            className={'inichip' + (i === ini.vez ? ' vez' : '')}
            aria-current={i === ini.vez ? 'true' : undefined}
          >
            <b>{x.v === '' || x.v == null ? '–' : x.v}</b>
            <span>{x.nome}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ---------- MESTRE ---------- */

type Token = {
  id: number | string
  tipo?: string
  visivel?: boolean
  dados?: { nome?: string; elencoId?: string | number }
}
type Mapa = { id: number; ativo?: boolean }

async function mapaAtivo(cid: number): Promise<Token[] | null> {
  const l = await api<Mapa[]>('/api/c/' + cid + '/mapas')
  const m = (l || []).find((x) => x.ativo)
  if (!m) return null
  const r = await api<{ elementos?: Token[] }>('/api/c/' + cid + '/mapas/' + m.id)
  return (r.elementos ?? []).filter((e) => e.tipo === 'TOKEN')
}

async function tokensDoMapa(cid: number): Promise<[string, string][]> {
  try {
    const l = await mapaAtivo(cid)
    const { V } = vocabAgora()
    return (l ?? []).map((e) => [String(e.id), e.dados?.nome || V('token')])
  } catch {
    return []
  }
}

function opcoesDoElenco(): [string, string][] {
  const g = lojaGuia.get().guia
  const { V } = vocabAgora()
  return [
    ['', traduz('Ninguém (digitar o nome)')],
    ...(g?.elenco.personagens ?? []).map((p): [string, string] => [String(p.id), p.nome || V('personagem')]),
    ...(g?.elenco.npcs ?? []).map((n): [string, string] => [
      String(n.id),
      (n.nome || V('npc')) + ' (' + V('npc') + ')',
    ]),
  ]
}

function nomeDoElenco(id: string): string {
  const g = lojaGuia.get().guia
  return (
    [...(g?.elenco.personagens ?? []), ...(g?.elenco.npcs ?? [])].find((p) => String(p.id) === String(id))?.nome ?? ''
  )
}

function poeVez(ini: Ini): Ini {
  return ini.vez || !ini.lista.length ? ini : { ...ini, vez: primeiroDaVez(ini) }
}

type DadosEntrada = { nome: string; v: string | number; elencoId: string; tokenId: string; oc: boolean }

async function editarEntrada(sid: string, x: EntradaIni | null, origem?: Element | null): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  const { V } = vocabAgora()
  let toks = await tokensDoMapa(cid)
  if (x?.tokenId && !toks.some(([id]) => id === x.tokenId)) toks = [...toks, [x.tokenId, traduz('Token de outro mapa')]]
  const nomeTok = (id: string) => toks.find(([t]) => t === id)?.[1] ?? ''
  const jogadores = V('jogadores').toLowerCase()
  formulario<DadosEntrada>(
    x ? traduz('Editar · iniciativa') : traduz('Entrar na iniciativa'),
    [
      {
        k: 'nome',
        rot: traduz('Quem'),
        larg: 'mg',
        dica: traduz('Vazio, usa o nome do token ou de quem do elenco foi escolhido.'),
        valida: (v, w) =>
          String(v ?? '').trim() || w.elencoId || w.tokenId
            ? ''
            : traduz('Informe um nome ou escolha alguém do elenco ou um token.'),
      },
      { k: 'v', rot: traduz('Iniciativa'), tipo: 'num' },
      {
        k: 'elencoId',
        rot: traduz('Do elenco'),
        tipo: 'sel',
        ops: opcoesDoElenco(),
        dica: traduz('Opcional. Preenche o nome.'),
      },
      {
        k: 'tokenId',
        rot: traduz('Token no mapa'),
        tipo: 'sel',
        ops: [['', traduz('Nenhum')], ...toks],
        dica: traduz('Opcional. O token ligado aqui só se move na vez desta entrada (o do jogador, não o seu).'),
      },
      {
        k: 'oc',
        rot: traduz('Esconder dos {{jogadores}}', { jogadores }),
        tipo: 'check',
        dica: traduz('Os {{jogadores}} veem ??? no lugar do nome e do valor.', { jogadores }),
      },
    ],
    x
      ? { nome: x.nome, v: x.v, elencoId: x.elencoId ?? '', tokenId: x.tokenId ?? '', oc: !!x.oc }
      : { nome: '', v: '', elencoId: '', tokenId: '', oc: false },
    {
      origem,
      salvar: (w) => {
        const alvo: EntradaIni = {
          id: x?.id ?? uid('i'),
          elencoId: w.elencoId || '',
          tokenId: w.tokenId || '',
          nome: String(w.nome).trim() || nomeTok(w.tokenId) || nomeDoElenco(w.elencoId),
          v: w.v,
          oc: !!w.oc,
        }
        mudaIni(sid, (ini) =>
          poeVez({ ...ini, lista: x ? ini.lista.map((y) => (y.id === x.id ? alvo : y)) : [...ini.lista, alvo] }),
        )
      },
      remover: x
        ? () =>
            comDesfazer(traduz('Saiu da iniciativa'), () => {
              mudaIni(sid, (ini) => {
                const lista = ini.lista.filter((y) => y.id !== x.id)
                const resto = { ...ini, lista }
                return ini.vez === x.id ? { ...resto, vez: primeiroDaVez(resto) } : resto
              })
            })
        : undefined,
    },
  )
}

function puxaElenco(sid: string, s: SessaoGuia): void {
  const g = lojaGuia.get().guia
  if (!g) return
  let n = 0
  mudaIni(sid, (ini) => {
    const tem = new Set(ini.lista.map((x) => (x.elencoId ? 'e' + x.elencoId : norm(x.nome))))
    const lista = [...ini.lista]
    const poe = (q: ItemElenco, oc: boolean) => {
      const ch = q.id ? 'e' + q.id : norm(q.nome)
      if (!q.nome || tem.has(ch) || tem.has(norm(q.nome))) return
      tem.add(ch)
      lista.push({ id: uid('i'), nome: q.nome, elencoId: q.id ? String(q.id) : '', v: '', oc })
      n++
    }
    g.elenco.personagens.forEach((q) => poe(q, false))
    const npcs = Array.isArray(s.npcIds) ? (s.npcIds as string[]) : []
    npcs.forEach((id) => {
      const q = g.elenco.npcs.find((x) => x.id === id)
      if (q) poe(q, true)
    })
    return poeVez({ ...ini, lista })
  })
  aviso(n ? traduz('{{n}} entraram na ordem. NPC entra oculto.', { n }) : traduz('Todo mundo já estava na ordem'), 'ok')
}

async function puxaDoMapa(sid: string): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  const { vmin } = vocabAgora()
  let toks: Token[] | null
  try {
    toks = await mapaAtivo(cid)
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return
  }
  if (!toks) {
    aviso(
      traduz('Nenhum {{mapa}} está sendo mostrado aos {{jogadores}}.', {
        mapa: vmin('mapa'),
        jogadores: vmin('jogadores'),
      }),
    )
    return
  }
  if (!toks.length) {
    aviso(traduz('Nenhum token no {{mapa}}.', { mapa: vmin('mapa') }))
    return
  }
  let n = 0
  mudaIni(sid, (ini) => {
    const ja = new Set<string>()
    for (const x of ini.lista) {
      if (x.tokenId) ja.add('t' + x.tokenId)
      if (x.elencoId) ja.add('e' + x.elencoId)
    }
    let lista = [...ini.lista]
    for (const e of toks) {
      const eid = e.dados?.elencoId ? String(e.dados.elencoId) : ''
      const velha = eid ? lista.find((x) => !x.tokenId && String(x.elencoId ?? '') === eid) : undefined
      if (velha) lista = lista.map((x) => (x === velha ? { ...x, tokenId: String(e.id) } : x))
      if (ja.has('t' + e.id) || (eid && ja.has('e' + eid))) continue
      ja.add('t' + e.id)
      n++
      lista.push({
        id: uid('i'),
        nome: e.dados?.nome ?? '',
        tokenId: String(e.id),
        elencoId: eid,
        v: '',
        oc: e.visivel === false,
      })
    }
    return poeVez({ ...ini, lista })
  })
  aviso(
    n
      ? traduz('{{n}} entraram na ordem. Token escondido entra oculto.', { n })
      : traduz('Todo mundo do mapa já estava na ordem'),
    'ok',
  )
}

function rolaQuemFalta(sid: string, origem?: Element | null): void {
  formulario<{ f: string }>(
    traduz('Rolar iniciativa de quem está sem valor'),
    [{ k: 'f', rot: traduz('Rolagem'), obrig: true, dica: traduz('Um dado com soma opcional: 1d20, 1d10+2, 2d6.') }],
    { f: lerLocal('grim_inif') || '1d20' },
    {
      origem,
      salvar: (w) => {
        const f = leFormulaIni(String(w.f))
        if (!f) {
          aviso(traduz('Não entendi essa rolagem'), 'erro')
          return
        }
        gravarLocal('grim_inif', String(w.f))
        mudaIni(sid, (ini) => {
          const lista = ini.lista.map((x) => {
            if (!semValor(x.v)) return x
            let t = f.soma
            for (let k = 0; k < f.n; k++) t += rolaLocal(f.lados)
            return { ...x, v: t }
          })
          const nova = { ...ini, lista, rodada: 1 }
          return { ...nova, vez: primeiroDaVez(nova) }
        })
      },
    },
  )
}

export function IniciativaMestre({ s }: Readonly<{ s: SessaoGuia }>) {
  const { Vm } = useVocab()
  const aberta = useSessaoUi((e) => e.ini)
  const ini = iniDe(s)
  const ordem = iniOrdem(ini)
  if (!aberta && !ini.lista.length) return null

  function proximo(): void {
    if (!ordem.length) return
    const nova = mudaIni(s.id, passaVez)
    som('vez')
    if (nova && nova.rodada !== ini.rodada) avisaTurno(nova.rodada)
  }

  function encerra(): void {
    comDesfazer(traduz('Iniciativa encerrada'), () => {
      mudaIni(s.id, () => INI_VAZIA)
      lojaSessao.set((e) => ({ ...e, ini: false }))
    })
  }

  return (
    <div className="inibar" id="iniBar">
      <span className="inirod">
        {Vm('turno')} <Contador valor={ini.rodada} />
      </span>
      <div className="inilist">
        {ordem.map((x) => (
          <button
            key={x.id}
            type="button"
            className={'inichip' + (x.id === ini.vez ? ' vez' : '')}
            aria-current={x.id === ini.vez ? 'true' : undefined}
            data-ini={x.id}
            title={traduz('Editar {{nome}} na iniciativa', { nome: x.nome })}
            onClick={(e) => {
              void editarEntrada(s.id, x, e.currentTarget)
            }}
          >
            <b>{semValor(x.v) ? '–' : x.v}</b>
            <span>{x.nome}</span>
            {x.oc && <i>{traduz('Oculto')}</i>}
          </button>
        ))}
        {!ordem.length && <span className="muted sm">{traduz('Ninguém na ordem ainda.')}</span>}
      </div>
      <button type="button" className="btn sec" id="iniProx" disabled={!ordem.length} onClick={proximo}>
        {traduz('Próximo ›')}
      </button>
      <button
        type="button"
        className="tbtn"
        id="iniAdd"
        onClick={(e) => {
          void editarEntrada(s.id, null, e.currentTarget)
        }}
      >
        {traduz('+ alguém')}
      </button>
      <button type="button" className="tbtn" id="iniPux" onClick={() => puxaElenco(s.id, s)}>
        {traduz('Puxar elenco')}
      </button>
      <button
        type="button"
        className="tbtn"
        id="iniMapa"
        title={traduz('Põe na ordem quem tem token no mapa ativo ligado ao elenco')}
        onClick={() => {
          void puxaDoMapa(s.id)
        }}
      >
        {traduz('Puxar do mapa')}
      </button>
      <button
        type="button"
        className="tbtn"
        id="iniRol"
        disabled={!ordem.length}
        onClick={(e) => rolaQuemFalta(s.id, e.currentTarget)}
      >
        {traduz('Rolar quem falta')}
      </button>
      <button type="button" className="tbtn d" id="iniFim" onClick={encerra}>
        {traduz('Encerrar')}
      </button>
    </div>
  )
}
