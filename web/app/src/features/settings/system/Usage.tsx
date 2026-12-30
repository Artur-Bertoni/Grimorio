import { doSite } from '@/shared/i18n/site'
import { t, localeAgora } from '@/shared/i18n/i18n'
import { useEffect, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { navega } from '@/shared/navigation/navigation'
import { TELAS_DO_JOGADOR, type View } from '@/shared/navigation/routes'
import { usePaginacao } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useVocab, vocabAgora } from '@/shared/state/state'
import { diaDoUso } from '@/shared/state/usage'

type Metricas = {
  dias?: number
  desde?: string
  hoje?: string
  porDia?: Record<string, number>
  porEvento?: Record<string, number>
}
type Destino = View | 'campanhas' | 'descobrir' | 'administracao'
type ItemUso = { ev: string; rot: string; view?: Destino; url?: string; total: number; pc: number; ir: boolean }
type GrupoUso = { titulo: string; campanha?: boolean; itens: ItemUso[]; aviso?: string }
type Dia = { dia: string; total: number; pc: number }

type Ctx = { cid: number | null; mestre: boolean }

function item(ev: string, rot: string, alvo: { view?: Destino; url?: string }): ItemUso {
  return { ev, rot, ...alvo, total: 0, pc: 0, ir: false }
}

function telasDeUso(): GrupoUso[] {
  const { Vm, vmin } = vocabAgora()
  return [
    {
      titulo: t('Dentro de uma {{campanha}}', { campanha: vmin('campanha') }),
      campanha: true,
      itens: [
        item('tela:campanha', Vm('campanha'), { view: 'home' }),
        item('tela:sessoes', Vm('sessoes'), { view: 'sessoes' }),
        item('tela:sessao', t('{{sessao}} aberta', { sessao: Vm('sessao') }), { view: 'sessoes' }),
        item('tela:elenco', t('Elenco'), { view: 'elenco' }),
        item('tela:biblioteca', t('Biblioteca'), { view: 'biblioteca' }),
        item('tela:mesa', t('Visão dos {{jogadores}}', { jogadores: vmin('jogadores') }), { view: 'mesa' }),
        item('tela:mapa', Vm('mapa'), { view: 'mapa' }),
        item('tela:diario', t('Diário'), { view: 'diario' }),
        item('tela:descobertas', t('Descobertas'), { view: 'descobertas' }),
        item('tela:personagem', t('Meu personagem'), { view: 'personagem' }),
        item('tela:consulta', t('Consulta'), { view: 'consulta' }),
      ],
    },
    {
      titulo: t('No app'),
      itens: [
        item('tela:campanhas', t('Lista de {{campanhas}}', { campanhas: vmin('campanhas') }), { view: 'campanhas' }),
        item('tela:descobrir', t('Descobrir {{campanhas}}', { campanhas: vmin('campanhas') }), { view: 'descobrir' }),
        item('tela:configuracoes', t('Configurações'), { view: 'ajustes' }),
        item('tela:administracao', t('Administração'), { view: 'administracao' }),
      ],
    },
    {
      titulo: t('Site'),
      itens: [
        item('site:inicio', t('Início'), { url: doSite('/') }),
        item('site:sobre', t('Sobre'), { url: doSite('/sobre') }),
        item('site:apoie', t('Apoie'), { url: doSite('/sobre#apoie') }),
        item('site:guias', t('Guias'), { url: doSite('/guias/') }),
        item('site:guia', t('Um guia aberto'), { url: doSite('/guias/') }),
        item('site:novidades', t('Novidades'), { url: doSite('/novidades') }),
        item('site:campanhas', t('Campanhas, sem conta'), { url: '/campanhas' }),
        item('site:campanha', t('Página de uma campanha'), { url: '/campanhas' }),
        item('site:privacidade', t('Privacidade'), { url: doSite('/privacidade') }),
        item('site:termos', t('Termos'), { url: doSite('/termos') }),
        item('site:login', t('Entrar'), { url: doSite('/login') }),
      ],
    },
  ]
}

const SEMPRE: ReadonlySet<Destino | undefined> = new Set(['campanhas', 'descobrir', 'ajustes', 'administracao'])

function alcanca(it: ItemUso, c: Ctx): boolean {
  if (it.url || SEMPRE.has(it.view)) return true
  const doJogador: ReadonlySet<string> = TELAS_DO_JOGADOR
  return c.cid !== null && !!it.view && (c.mestre || doJogador.has(it.view))
}

function vaiPara(it: ItemUso, c: Ctx): void {
  if (it.view === 'campanhas') navega({ tela: 'campanhas' })
  else if (it.view === 'descobrir') navega({ tela: 'campanhas', sub: 'descobrir' })
  else if (it.view === 'administracao') navega({ tela: 'administracao', sub: '' })
  else if (it.view === 'ajustes')
    navega(
      c.cid === null
        ? { tela: 'configuracoes', sub: '' }
        : { tela: 'campanha', cid: c.cid, view: 'ajustes', sub: '', extra: '' },
    )
  else if (it.view && c.cid !== null) navega({ tela: 'campanha', cid: c.cid, view: it.view, sub: '', extra: '' })
}

function dias(r: Metricas, n: number): Dia[] {
  const [a = 0, m = 1, dd = 1] = (r.hoje || diaDoUso()).split('-').map(Number)
  const l: Dia[] = []
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(a, m - 1, dd - i))
    const k = d.toISOString().slice(0, 10)
    if (r.desde && k < r.desde) break
    let rot = d.toLocaleDateString(localeAgora(), {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      timeZone: 'UTC',
    })
    if (i === 0) rot = t('Hoje')
    else if (i === 1) rot = t('Ontem')
    l.push({ dia: rot, total: Number(r.porDia?.[k]) || 0, pc: 0 })
  }
  const max = Math.max(1, ...l.map((d) => d.total))
  for (const d of l) d.pc = Math.round((d.total * 100) / max)
  return l
}

function grupos(r: Metricas, c: Ctx): GrupoUso[] {
  const { vmin } = vocabAgora()
  const ev = r.porEvento ?? {}
  const vistos = new Set<string>()
  const gs = telasDeUso()
  for (const g of gs) {
    for (const it of g.itens) {
      vistos.add(it.ev)
      it.total = Number(ev[it.ev]) || 0
      it.ir = alcanca(it, c) && !it.url
    }
  }
  const outros = Object.keys(ev)
    .filter((k) => !vistos.has(k))
    .map((k) => ({ ...item(k, k, {}), total: Number(ev[k]) || 0 }))
  if (outros.length) gs.push({ titulo: t('Outros'), itens: outros })
  const max = Math.max(1, ...gs.flatMap((g) => g.itens.map((it) => it.total)))
  for (const g of gs) {
    const ordem = new Map(g.itens.map((it, i) => [it.ev, i]))
    for (const it of g.itens) it.pc = Math.round((it.total * 100) / max)
    g.itens.sort((a, b) => b.total - a.total || (ordem.get(a.ev) ?? 0) - (ordem.get(b.ev) ?? 0))
    if (g.campanha && g.itens.some((it) => !it.ir)) {
      g.aviso =
        c.cid === null
          ? t('Entre numa {{campanha}} para abrir estas telas daqui.', { campanha: vmin('campanha') })
          : t('As telas só do {{mestre}} abrem daqui numa {{campanha}} que você mestra.', {
              mestre: vmin('mestre'),
              campanha: vmin('campanha'),
            })
    }
  }
  return gs
}

function resumoDoPeriodo(gs: GrupoUso[], todos: Dia[]): { n: string; rot: string; sub: string; nome: boolean }[] {
  const itens = gs.flatMap((g) => g.itens)
  const top = itens.reduce<ItemUso | null>((m, it) => (it.total && (!m || it.total > m.total) ? it : m), null)
  const aberturas = itens.reduce((a, it) => a + it.total, 0)
  const pessoas = todos.reduce((a, d) => a + d.total, 0)
  const vezes = top?.total === 1 ? t('1 vez') : t('{{n}} vezes', { n: top?.total ?? 0 })
  return [
    { n: String(aberturas), rot: t('telas abertas no período'), sub: '', nome: false },
    {
      n: String(Math.round(pessoas / Math.max(1, todos.length))),
      rot: t('pessoas por dia, em média'),
      sub: '',
      nome: false,
    },
    { n: top ? top.rot : '—', rot: t('a mais aberta'), sub: top ? vezes : '', nome: !!top },
  ]
}

function NomeDaTela({ it, c }: Readonly<{ it: ItemUso; c: Ctx }>) {
  if (it.url)
    return (
      <a
        className="usoir"
        href={it.url}
        target="_blank"
        rel="noopener"
        title={t('Abrir {{rot}} numa aba nova', { rot: it.rot })}
      >
        {it.rot}
      </a>
    )
  if (it.ir)
    return (
      <button
        type="button"
        className="usoir"
        data-usoir={it.ev}
        title={t('Ir para {{rot}}', { rot: it.rot })}
        onClick={() => vaiPara(it, c)}
      >
        {it.rot}
      </button>
    )
  return <span className="usonome">{it.rot}</span>
}

export function Uso({ cid, mestre }: Readonly<Ctx>) {
  useVocab()
  const [r, setR] = useState<Metricas | null>(null)
  const [erro, setErro] = useState('')
  const [vez, setVez] = useState(0)

  useEffect(() => {
    api<Metricas>('/api/admin/metricas?dias=30')
      .then((x) => setR(x ?? {}))
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [vez])

  const periodo = r?.dias || 30
  const todos = r ? dias(r, periodo) : []
  const pg = usePaginacao('uso:dias', todos, 10, t('Páginas da contagem por dia'))

  if (erro && !r)
    return (
      <ErroAoCarregar
        texto={t('Não consegui ler a contagem: {{erro}}', { erro })}
        tentar={() => {
          setErro('')
          setVez((v) => v + 1)
        }}
      />
    )
  if (!r) return <CarregandoLista />

  const c: Ctx = { cid, mestre }
  const gs = grupos(r, c)
  const desde = todos.length < periodo && r.desde ? r.desde.slice(8, 10) + '/' + r.desde.slice(5, 7) : ''
  const resumo = resumoDoPeriodo(gs, todos)

  return (
    <>
      <p className="lead" data-monta>
        {t(
          'Contagem anônima dos últimos {{periodo}} dias: conta cada vez que alguém entra numa tela. Recarregar a página não conta, e quem administra fica de fora.',
          { periodo },
        )}
        {desde && <> {t('Contando desde {{desde}}.', { desde })}</>} {t('Clique num nome para abrir a tela.')}
      </p>
      <ul className="sis-kpis" aria-label={t('Resumo do período')} data-monta>
        {resumo.map((x) => (
          <li key={x.rot} className="sis-kpi">
            <span className={x.nome ? 'sis-kn nome' : 'sis-kn'}>{x.n}</span>
            <span className="sis-kr">{x.rot}</span>
            {x.sub && <span className="sis-ks">{x.sub}</span>}
          </li>
        ))}
      </ul>
      <div className="usograde mt-4" data-monta>
        <section aria-labelledby="usoT1">
          <h3 className="flb" id="usoT1">
            {t('Por tela')}
          </h3>
          {gs.map((g) => (
            <div key={g.titulo} className="usogrupo">
              <h4 className="eyebrow usogt">{g.titulo}</h4>
              <ul className="usolista">
                {g.itens.map((it) => (
                  <li key={it.ev} className={it.total ? '' : 'zero'}>
                    <NomeDaTela it={it} c={c} />
                    <span className="usob" aria-hidden="true">
                      <i style={{ width: it.pc + '%' }} />
                    </span>
                    <span className="num">{it.total}</span>
                  </li>
                ))}
              </ul>
              {g.aviso && <p className="sm muted m0">{g.aviso}</p>}
            </div>
          ))}
        </section>
        <section aria-labelledby="usoT2">
          <h3 className="flb" id="usoT2">
            {t('Pessoas por dia')}
          </h3>
          <ul className="usolista">
            {pg.itens.map((d) => (
              <li key={d.dia} className={d.total ? '' : 'zero'}>
                <span className="usonome">{d.dia}</span>
                <span className="usob" aria-hidden="true">
                  <i style={{ width: d.pc + '%' }} />
                </span>
                <span className="num">{d.total}</span>
              </li>
            ))}
          </ul>
          {pg.nav}
        </section>
      </div>
    </>
  )
}
