import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { aviso, janela } from '@/shared/layers/layers'
import { aparelho, instalaAgora, navegador, useInstalar, type Aparelho, type Navegador } from './install'

/* ---------- PASSOS POR APARELHO ---------- */

type Passos = { intro?: string; passos: string[] }

function passosNoComputador(n: Navegador): Passos {
  if (n === 'safari')
    return { passos: [t('No menu *Arquivo*, escolha *Adicionar ao Dock*.'), t('Confirme em *Adicionar*.')] }
  if (n === 'firefox')
    return {
      intro: t('O Firefox no computador não instala sites.'),
      passos: [
        t('Abra o Grimório no Chrome ou no Edge.'),
        t('Clique no ícone de instalar, no fim da barra de endereço.'),
      ],
    }
  return {
    passos: [
      t('Clique no ícone de instalar, no fim da barra de endereço (um monitor com uma seta).'),
      t(
        'Sem o ícone, abra o menu do navegador (⋮ ou …) e procure *Instalar o Grimório* ou *Aplicativos › Instalar este site*.',
      ),
    ],
  }
}

function passosNoAndroid(n: Navegador): Passos {
  if (n === 'firefox')
    return { passos: [t('Abra o menu do navegador (⋮).'), t('Toque em *Instalar* ou *Adicionar à tela inicial*.')] }
  return { passos: [t('Abra o menu do navegador (⋮).'), t('Toque em *Instalar app* ou *Adicionar à tela inicial*.')] }
}

const PASSOS_NO_IPHONE: Passos = {
  get passos() {
    return [
      t('Toque em *Compartilhar* (o quadrado com a seta para cima), na barra do navegador.'),
      t('Escolha *Adicionar à Tela de Início*. Se não aparecer, role a lista até o fim.'),
      t('Toque em *Adicionar*.'),
    ]
  },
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
      <h3 id="insCel">{t('No celular')}</h3>
      <div className="inscel">
        {!semQr && (
          <img
            className="insqr"
            src="/api/publico/qr-do-site"
            alt={t('Código QR do endereço {{host}}', { host })}
            width={128}
            height={128}
            onError={() => setSemQr(true)}
          />
        )}
        <div>
          <p className="sm">
            {semQr
              ? frase(t('Abra <1>{{host}}</1> no navegador dele.', { host }), [(x) => <b>{x}</b>])
              : frase(
                  t('Aponte a câmera do celular para o código, ou abra <1>{{host}}</1> no navegador dele.', { host }),
                  [(x) => <b>{x}</b>],
                )}
          </p>
          <p className="sm muted">
            {frase(
              t(
                'No Android, toque em <1>Instalar</1> quando o navegador oferecer, ou no menu (⋮) › <2>Instalar app</2>. No iPhone, <3>Compartilhar</3> › <4>Adicionar à Tela de Início</4>.',
              ),
              [(x) => <i>{x}</i>, (x) => <i>{x}</i>, (x) => <i>{x}</i>, (x) => <i>{x}</i>],
            )}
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
        aviso(t('Pronto: o Grimório está instalado.'), 'ok')
        fechar()
      }
    } finally {
      setInstalando(false)
    }
  }

  return (
    <div className="instalar">
      <p className="lead sm">
        {t('Instalado, o Grimório abre direto da tela inicial ou da barra de tarefas, numa janela só dele.')}
      </p>
      <section className="insparte" aria-labelledby="insAqui">
        <h3 id="insAqui">{a === 'computador' ? t('Neste computador') : t('Neste celular')}</h3>
        {instalado && <p className="sm">{t('O Grimório já está instalado aqui.')}</p>}
        {!instalado && pedido && (
          <div className="addrow">
            <button type="button" className="btn" id="instAgora" disabled={instalando} onClick={() => void instala()}>
              {t('Instalar agora')}
            </button>
          </div>
        )}
        {!instalado && !pedido && <ListaDePassos p={passosDeInstalar(a, n)} />}
      </section>
      {a === 'computador' ? (
        <NoCelular />
      ) : (
        <section className="insparte" aria-labelledby="insPc">
          <h3 id="insPc">{t('No computador')}</h3>
          <p className="sm muted">
            {frase(
              t(
                'Abra <1>{{host}}</1> no Chrome ou no Edge e clique no ícone de instalar, no fim da barra de endereço.',
                { host: globalThis.location?.host },
              ),
              [(x) => <b>{x}</b>],
            )}
          </p>
        </section>
      )}
    </div>
  )
}

export function abreInstalar(origem?: Element | null): void {
  janela(t('Instalar o Grimório'), (fechar) => <Corpo fechar={fechar} />, { origem, classe: 'insjan' })
}
