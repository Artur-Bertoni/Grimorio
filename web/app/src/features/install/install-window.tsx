import { useState } from 'react'
import { aviso, janela } from '@/shared/layers/layers'
import { aparelho, instalaAgora, navegador, useInstalar, type Aparelho, type Navegador } from './install'

/* ---------- PASSOS POR APARELHO ---------- */

type Passos = { intro?: string; passos: string[] }

function passosNoComputador(n: Navegador): Passos {
  if (n === 'safari') return { passos: ['No menu *Arquivo*, escolha *Adicionar ao Dock*.', 'Confirme em *Adicionar*.'] }
  if (n === 'firefox')
    return {
      intro: 'O Firefox no computador não instala sites.',
      passos: ['Abra o Grimório no Chrome ou no Edge.', 'Clique no ícone de instalar, no fim da barra de endereço.'],
    }
  return {
    passos: [
      'Clique no ícone de instalar, no fim da barra de endereço (um monitor com uma seta).',
      'Sem o ícone, abra o menu do navegador (⋮ ou …) e procure *Instalar o Grimório* ou *Aplicativos › Instalar este site*.',
    ],
  }
}

function passosNoAndroid(n: Navegador): Passos {
  if (n === 'firefox')
    return { passos: ['Abra o menu do navegador (⋮).', 'Toque em *Instalar* ou *Adicionar à tela inicial*.'] }
  return { passos: ['Abra o menu do navegador (⋮).', 'Toque em *Instalar app* ou *Adicionar à tela inicial*.'] }
}

const PASSOS_NO_IPHONE: Passos = {
  passos: [
    'Toque em *Compartilhar* (o quadrado com a seta para cima), na barra do navegador.',
    'Escolha *Adicionar à Tela de Início*. Se não aparecer, role a lista até o fim.',
    'Toque em *Adicionar*.',
  ],
}

export function passosDeInstalar(a: Aparelho, n: Navegador): Passos {
  if (a === 'iphone') return PASSOS_NO_IPHONE
  if (a === 'android') return passosNoAndroid(n)
  return passosNoComputador(n)
}

/* ---------- TEXTO COM ITÁLICO ---------- */

function ComNomes({ texto }: Readonly<{ texto: string }>) {
  const partes = texto.split('*')
  return <>{partes.map((p, i) => (i % 2 ? <i key={String(i)}>{p}</i> : p))}</> // NOSONAR
}

function ListaDePassos({ p }: Readonly<{ p: Passos }>) {
  return (
    <>
      {p.intro && <p className="sm">{p.intro}</p>}
      <ol className="inspassos">
        {p.passos.map((x) => (
          <li key={x}>
            <ComNomes texto={x} />
          </li>
        ))}
      </ol>
    </>
  )
}

/* ---------- NO CELULAR ---------- */

function NoCelular() {
  const [semQr, setSemQr] = useState(false)
  const host = globalThis.location?.host ?? ''
  return (
    <section className="insparte" aria-labelledby="insCel">
      <h3 id="insCel">No celular</h3>
      <div className="inscel">
        {!semQr && (
          <img
            className="insqr"
            src="/api/publico/qr-do-site"
            alt={'Código QR do endereço ' + host}
            width={128}
            height={128}
            onError={() => setSemQr(true)}
          />
        )}
        <div>
          <p className="sm">
            {semQr ? 'Abra ' : 'Aponte a câmera do celular para o código, ou abra '}
            <b>{host}</b> no navegador dele.
          </p>
          <p className="sm muted">
            No Android, toque em <i>Instalar</i> quando o navegador oferecer, ou no menu (⋮) › <i>Instalar app</i>. No
            iPhone, <i>Compartilhar</i> › <i>Adicionar à Tela de Início</i>.
          </p>
        </div>
      </div>
    </section>
  )
}

/* ---------- A JANELA ---------- */

function Corpo({ fechar }: Readonly<{ fechar: () => void }>) {
  const { pedido, instalado } = useInstalar()
  const a = aparelho()
  const n = navegador()
  const [instalando, setInstalando] = useState(false)

  async function instala(): Promise<void> {
    setInstalando(true)
    try {
      const r = await instalaAgora()
      if (r === 'aceito') {
        aviso('Pronto: o Grimório está instalado.', 'ok')
        fechar()
      }
    } finally {
      setInstalando(false)
    }
  }

  return (
    <div className="instalar">
      <p className="lead sm">
        Instalado, o Grimório abre direto da tela inicial ou da barra de tarefas, numa janela só dele.
      </p>
      <section className="insparte" aria-labelledby="insAqui">
        <h3 id="insAqui">{a === 'computador' ? 'Neste computador' : 'Neste celular'}</h3>
        {instalado && <p className="sm">O Grimório já está instalado aqui.</p>}
        {!instalado && pedido && (
          <div className="addrow">
            <button type="button" className="btn" id="instAgora" disabled={instalando} onClick={() => void instala()}>
              Instalar agora
            </button>
          </div>
        )}
        {!instalado && !pedido && <ListaDePassos p={passosDeInstalar(a, n)} />}
      </section>
      {a === 'computador' ? (
        <NoCelular />
      ) : (
        <section className="insparte" aria-labelledby="insPc">
          <h3 id="insPc">No computador</h3>
          <p className="sm muted">
            Abra <b>{globalThis.location?.host}</b> no Chrome ou no Edge e clique no ícone de instalar, no fim da barra
            de endereço.
          </p>
        </section>
      )}
    </div>
  )
}

export function abreInstalar(origem?: Element | null): void {
  janela('Instalar o Grimório', (fechar) => <Corpo fechar={fechar} />, { origem, classe: 'insjan' })
}
