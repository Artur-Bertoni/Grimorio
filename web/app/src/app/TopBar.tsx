import { doSite } from '@/shared/i18n/site'
import { frase } from '@/shared/i18n/phrase'
import { menuImersao, ROTULO_INTENSIDADE } from '@/immersion/moments'
import { MarcaNova } from '@/shared/ui/new-mark'
import { intensidadeAgora, useNivel } from '@/motion/level'
import { motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react'
import { useParte, usePartesDesligadas } from '@/shared/state/parts'
import { Logo } from '@/shared/ui/Logo'
import {
  IconeAba,
  IconeAmigos,
  IconeBusca,
  IconeDados,
  IconeEngrenagem,
  IconeMais,
  IconeParar,
  IconeRepetir,
  IconeTocar,
  IconeTrilha,
} from '@/shared/ui/icons'
import { alternaPausa, alternaRepetir, parar, usePlayer } from '@/features/soundtrack/player'
import { useAtalho } from '@/shared/lib/shortcuts'
import { useApp, useVocab } from '@/shared/state/state'
import { ESTREITA, NOTEBOOK, useMedia } from '@/shared/lib/viewport'
import { abrirDados } from '@/features/dice/dice-window'
import { menu } from '@/shared/layers/layers'
import { mola } from '@/motion/tokens'
import { navega, useRota } from '@/shared/navigation/navigation'
import {
  abaDaRota,
  abasDaCampanha,
  semPartes,
  abasNoCelular,
  formatarRota,
  rotaDeConfiguracoes,
  type Aba,
  type Rota,
} from '@/shared/navigation/routes'
import { enderecoDoLogin } from '@/shared/layers/login-invite'
import { idiomaAgora, NOMES_DOS_IDIOMAS, t } from '@/shared/i18n/i18n'
import { SalvoStatus } from './SaveStatus'
import { BotaoIdioma, menuDeIdiomas } from './LanguageButton'
import { contaDoSino, rotuloDosAmigos, useSocial } from '@/features/social/social-state'
import { abrePainelSocial } from '@/features/social/social-panel'

const CABEM = 4
const CABEM_DO_JOGADOR = 3
const CABEM_NO_NOTEBOOK = 7

function limiteDeAbas(total: number, estreita: boolean, notebook: boolean, mestre: boolean): number {
  if (estreita) return mestre ? CABEM : CABEM_DO_JOGADOR
  if (notebook) return CABEM_NO_NOTEBOOK
  return total
}

function rotaDaAba(cid: number, a: Aba): Rota {
  return { tela: 'campanha', cid, view: a.view, sub: a.sub, extra: '' }
}

function Traco() {
  const nivel = useNivel()
  return <motion.i layoutId="traco-aba" className="tabtraco" aria-hidden="true" transition={mola(nivel, 'firme')} />
}

function AbasDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const rota = useRota()
  const papel = useApp((e) => e.papel)
  const { Vm, vmin } = useVocab()
  const estreita = useMedia(ESTREITA)
  const notebook = useMedia(NOTEBOOK)
  const partesOff = usePartesDesligadas()
  const abas = useMemo(() => {
    const todas = semPartes(abasDaCampanha(papel, Vm, vmin), partesOff)
    return estreita ? abasNoCelular(todas, papel) : todas
  }, [papel, Vm, vmin, estreita, partesOff])
  const atual = abaDaRota(rota, abas)
  const limite = limiteDeAbas(abas.length, estreita, notebook, papel === 'MESTRE')
  const sobram = abas.length > limite + 1
  const atualSobra = sobram && atual >= limite

  function abreMais(e: MouseEvent<HTMLButtonElement>): void {
    const resto = abas.slice(limite)
    menu(
      e.currentTarget,
      t('Mais seções'),
      resto.map((a) => ({ valor: a.id, rotulo: a.rotulo })),
      (v) => {
        const a = resto.find((x) => x.id === v)
        if (a) navega(rotaDaAba(cid, a))
      },
      { alinha: 'direita' },
    )
  }

  return (
    <nav className="tabs" aria-label={t('Seções da campanha')}>
      {abas.map((a, i) => (
        <button
          key={a.id}
          type="button"
          className={'tab' + (sobram && i >= limite ? ' sobra' : '')}
          data-aba={a.id}
          aria-current={i === atual ? 'page' : undefined}
          onClick={() => navega(rotaDaAba(cid, a))}
        >
          <span className="tabico" aria-hidden="true">
            <IconeAba nome={a.icone} />
          </span>
          <span className="tabrot">
            {a.curto ? (
              <>
                <span className="tablongo">{a.rotulo}</span>
                <span className="tabcurto">{a.curto}</span>
              </>
            ) : (
              a.rotulo
            )}
          </span>
          <MarcaNova chave={'c:' + a.id} />
          {i === atual && !atualSobra && <Traco />}
        </button>
      ))}
      {sobram && (
        <button
          type="button"
          className="tab tabmais"
          aria-haspopup="menu"
          aria-expanded="false"
          aria-current={atualSobra ? 'page' : undefined}
          onClick={abreMais}
        >
          <span className="tabico" aria-hidden="true">
            <IconeAba nome="mais" />
          </span>
          <span className="tabrot">{t('Mais')}</span>
          {atualSobra && <Traco />}
        </button>
      )}
    </nav>
  )
}

function AbasDoSite() {
  const rota = useRota()
  return (
    <nav className="abas-site" aria-label={t('Site')}>
      <a href={doSite('/')}>
        {t('Início')}
        <MarcaNova chave="site:/inicio" />
      </a>
      <a
        href="#/campanhas"
        aria-current={rota.tela === 'campanhas' ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault()
          navega({ tela: 'campanhas' })
        }}
      >
        {t('Campanhas')}
        <MarcaNova chave="campanhas" />
      </a>
      <a href={doSite('/guias/')}>
        {t('Guias')}
        <MarcaNova chave="site:/guias" />
      </a>
      <a href={doSite('/novidades')}>
        {t('Novidades')}
        <MarcaNova chave="site:/novidades" />
      </a>
      <a href={doSite('/sobre')}>
        {t('Sobre')}
        <MarcaNova chave="site:/sobre" />
      </a>
    </nav>
  )
}

function abreBusca(origem?: Element | null): void {
  import('@/features/library/search-window').then((m) => m.abrirBusca(origem)).catch(() => undefined)
}

function abreTrilha(origem?: Element | null): void {
  import('@/features/soundtrack/soundtrack').then((m) => m.abrirTrilha({ origem })).catch(() => undefined)
}

function Tocando() {
  const { nome, tocando, loop, base, daMesa } = usePlayer((e) => e)
  if (!nome) return null
  return (
    <fieldset className={daMesa ? 'nowbar damesa' : 'nowbar'} id="nowbar" aria-label={t('Trilha tocando')}>
      <span className="nbdot" aria-hidden="true" />
      <button
        type="button"
        className="nbname"
        id="nbName"
        title={t('{{nome}} · abrir a trilha sonora', { nome })}
        onClick={(e) => abreTrilha(e.currentTarget)}
      >
        <span className="nbtx">{nome}</span>
      </button>
      <button
        type="button"
        className="nbb"
        id="nbPlay"
        title={tocando ? t('Pausar') : t('Retomar')}
        aria-label={tocando ? t('Pausar') : t('Retomar')}
        onClick={alternaPausa}
      >
        <IconeTocar tocando={tocando} />
      </button>
      <button type="button" className="nbb" id="nbStop" title={t('Parar')} aria-label={t('Parar')} onClick={parar}>
        <IconeParar />
      </button>
      {!base && !daMesa && (
        <button
          type="button"
          className={'nbb' + (loop ? '' : ' off')}
          id="nbLoop"
          title={loop ? t('Repetir a faixa: ligado') : t('Repetir a faixa: desligado')}
          aria-label={t('Repetir a faixa')}
          aria-pressed={loop}
          onClick={alternaRepetir}
        >
          <IconeRepetir />
        </button>
      )}
    </fieldset>
  )
}

function BotaoAmigos() {
  const n = useSocial(contaDoSino)
  const rotulo = rotuloDosAmigos(n)
  return (
    <button
      type="button"
      className="ibtn"
      id="btnAmigos"
      aria-label={rotulo}
      aria-haspopup="dialog"
      title={t('Amigos')}
      onClick={(e) => abrePainelSocial(e.currentTarget)}
    >
      <IconeAmigos />
      <span className="lbl">{t('Amigos')}</span>
      {n > 0 && (
        <span className="ibadge" aria-hidden="true">
          {n > 9 ? '9+' : n}
        </span>
      )}
    </button>
  )
}

function rotaDosAjustes(rota: Rota): Rota {
  return rota.tela === 'campanha'
    ? { tela: 'campanha', cid: rota.cid, view: 'ajustes', sub: '', extra: '' }
    : { tela: 'configuracoes', sub: '' }
}

export function Topo() {
  const rota = useRota()
  const dentro = rota.tela === 'campanha'
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const admin = useApp((e) => !!e.eu?.admin)
  const visitante = useApp((e) => e.visitante)
  const tocando = usePlayer((e) => !!e.nome)
  const topo = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const h = topo.current
    if (!h) return
    const mede = () => document.documentElement.style.setProperty('--hh', (h.offsetHeight || 56) + 'px')
    mede()
    const ro = new ResizeObserver(mede)
    ro.observe(h)
    return () => ro.disconnect()
  }, [])
  useAtalho({ tecla: 'k', ctrl: true, faz: () => abreBusca() })
  useAtalho({ tecla: '/', faz: () => abreBusca() })

  const comTrilha = useParte('trilha')

  function abreMaisAcoes(e: MouseEvent<HTMLButtonElement>): void {
    const itens: { valor: string; rotulo: string; dica?: string }[] = [
      { valor: 'trilha', rotulo: t('Trilha sonora'), dica: tocando ? t('Tocando') : undefined },
      { valor: 'dados', rotulo: t('Dados e rolagens') },
      { valor: 'imersao', rotulo: t('Imersão'), dica: ROTULO_INTENSIDADE[intensidadeAgora()] },
      { valor: 'idioma', rotulo: t('Idioma'), dica: NOMES_DOS_IDIOMAS[idiomaAgora()] },
      { valor: 'ajustes', rotulo: t('Configurações') },
    ]
    if (!comTrilha) itens.shift()
    if (admin) itens.push({ valor: 'administracao', rotulo: t('Administração') })
    const ancora = e.currentTarget
    menu(ancora, t('Mais ações'), itens, (v) => {
      if (v === 'administracao') navega(rotaDeConfiguracoes(rota.tela === 'campanha' ? rota.cid : null, 'visao-geral'))
      else if (v === 'trilha') abreTrilha()
      else if (v === 'dados') abrirDados()
      else if (v === 'imersao') menuImersao(ancora)
      else if (v === 'idioma') menuDeIdiomas(ancora)
      else navega(rotaDosAjustes(rota))
    })
  }

  return (
    <header className="top" ref={topo}>
      <div className="topin">
        <a className="brand" id="brandHome" href={doSite('/')} title={t('Página inicial')}>
          <Logo className="sigil" />
          <span className="brtx" aria-hidden="true">
            <b id="brandNome">{frase(t('Grim<1>ório</1>'), [(x) => <i>{x}</i>])}</b>
          </span>
          <span className="sr-only">{t('Grimório, página inicial')}</span>
        </a>
        {dentro ? <AbasDaCampanha cid={rota.cid} /> : <AbasDoSite />}
        <div className="acts">
          {dentro && <Tocando />}
          <SalvoStatus />
          {dentro && (
            <>
              <button
                type="button"
                className="ibtn"
                id="btnBusca"
                aria-label={t('Buscar')}
                title={t('Buscar (tecla /)')}
                onClick={(e) => abreBusca(e.currentTarget)}
              >
                <IconeBusca />
                <span className="lbl">{t('Buscar')}</span>
                <span className="kbd" aria-hidden="true">
                  /
                </span>
              </button>
              {mestre && comTrilha && (
                <button
                  type="button"
                  className={'ibtn' + (tocando ? ' live' : '')}
                  id="btnTrilha"
                  aria-label={t('Trilha sonora')}
                  title={t('Trilha sonora')}
                  onClick={(e) => abreTrilha(e.currentTarget)}
                >
                  <IconeTrilha />
                </button>
              )}
              <button
                type="button"
                className="ibtn"
                id="btnDados"
                aria-label={t('Dados e rolagens')}
                aria-haspopup="dialog"
                title={t('Dados e rolagens')}
                onClick={(e) => abrirDados({ origem: e.currentTarget })}
              >
                <IconeDados />
                <span className="lbl">{t('Dados')}</span>
              </button>
            </>
          )}
          {!visitante && <BotaoAmigos />}
          <BotaoIdioma />
          <button
            type="button"
            className="ibtn"
            id="btnAjustes"
            aria-label={t('Configurações')}
            title={t('Configurações')}
            onClick={() => navega(rotaDosAjustes(rota))}
          >
            <IconeEngrenagem />
            <span className="lbl">{t('Configurações')}</span>
            <MarcaNova chave="configuracoes" />
          </button>
          {visitante && (
            <a className="btn sec entrar" href={enderecoDoLogin(formatarRota(rota))}>
              {t('Entrar')}
            </a>
          )}
          {dentro && (
            <button
              type="button"
              className="ibtn ico"
              id="btnMais"
              aria-label={t('Mais ações')}
              aria-haspopup="menu"
              aria-expanded="false"
              title={t('Mais')}
              onClick={abreMaisAcoes}
            >
              <IconeMais />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
