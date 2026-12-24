import { menuImersao, ROTULO_INTENSIDADE } from '@/immersion/moments'
import { intensidadeAgora, useNivel } from '@/motion/level'
import { motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react'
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
  IconeRolagens,
  IconeTocar,
  IconeTrilha,
} from '@/shared/ui/icons'
import { alternaPausa, alternaRepetir, parar, usePlayer } from '@/features/soundtrack/player'
import { useAtalho } from '@/shared/lib/shortcuts'
import { useApp, useVocab } from '@/shared/state/state'
import { ESTREITA, NOTEBOOK, useMedia } from '@/shared/lib/viewport'
import { abrirDados, alternaPainelRolagens, useRolagensAbertas } from '@/features/dice/dice-window'
import { menu } from '@/shared/layers/layers'
import { mola } from '@/motion/tokens'
import { navega, useRota } from '@/shared/navigation/navigation'
import { abaDaRota, abasDaCampanha, type Aba, type Rota } from '@/shared/navigation/routes'
import { SalvoStatus } from './SaveStatus'
import { contaDoSino, useSocial } from '@/features/social/social-state'
import { abrePainelSocial } from '@/features/social/social-panel'

const CABEM = 4
const CABEM_NO_NOTEBOOK = 7

function limiteDeAbas(total: number, estreita: boolean, notebook: boolean): number {
  if (estreita) return CABEM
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
  const { Vm } = useVocab()
  const abas = useMemo(() => abasDaCampanha(papel, Vm), [papel, Vm])
  const atual = abaDaRota(rota, abas)
  const estreita = useMedia(ESTREITA)
  const notebook = useMedia(NOTEBOOK)
  const limite = limiteDeAbas(abas.length, estreita, notebook)
  const sobram = abas.length > limite + 1
  const atualSobra = sobram && atual >= limite

  function abreMais(e: MouseEvent<HTMLButtonElement>): void {
    const resto = abas.slice(limite)
    menu(
      e.currentTarget,
      'Mais seções',
      resto.map((a) => ({ valor: a.id, rotulo: a.rotulo })),
      (v) => {
        const a = resto.find((x) => x.id === v)
        if (a) navega(rotaDaAba(cid, a))
      },
      { alinha: 'direita' },
    )
  }

  return (
    <nav className="tabs" aria-label="Seções da campanha">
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
          <span className="tabrot">{a.rotulo}</span>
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
          <span className="tabrot">Mais</span>
          {atualSobra && <Traco />}
        </button>
      )}
    </nav>
  )
}

function AbasDoSite() {
  const rota = useRota()
  return (
    <nav className="abas-site" aria-label="Site">
      <a href="/inicio">Início</a>
      <a
        href="#/campanhas"
        aria-current={rota.tela === 'campanhas' ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault()
          navega({ tela: 'campanhas' })
        }}
      >
        Campanhas
      </a>
      <a href="/guias/">Guias</a>
      <a href="/novidades">Novidades</a>
      <a href="/sobre">Sobre</a>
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
  const { nome, tocando, loop, base } = usePlayer((e) => e)
  if (!nome) return null
  return (
    <fieldset className="nowbar" id="nowbar" aria-label="Trilha tocando">
      <span className="nbdot" aria-hidden="true" />
      <button
        type="button"
        className="nbname"
        id="nbName"
        title={nome + ' · abrir a trilha sonora'}
        onClick={(e) => abreTrilha(e.currentTarget)}
      >
        <span className="nbtx">{nome}</span>
      </button>
      <button
        type="button"
        className="nbb"
        id="nbPlay"
        title={tocando ? 'Pausar' : 'Retomar'}
        aria-label={tocando ? 'Pausar' : 'Retomar'}
        onClick={alternaPausa}
      >
        <IconeTocar tocando={tocando} />
      </button>
      <button type="button" className="nbb" id="nbStop" title="Parar" aria-label="Parar" onClick={parar}>
        <IconeParar />
      </button>
      {!base && (
        <button
          type="button"
          className={'nbb' + (loop ? '' : ' off')}
          id="nbLoop"
          title={loop ? 'Repetir a faixa: ligado' : 'Repetir a faixa: desligado'}
          aria-label="Repetir a faixa"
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
  const rotulo = 'Amigos' + (n ? ', ' + n + (n === 1 ? ' novidade' : ' novidades') : '')
  return (
    <button
      type="button"
      className="ibtn"
      id="btnAmigos"
      aria-label={rotulo}
      aria-haspopup="dialog"
      title="Amigos"
      onClick={(e) => abrePainelSocial(e.currentTarget)}
    >
      <IconeAmigos />
      <span className="lbl">Amigos</span>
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
  const { painel } = useRolagensAbertas()
  const mestre = useApp((e) => e.papel === 'MESTRE')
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
  useAtalho({ tecla: 'k', ctrl: true, quando: () => dentro, faz: () => abreBusca() })
  useAtalho({ tecla: '/', quando: () => dentro, faz: () => abreBusca() })

  function abreMaisAcoes(e: MouseEvent<HTMLButtonElement>): void {
    const itens = [
      { valor: 'trilha', rotulo: 'Trilha sonora', dica: tocando ? 'tocando' : undefined },
      { valor: 'dados', rotulo: 'Rolar dados' },
      { valor: 'rolagens', rotulo: 'Painel de rolagens', dica: painel ? 'aberto' : undefined },
      { valor: 'imersao', rotulo: 'Imersão', dica: ROTULO_INTENSIDADE[intensidadeAgora()] },
      { valor: 'ajustes', rotulo: 'Configurações' },
    ]
    menu(e.currentTarget, 'Mais ações', itens, (v) => {
      if (v === 'trilha') abreTrilha()
      else if (v === 'dados') abrirDados()
      else if (v === 'rolagens') alternaPainelRolagens()
      else if (v === 'imersao') menuImersao(e.currentTarget)
      else navega(rotaDosAjustes(rota))
    })
  }

  return (
    <header className="top" ref={topo}>
      <div className="topin">
        <a className="brand" id="brandHome" href="/inicio" title="Página inicial">
          <Logo className="sigil" />
          <span className="brtx" aria-hidden="true">
            <b id="brandNome">
              Grim<i>ório</i>
            </b>
          </span>
          <span className="sr-only">Grimório, página inicial</span>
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
                aria-label="Buscar"
                title="Buscar (tecla /)"
                onClick={(e) => abreBusca(e.currentTarget)}
              >
                <IconeBusca />
                <span className="lbl">Buscar</span>
                <span className="kbd" aria-hidden="true">
                  /
                </span>
              </button>
              {mestre && (
                <button
                  type="button"
                  className={'ibtn' + (tocando ? ' live' : '')}
                  id="btnTrilha"
                  aria-label="Trilha sonora"
                  title="Trilha sonora"
                  onClick={(e) => abreTrilha(e.currentTarget)}
                >
                  <IconeTrilha />
                  <span className="lbl">Trilha</span>
                </button>
              )}
              <button
                type="button"
                className="ibtn"
                id="btnDados"
                aria-label="Rolar dados"
                title="Rolar dados"
                onClick={(e) => abrirDados({ origem: e.currentTarget })}
              >
                <IconeDados />
                <span className="lbl">Dados</span>
              </button>
              <button
                type="button"
                className={'ibtn' + (painel ? ' on' : '')}
                id="btnRol"
                aria-label="Painel de rolagens"
                aria-pressed={painel}
                title="Painel de rolagens da mesa"
                onClick={() => alternaPainelRolagens()}
              >
                <IconeRolagens />
                <span className="lbl">Rolagens</span>
              </button>
            </>
          )}
          <BotaoAmigos />
          <button
            type="button"
            className="ibtn"
            id="btnAjustes"
            aria-label="Configurações"
            title="Configurações"
            onClick={() => navega(rotaDosAjustes(rota))}
          >
            <IconeEngrenagem />
            <span className="lbl">Configurações</span>
          </button>
          {dentro && (
            <button
              type="button"
              className="ibtn ico"
              id="btnMais"
              aria-label="Mais ações"
              aria-haspopup="menu"
              aria-expanded="false"
              title="Mais"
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
