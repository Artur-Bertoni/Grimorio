import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { anunciar, aviso } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { useLoja } from '@/shared/state/store'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { IconeFechar } from '@/shared/ui/icons'
import { useNivel } from '@/motion/level'
import { desloca, DUR, transicao } from '@/motion/tokens'
import { som } from '@/motion/sounds'
import { lojaTour } from '@/tour/state'
import { mostraQuandoLivre, respondeNaEntrada, soltaAVez } from '@/shared/layers/notice-queue'
import { abrePerfil } from './profile-window'
import { aceitaAmizade, desfazAmizade, ouvePendencias } from './social-state'

/* ---------- AVISOS DE PEDIDOS ---------- */

type PedidoVisto = { id: number; campanhaId: number; campanha: string; usuario: Pessoa; mensagem: string }
type Decidido = { id: number; campanhaId: number; campanha: string; aceito: boolean }
type Pendencias = { pedidos: PedidoVisto[]; decididos: Decidido[]; amizades: Pessoa[] }

type Cartao = { mostra?: boolean } & (
  | { k: string; tipo: 'pedido'; x: PedidoVisto }
  | { k: string; tipo: 'amizade'; x: Pessoa & { nota?: string } }
  | { k: string; tipo: 'decidido'; x: Decidido }
)

const ESPERA_AO_ABRIR = 1500

function rotuloDoCartao(c: Cartao): string {
  if (c.tipo === 'pedido') return 'Pedido de ' + c.x.usuario.nome + ' para ' + c.x.campanha
  if (c.tipo === 'amizade') return 'Pedido de amizade de ' + c.x.nome
  return 'Resposta de ' + c.x.campanha
}
const NO_MAXIMO = 4

let buscando = false
let poeDeMostra: ((c: Cartao) => void) | null = null

export function mostraPendencia(tipo: 'pedido' | 'amizade' | 'decidido'): void {
  const quem: Pessoa = { id: 0, nome: 'Aria Vento-Norte', login: 'aria' }
  const k = 'mostra-' + tipo + '-' + Date.now()
  if (tipo === 'pedido')
    poeDeMostra?.({
      k,
      mostra: true,
      tipo,
      x: {
        id: 0,
        campanhaId: 0,
        campanha: 'A Cripta Esquecida',
        usuario: quem,
        mensagem: 'Jogo há dois anos, adoro investigação.',
      },
    })
  else if (tipo === 'amizade') poeDeMostra?.({ k, mostra: true, tipo, x: quem })
  else
    poeDeMostra?.({ k, mostra: true, tipo, x: { id: 0, campanhaId: 0, campanha: 'A Cripta Esquecida', aceito: true } })
}

function marcaVistas(p: Pendencias): void {
  api('/api/eu/pendencias/vistas', {
    method: 'POST',
    body: {
      pedidos: p.pedidos.map((x) => x.id),
      decididos: p.decididos.map((x) => x.id),
      amizades: p.amizades.map((x) => x.id),
    },
  }).catch(() => undefined)
}

async function busca(): Promise<{ l: Cartao[]; marca: () => void }> {
  if (buscando) return { l: [], marca: () => undefined }
  buscando = true
  try {
    const p = await api<Pendencias>('/api/eu/pendencias')
    const l: Cartao[] = [
      ...p.pedidos.map((x): Cartao => ({ k: 'p' + x.id, tipo: 'pedido', x })),
      ...p.amizades.map((x): Cartao => ({ k: 'a' + x.id, tipo: 'amizade', x })),
      ...p.decididos.map((x): Cartao => ({ k: 'd' + x.id, tipo: 'decidido', x })),
    ]
    return { l, marca: () => marcaVistas(p) }
  } finally {
    buscando = false
  }
}

function decide(x: PedidoVisto, aceitar: boolean): Promise<void> {
  return api('/api/campanhas/' + x.campanhaId + '/pedidos/' + x.id + (aceitar ? '/aceitar' : '/recusar'), {
    method: 'POST',
  })
    .then(() => {
      aviso(aceitar ? x.usuario.nome + ' entrou em ' + x.campanha : 'Pedido recusado', 'ok')
      return recarregaSessao()
    })
    .then(() => undefined)
    .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
}

function Conteudo({ c, tira }: Readonly<{ c: Cartao; tira: () => void }>) {
  if (c.mostra) return <ConteudoDeMostra c={c} tira={tira} />
  if (c.tipo === 'pedido') {
    const x = c.x
    return (
      <>
        <button
          type="button"
          className="pdfoto"
          aria-label={'Perfil de ' + x.usuario.nome}
          onClick={(e) => abrePerfil(x.usuario.id, e.currentTarget)}
        >
          <Avatar p={x.usuario} />
        </button>
        <span className="nvtx">
          <b>
            {x.usuario.nome} quer entrar em {x.campanha}
          </b>
          {x.mensagem && <span className="pdmsg">“{x.mensagem}”</span>}
          <span className="linha">
            <button type="button" className="btn m" onClick={() => void decide(x, true).then(tira)}>
              Aceitar
            </button>
            <button type="button" className="btn fant m" onClick={() => void decide(x, false).then(tira)}>
              Recusar
            </button>
          </span>
        </span>
      </>
    )
  }
  if (c.tipo === 'amizade') {
    const x = c.x
    return (
      <>
        <button
          type="button"
          className="pdfoto"
          aria-label={'Perfil de ' + x.nome}
          onClick={(e) => abrePerfil(x.id, e.currentTarget)}
        >
          <Avatar p={x} />
        </button>
        <span className="nvtx">
          <b>{x.nome} quer ser seu amigo</b>
          {x.nota && <span className="sclnotatxt">{'“' + x.nota + '”'}</span>}
          <span className="linha">
            <button type="button" className="btn m" onClick={() => void aceitaAmizade(x.id).then(tira)}>
              Aceitar
            </button>
            <button
              type="button"
              className="btn fant m"
              onClick={() => void desfazAmizade(x.id, 'Pedido recusado').then(tira)}
            >
              Recusar
            </button>
          </span>
        </span>
      </>
    )
  }
  const x = c.x
  return (
    <span className="nvtx">
      <b>{x.aceito ? 'Você entrou em ' + x.campanha : 'O pedido para ' + x.campanha + ' não foi aceito'}</b>
      {x.aceito && (
        <span className="linha">
          <button
            type="button"
            className="btn m"
            onClick={() => {
              tira()
              navega({ tela: 'campanha', cid: x.campanhaId, view: 'diario', sub: '', extra: '' })
            }}
          >
            Abrir a campanha
          </button>
        </span>
      )}
    </span>
  )
}

function tituloDeMostra(c: Cartao): string {
  if (c.tipo === 'pedido') return c.x.usuario.nome + ' quer entrar em ' + c.x.campanha
  if (c.tipo === 'amizade') return c.x.nome + ' quer ser seu amigo'
  return 'Você entrou em ' + c.x.campanha
}

function ConteudoDeMostra({ c, tira }: Readonly<{ c: Cartao; tira: () => void }>) {
  const titulo = tituloDeMostra(c)
  return (
    <>
      {c.tipo !== 'decidido' && (
        <span className="pdfoto">
          <Avatar p={c.tipo === 'pedido' ? c.x.usuario : c.x} />
        </span>
      )}
      <span className="nvtx">
        <b>{titulo}</b>
        {c.tipo === 'pedido' && <span className="pdmsg">“{c.x.mensagem}”</span>}
        <span className="linha">
          <button type="button" className="btn m" onClick={tira}>
            {c.tipo === 'decidido' ? 'Abrir a campanha' : 'Aceitar'}
          </button>
          {c.tipo !== 'decidido' && (
            <button type="button" className="btn fant m" onClick={tira}>
              Recusar
            </button>
          )}
        </span>
      </span>
    </>
  )
}

function juntaCartoes(novos: Cartao[], l: Cartao[]): Cartao[] {
  const ja = new Set(l.map((x) => x.k))
  return [...novos.filter((n) => !ja.has(n.k)), ...l].slice(0, NO_MAXIMO)
}

export function AvisosDePedidos() {
  const nivel = useNivel()
  const uid = useApp((e) => e.eu?.id)
  const pronto = useApp((e) => e.fase === 'pronto')
  const guiaAberto = useLoja(lojaTour, (e) => !!e.aberto)
  const [cartoes, setCartoes] = useState<Cartao[]>([])
  const [vez, setVez] = useState(0)

  useEffect(() => ouvePendencias(() => setVez((v) => v + 1)), [])
  useEffect(() => {
    poeDeMostra = (c) => {
      som('pedido')
      setCartoes((l) => [c, ...l].slice(0, NO_MAXIMO))
    }
    return () => {
      poeDeMostra = null
    }
  }, [])

  useEffect(() => {
    if (!uid || !pronto || guiaAberto) return undefined
    const t = setTimeout(
      () => {
        busca()
          .then(({ l: novos, marca }) => {
            const poe = () => {
              marca()
              som('pedido')
              anunciar(novos.length === 1 ? 'Você tem um aviso novo' : 'Você tem ' + novos.length + ' avisos novos')
              setCartoes((l) => juntaCartoes(novos, l))
            }
            if (!vez) respondeNaEntrada(uid, 'pedidos', novos.length ? poe : null)
            else if (novos.length) mostraQuandoLivre(uid, 'pedidos', poe)
          })
          .catch(() => {
            if (!vez) respondeNaEntrada(uid, 'pedidos', null)
          })
      },
      vez ? 300 : ESPERA_AO_ABRIR,
    )
    return () => clearTimeout(t)
  }, [uid, pronto, guiaAberto, vez])

  const vazio = cartoes.length === 0
  useEffect(() => {
    if (vazio) soltaAVez('pedidos')
  }, [vazio])

  const tira = (k: string) => setCartoes((l) => l.filter((x) => x.k !== k))

  return (
    <div className="pdavisos">
      <AnimatePresence initial={false}>
        {cartoes.map((c) => (
          <motion.aside
            key={c.k}
            layout
            className="novaviso pdaviso"
            aria-label={rotuloDoCartao(c)}
            data-pendencia={c.tipo}
            initial={{ opacity: 0, ...desloca(nivel, { x: 24 }) }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, ...desloca(nivel, { x: 24 }), transition: transicao(nivel, DUR.curta) }}
            transition={transicao(nivel, DUR.tela)}
          >
            <div className="pdcorpo">
              <Conteudo c={c} tira={() => tira(c.k)} />
            </div>
            <button
              type="button"
              className="btn fant m ico"
              aria-label="Fechar o aviso"
              title="Fechar"
              onClick={() => tira(c.k)}
            >
              <IconeFechar />
            </button>
          </motion.aside>
        ))}
      </AnimatePresence>
    </div>
  )
}
