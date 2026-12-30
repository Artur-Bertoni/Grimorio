import { doSite } from '@/shared/i18n/site'
import { Carregando } from '@/shared/ui/loading'
import { chaveDeNovidade, lembraCampanha } from '@/shared/navigation/go-to'
import { marcaVisto, piscaNovidade } from '@/shared/lib/news-marks'
import { PalcoDeEventos } from '@/immersion/EventStage'
import { PreviaDoTema } from '@/theme/theme-preview'
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Cabeca } from '@/shared/ui/page'
import { ligaAoVivo } from '@/shared/state/live'
import { entraNaCampanha, saiDaCampanha, useApp, useVocab, type Papel } from '@/shared/state/state'
import { useIdioma, t as traduz } from '@/shared/i18n/i18n'
import { ESTREITA, useMedia } from '@/shared/lib/viewport'
import { Rolagens } from '@/features/dice/dice-window'
import { Camadas } from '@/shared/layers/LayerHost'
import { Momentos } from '@/immersion/moment-effects'
import { AvisoDeNovidades } from '@/shared/layers/news-notice'
import { NovoAceiteDosTermos } from '@/shared/layers/terms-notice'
import { AvisoDaAgenda } from '@/features/schedule/ScheduleNotice'
import { t } from '@/shared/i18n/i18n'
import { aplicaPartesNovas, ligaParte, nomeDaParte, parteDaTela, usePartesDesligadas } from '@/shared/state/parts'
import { AvisosDePedidos } from '@/features/social/PendingNotice'
import { AvisoDeInstalar } from '@/features/install/InstallNotice'
import { AvisoDeConquistas } from '@/features/social/achievement-notice'
import { ligaConta } from '@/features/social/social-state'
import { registraServico } from '@/features/social/push'
import { Despertar } from '@/shared/layers/wakeup'
import { aviso, lojaCamadas } from '@/shared/layers/layers'
import { enderecoDoLogin } from '@/shared/layers/login-invite'
import { abreMundos, mundosVistos } from '@/immersion/visitor-worlds'
import { focar } from '@/shared/layers/focus'
import { fechaEdicao } from '@/shared/edit/inline'
import { Campanhas } from '@/features/campaigns/CampaignList'
import { TelaPendente } from '@/features/campaigns/PendingScreen'
import { temaAtivo, trocarTema } from '@/theme/apply'
import { Guias } from '@/tour/Tour'
import { useTema } from '@/theme/preference'
import { navega, useNav } from '@/shared/navigation/navigation'
import { Troca } from '@/shared/ui/stage'
import {
  abaDaRota,
  abasDaCampanha,
  semPartes,
  atualizaRota,
  abasNoCelular,
  chaveDaTela,
  comparaRotas,
  ehTelaDoJogador,
  formatarRota,
  normalizaRota,
  type Aba,
  type Direcao,
  type Rota,
} from '@/shared/navigation/routes'
import { preCarregaTelas, preguicosa } from './lazy'
import { Topo } from './TopBar'

const TelaCampanha = preguicosa(async () => ({
  default: (await import('@/features/campaigns/CampaignHome')).TelaCampanha,
}))
const TelaElenco = preguicosa(async () => ({ default: (await import('@/features/cast/Cast')).TelaElenco }))
const TelaBiblioteca = preguicosa(async () => ({
  default: (await import('@/features/library/Library')).TelaBiblioteca,
}))
const Configuracoes = preguicosa(async () => ({
  default: (await import('@/features/settings/Settings')).Configuracoes,
}))
const TelaSessoes = preguicosa(async () => ({ default: (await import('@/features/sessions/Sessions')).TelaSessoes }))
const TelaMesa = preguicosa(async () => ({ default: (await import('@/features/table/Table')).TelaMesa }))
const TelaDoJogador = preguicosa(async () => ({ default: (await import('@/features/table/Table')).TelaDoJogador }))
const TelaSessao = preguicosa(async () => ({ default: (await import('@/features/sessions/Session')).TelaSessao }))
const TelaMapa = preguicosa(async () => ({ default: (await import('@/features/map/Map')).TelaMapa }))

const NENHUMA: Direcao = { tipo: 'nenhuma' }

type RotaCampanha = Extract<Rota, { tela: 'campanha' }>

function telaDoMestre(r: RotaCampanha): ReactNode {
  switch (r.view) {
    case 'home':
      return <TelaCampanha cid={r.cid} />
    case 'sessoes':
      return <TelaSessoes cid={r.cid} />
    case 'sessao':
      return <TelaSessao cid={r.cid} sub={r.sub} extra={r.extra} />
    case 'elenco':
      return <TelaElenco cid={r.cid} sub={r.sub} />
    case 'biblioteca':
      return <TelaBiblioteca cid={r.cid} sub={r.sub} />
    default:
      return null
  }
}

function telaDaCampanha(r: Rota, papel: Papel | null): ReactNode {
  if (!papel || r.tela !== 'campanha') return null
  if (r.view === 'mapa') return <TelaMapa cid={r.cid} sub={r.sub} />
  if (papel !== 'MESTRE')
    return ehTelaDoJogador(r.view) ? <TelaDoJogador cid={r.cid} view={r.view} sub={r.sub} /> : null
  if (r.view === 'mesa') return <TelaMesa cid={r.cid} sub={r.sub} />
  return telaDoMestre(r)
}

function TelaDeErro({ texto }: Readonly<{ texto: string }>) {
  return (
    <>
      <Cabeca eyebrow={traduz('Grimório')} titulo={traduz('Não deu para abrir')} />
      <p className="lead">{texto || traduz('Algo deu errado.')}</p>
      <div className="linha">
        <button type="button" className="btn" onClick={() => location.reload()}>
          {traduz('Tentar de novo')}
        </button>
      </div>
    </>
  )
}

class Guarda extends Component<{ children: ReactNode }, { erro: string }> {
  override state = { erro: '' }

  static getDerivedStateFromError(e: unknown): { erro: string } {
    return { erro: e instanceof Error ? e.message : '' }
  }

  override render(): ReactNode {
    return this.state.erro ? <TelaDeErro texto={this.state.erro} /> : this.props.children
  }
}

/* ---------- GESTO DE TROCAR DE ABA ---------- */

function rolaDeLado(el: HTMLElement | null, ate: HTMLElement): boolean {
  for (let n = el; n && n !== ate; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1) {
      const ox = getComputedStyle(n).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
    }
  }
  return false
}

const SEM_GESTO = 'input,textarea,select,canvas,video,[contenteditable],[data-sem-gesto]'

function useDeslize(ativo: boolean, troca: (sinal: 1 | -1) => void): void {
  useEffect(() => {
    const view = document.getElementById('view')
    if (!ativo || !view) return
    let ini: { x: number; y: number; t: number } | null = null
    const comeca = (e: TouchEvent) => {
      ini = null
      const t = e.touches[0]
      if (e.touches.length !== 1 || !t) return
      if (t.clientX < 24 || t.clientX > innerWidth - 24) return
      const alvo = e.target as HTMLElement
      if (alvo.closest(SEM_GESTO) || rolaDeLado(alvo, view)) return
      ini = { x: t.clientX, y: t.clientY, t: Date.now() }
    }
    const termina = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      if (!ini || !t) return
      const dx = t.clientX - ini.x
      const dy = t.clientY - ini.y
      const rapido = Date.now() - ini.t < 600
      ini = null
      if (!rapido || Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.8) return
      if (getSelection()?.toString()) return
      troca(dx < 0 ? 1 : -1)
    }
    const cancela = () => {
      ini = null
    }
    view.addEventListener('touchstart', comeca, { passive: true })
    view.addEventListener('touchend', termina, { passive: true })
    view.addEventListener('touchcancel', cancela, { passive: true })
    return () => {
      view.removeEventListener('touchstart', comeca)
      view.removeEventListener('touchend', termina)
      view.removeEventListener('touchcancel', cancela)
    }
  }, [ativo, troca])
}

/* ---------- APP ---------- */

function tituloDaTela(r: Rota, abas: Aba[], sessao: string): string {
  if (r.tela === 'campanhas') return r.sub === 'descobrir' ? traduz('Descobrir') : traduz('Suas campanhas')
  if (r.tela === 'configuracoes' || r.tela === 'administracao' || r.view === 'ajustes') return traduz('Configurações')
  if (r.view === 'sessao') return sessao
  return abas[abaDaRota(r, abas)]?.rotulo ?? ''
}

function rolaPara(y: number): void {
  scrollTo({ top: y, behavior: 'instant' })
  if (Math.abs(scrollY - y) > 2) requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' }))
}

const SUPORTE: Rota = { tela: 'configuracoes', sub: 'suporte' }

function Rodape() {
  const visitante = useApp((e) => e.visitante)
  return (
    <footer className="rodape" id="rodape">
      <nav className="rdlinks" aria-label={traduz('Rodapé')}>
        {!visitante && (
          <a
            href={formatarRota(SUPORTE)}
            onClick={(e) => {
              e.preventDefault()
              navega(SUPORTE)
            }}
          >
            {traduz('Suporte')}
          </a>
        )}
        <a href={doSite('/guias/')} target="_blank" rel="noopener">
          {traduz('Guias')}
        </a>
        <a href={doSite('/sobre')} target="_blank" rel="noopener">
          {traduz('Sobre')}
        </a>
        <a href={doSite('/novidades')} target="_blank" rel="noopener">
          {traduz('Novidades')}
        </a>
        <a href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
          {traduz('Apoie o Grimório')}
        </a>
        <a href={doSite('/privacidade')} target="_blank" rel="noopener">
          {traduz('Privacidade')}
        </a>
        <a href={doSite('/termos')} target="_blank" rel="noopener">
          {traduz('Termos de uso')}
        </a>
      </nav>
    </footer>
  )
}

/* ---------- SEM CONTA ---------- */

const SO_COM_CONTA: ReadonlySet<Rota['tela']> = new Set(['campanha', 'administracao'])
const ESPERA_DOS_MUNDOS = 1500

function useVisitante(rota: Rota): void {
  const visitante = useApp((e) => e.visitante)
  useEffect(() => {
    if (visitante && SO_COM_CONTA.has(rota.tela)) location.replace(enderecoDoLogin(formatarRota(rota)))
  }, [visitante, rota])
  useEffect(() => {
    if (!visitante || rota.tela !== 'campanhas' || mundosVistos()) return undefined
    const t = setTimeout(() => {
      if (!mundosVistos() && !lojaCamadas.get().lista.length) abreMundos()
    }, ESPERA_DOS_MUNDOS)
    return () => clearTimeout(t)
  }, [visitante, rota.tela])
}

function Aplicativo() {
  const nav = useNav()
  const fase = useApp((e) => e.fase)
  const erro = useApp((e) => e.erro)
  const cid = useApp((e) => e.cid)
  const mesa = useApp((e) => e.mesa)
  const campanhas = useApp((e) => e.campanhas)
  const uid = useApp((e) => e.eu?.id ?? null)
  const { previa, n: versaoTema } = useTema()
  const { V, Vm, vmin } = useVocab()
  const estreita = useMedia(ESTREITA)

  const rota = nav.rota
  useVisitante(rota)
  const visitante = useApp((e) => e.visitante)
  const daRota = rota.tela === 'campanha' ? campanhas.find((c) => c.id === rota.cid) : undefined
  const papel = daRota?.papel ?? null
  const efetiva = useMemo(() => normalizaRota(atualizaRota(rota), papel), [rota, papel])
  const partesOff = usePartesDesligadas()
  const abas = useMemo(() => {
    if (efetiva.tela !== 'campanha') return []
    const todas = semPartes(abasDaCampanha(papel, Vm, vmin), partesOff)
    return estreita ? abasNoCelular(todas, papel) : todas
  }, [efetiva.tela, papel, Vm, vmin, estreita, partesOff])
  const chave = fase === 'erro' ? 'erro' : chaveDaTela(efetiva)

  const [palco, setPalco] = useState({ chave, rota: efetiva, dir: NENHUMA })
  if (palco.chave !== chave) setPalco({ chave, rota: efetiva, dir: comparaRotas(palco.rota, efetiva, abas) })

  useEffect(() => {
    if (formatarRota(efetiva) !== formatarRota(rota)) navega(efetiva, { substitui: true })
  }, [efetiva, rota])

  useEffect(() => {
    if (fase !== 'pronto') return
    lembraCampanha(efetiva)
    piscaNovidade(marcaVisto(chaveDeNovidade(efetiva)))
  }, [fase, efetiva])

  useEffect(() => {
    if (fase !== 'pronto') return
    if (visitante) return
    if (rota.tela !== 'campanha') {
      if (cid !== null) saiDaCampanha()
      return
    }
    if (cid === rota.cid) return
    entraNaCampanha(rota.cid)
      .then((ok) => {
        if (ok) return
        aviso(traduz('Essa campanha não está na sua lista.'), 'aviso')
        navega({ tela: 'campanhas' }, { substitui: true })
      })
      .catch(() => undefined)
  }, [fase, visitante, rota, cid])

  const temMesa = useApp((e) => !!e.mesaBruta)
  useEffect(() => {
    if (cid === null || !temMesa || efetiva.tela !== 'campanha' || efetiva.cid !== cid) return
    aplicaPartesNovas(cid)
    const parte = parteDaTela(efetiva.view)
    if (parte && ligaParte(parte))
      aviso(
        t('{{parte}}: ligada nesta {{campanha}}', { parte: nomeDaParte(parte, vmin), campanha: vmin('campanha') }),
        'ok',
      )
  }, [cid, temMesa, efetiva, vmin])

  useEffect(() => {
    if (cid === null) return
    return ligaAoVivo(cid)
  }, [cid])

  useEffect(() => {
    if (fase !== 'pronto' || uid === null) return
    registraServico().catch(() => undefined)
    return ligaConta(uid)
  }, [fase, uid])

  useEffect(() => {
    if (fase === 'pronto' && !visitante) preCarregaTelas()
  }, [fase, visitante])

  useEffect(() => {
    if (cid !== null && mesa === null) return
    trocarTema(previa ?? temaAtivo(cid, mesa?.tema ?? ''), cid === null)
  }, [cid, mesa, previa, versaoTema])

  useLayoutEffect(() => {
    if (nav.alvoY !== null) rolaPara(nav.alvoY)
  }, [nav.n, nav.alvoY])

  const primeira = useRef(true)
  useLayoutEffect(() => {
    fechaEdicao(false)
    if (primeira.current) {
      primeira.current = false
      return
    }
    queueMicrotask(() => {
      if (document.querySelector('#layer .ov')) return
      focar(document.querySelector('#view .tela:not([aria-hidden]) h1'))
    })
  }, [palco.chave])

  const dentro = efetiva.tela === 'campanha'
  useEffect(() => {
    const b = document.body.classList
    b.toggle('fora', !dentro)
    b.toggle('comabas', dentro)
    b.toggle('jogador', papel === 'JOGADOR')
  }, [dentro, papel])

  const titulo = tituloDaTela(efetiva, abas, V('sessao'))
  useEffect(() => {
    document.title = [titulo, daRota?.nome, traduz('Grimório')].filter(Boolean).join(' · ')
  }, [titulo, daRota?.nome])

  const trocaDeAba = useCallback(
    (sinal: 1 | -1) => {
      if (efetiva.tela !== 'campanha') return
      const alvo = abas[abaDaRota(efetiva, abas) + sinal]
      if (alvo) navega({ tela: 'campanha', cid: efetiva.cid, view: alvo.view, sub: alvo.sub, extra: '' })
    },
    [efetiva, abas],
  )
  useDeslize(dentro && estreita, trocaDeAba)

  function conteudo(): ReactNode {
    if (fase === 'erro') return <TelaDeErro texto={erro} />
    if (efetiva.tela === 'campanhas') return <Campanhas />
    if (efetiva.tela === 'configuracoes' || efetiva.tela === 'administracao' || efetiva.view === 'ajustes')
      return <Configuracoes rota={efetiva} />
    return (
      telaDaCampanha(efetiva, papel) ?? <TelaPendente eyebrow={daRota?.nome ?? traduz('Grimório')} titulo={titulo} />
    )
  }

  return (
    <>
      <div id="fundo">
        <a
          className="pular"
          href="#view"
          onClick={(e) => {
            e.preventDefault()
            focar(document.getElementById('view'))
          }}
        >
          {traduz('Pular para o conteúdo')}
        </a>
        <div className="atmo" aria-hidden="true">
          <i className="luz" />
          <i className="nev" />
          <i className="po" />
          <i className="po b" />
          <i className="marca" />
          <i className="marca f" />
          <i className="grao" />
        </div>
        <Topo />
        <main id="view" tabIndex={-1}>
          <Troca chave={palco.chave} dir={palco.dir}>
            <Guarda>
              <Suspense fallback={<Carregando />}>{conteudo()}</Suspense>
            </Guarda>
          </Troca>
        </main>
        {!dentro && <Rodape />}
        <Rolagens />
      </div>
      <Camadas />
      <Despertar />
      <NovoAceiteDosTermos />
      <AvisoDeNovidades />
      <AvisosDePedidos />
      <AvisoDaAgenda />
      <AvisoDeInstalar />
      <AvisoDeConquistas />
      <Momentos />
      <PreviaDoTema />
      <PalcoDeEventos />
      <Guias />
      <div className="sr-only" id="anuncio" role="status" aria-live="polite" />
      <div className="sr-only" id="alerta" role="alert" />
    </>
  )
}

export function App() {
  return <Aplicativo key={useIdioma()} />
}
