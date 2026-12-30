import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { t } from '@/shared/i18n/i18n'
import { doSite } from '@/shared/i18n/site'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, avisoAcao, janela } from '@/shared/layers/layers'
import { useVocab, vocabAgora } from '@/shared/state/state'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { CarregandoLista } from '@/shared/ui/loading'
import { capaPublica, rotaDoDescobrir, textoDasVagas, type CampanhaPublica } from './discover-data'
import { desenhaCartaz, type Formato } from './share-card'
import { IconeCompartilhar, IconeDaRede } from './share-icons'
import { enderecoDaRede, nomeDoArquivo, REDES, type Rede } from './share-text'

/* ---------- O QUE SE COMPARTILHA ---------- */

type Compartilhada = { c: CampanhaPublica; url: string }

async function linkDaCampanha(c: CampanhaPublica): Promise<string> {
  if (c.aberta) return location.origin + doSite('/campanha/' + c.id)
  const { token } = await api<{ token: string }>('/api/campanhas/' + c.id + '/link')
  return location.origin + '/?convite=' + encodeURIComponent(token)
}

async function busca(cid: number): Promise<Compartilhada> {
  const c = await api<CampanhaPublica>(rotaDoDescobrir() + '/' + cid)
  return { c, url: await linkDaCampanha(c) }
}

function mensagemPadrao(c: CampanhaPublica): string {
  const { vmin } = vocabAgora()
  if (c.lotada)
    return t('Conheça {{nome}}, uma {{campanha}} no Grimório.', { nome: c.nome, campanha: vmin('campanha') })
  return t('{{nome}} está procurando {{jogadores}}. Veja como é e peça para entrar.', {
    nome: c.nome,
    jogadores: vmin('jogadores'),
  })
}

/* ---------- IMAGEM ---------- */

type Pronta = { arquivo: File; src: string }

function useCartaz({ c, url }: Compartilhada, formato: Formato) {
  const guardadas = useRef(new Map<Formato, Pronta>())
  const [pronta, setPronta] = useState<Pronta | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    let vivo = true
    const ja = guardadas.current.get(formato)
    setPronta(ja ?? null)
    setFalhou(false)
    if (ja) return
    const selos = [c.vagas > 0 ? textoDasVagas(c) : '', c.frequencia].filter(Boolean)
    desenhaCartaz(
      {
        nome: c.nome,
        sistema: c.sistema,
        resumo: c.resumo,
        selos,
        capa: capaPublica(c, false),
        tema: c.tema,
        endereco: c.aberta ? url.replace(/^https?:\/\//, '') : location.host,
      },
      formato,
    )
      .then((b) => {
        if (!vivo) return
        const arquivo = new File([b], nomeDoArquivo(c.nome, formato), { type: b.type })
        const p = { arquivo, src: URL.createObjectURL(b) }
        guardadas.current.set(formato, p)
        setPronta(p)
      })
      .catch(() => {
        if (vivo) setFalhou(true)
      })
    return () => {
      vivo = false
    }
  }, [c, url, formato])
  useEffect(() => {
    const m = guardadas.current
    return () => {
      for (const p of m.values()) URL.revokeObjectURL(p.src)
      m.clear()
    }
  }, [])
  return { pronta, falhou }
}

function Previa({ pronta, falhou, formato }: Readonly<{ pronta: Pronta | null; falhou: boolean; formato: Formato }>) {
  return (
    <div className={'cmpprevia ' + formato} aria-busy={(!pronta && !falhou) || undefined}>
      {pronta && <img src={pronta.src} alt={t('Imagem da campanha para compartilhar')} />}
      {!pronta && !falhou && (
        <output className="cmpesq">
          <span className="sr-only">{t('Desenhando a imagem')}</span>
        </output>
      )}
      {falhou && <p className="muted sm">{t('A imagem não ficou pronta. O link funciona sem ela.')}</p>}
    </div>
  )
}

/* ---------- ENVIO ---------- */

function podeEnviarArquivo(p: Pronta | null): p is Pronta {
  return !!p && !!navigator.canShare?.({ files: [p.arquivo] })
}

function baixa(p: Pronta): void {
  const a = document.createElement('a')
  a.href = p.src
  a.download = p.arquivo.name
  a.click()
}

async function copia(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

function envia(d: ShareData): void {
  navigator.share(d).catch((e: unknown) => {
    if (!(e instanceof DOMException && e.name === 'AbortError'))
      aviso(t('Não deu para abrir as opções do aparelho.'), 'erro')
  })
}

function Redes({ texto, url, pronta }: Readonly<{ texto: string; url: string; pronta: Pronta | null }>) {
  function instagram(): void {
    if (matchMedia('(pointer: coarse)').matches && podeEnviarArquivo(pronta)) {
      void copia(url)
      envia({ files: [pronta.arquivo] })
      aviso(t('Link copiado. No story, cole no adesivo de link.'), 'ok')
      return
    }
    if (pronta) baixa(pronta)
    void copia(url).then((ok) =>
      avisoAcao(
        ok
          ? t('Imagem baixada e link copiado. Agora é só publicar no Instagram.')
          : t('Imagem baixada. Agora é só publicar no Instagram.'),
        t('Abrir o Instagram'),
        () => window.open('https://www.instagram.com/', '_blank', 'noopener'),
        { tipo: 'ok' },
      ),
    )
  }

  function discord(): void {
    void copia([texto, url].filter(Boolean).join('\n')).then((ok) =>
      aviso(
        ok ? t('Mensagem copiada. Cole no canal ou na conversa do Discord.') : t('Não consegui copiar.'),
        ok ? 'ok' : 'aviso',
      ),
    )
  }

  const faz: Partial<Record<Rede, () => void>> = { instagram, discord }
  return (
    <ul className="cmpredes" aria-label={t('Redes')}>
      {REDES.map((r) => (
        <li key={r.id}>
          {faz[r.id] ? (
            <button
              type="button"
              className="btn sec"
              data-rede={r.id}
              disabled={r.id === 'instagram' && !pronta}
              onClick={faz[r.id]}
            >
              <IconeDaRede rede={r.id} />
              {r.nome}
            </button>
          ) : (
            <a
              className="btn sec usoir"
              data-rede={r.id}
              href={enderecoDaRede(r.id, texto, url)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconeDaRede rede={r.id} />
              {r.nome}
              <span className="sr-only">{t('(abre em nova aba)')}</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}

/* ---------- LINK ---------- */

function CampoDoLink({ url, campo }: Readonly<{ url: string; campo: RefObject<HTMLInputElement | null> }>) {
  return (
    <div className="fc">
      <label className="flb" htmlFor="cmpUrl">
        {t('Link')}
      </label>
      <div className="cmplink">
        <input id="cmpUrl" ref={campo} className="inp" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
        <button
          type="button"
          className="btn sec m"
          id="cmpCopia"
          onClick={() =>
            void copia(url).then((ok) => {
              if (ok) return aviso(t('Link copiado'), 'ok')
              campo.current?.focus()
              aviso(t('Não consegui copiar. Selecione o link e copie.'), 'aviso')
            })
          }
        >
          {t('Copiar')}
        </button>
      </div>
    </div>
  )
}

/* ---------- JANELA ---------- */

function Opcoes({ d }: Readonly<{ d: Compartilhada }>) {
  const { vmin } = useVocab()
  const [formato, setFormato] = useState<Formato>('story')
  const [texto, setTexto] = useState(() => mensagemPadrao(d.c))
  const campo = useRef<HTMLInputElement>(null)
  const { pronta, falhou } = useCartaz(d, formato)
  const formatos: [Formato, string][] = useMemo(
    () => [
      ['story', t('Story')],
      ['feed', t('Quadrada')],
    ],
    [],
  )
  const mensagem = texto.trim()
  return (
    <div className="cmpjan">
      <div className="cmpimagem">
        <Previa pronta={pronta} falhou={falhou} formato={formato} />
        <fieldset className="fchips m0">
          <legend className="sr-only">{t('Formato da imagem')}</legend>
          {formatos.map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              className="fchip"
              data-formato={id}
              aria-pressed={formato === id}
              onClick={() => setFormato(id)}
            >
              {rotulo}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="btn fant m"
          id="cmpBaixa"
          disabled={!pronta}
          onClick={() => {
            if (pronta) baixa(pronta)
          }}
        >
          {t('Baixar a imagem')}
        </button>
      </div>
      <div className="cmpopcoes">
        {!d.c.aberta && (
          <p className="muted sm m0">
            {t('Quem abrir o link vê a {{campanha}} e pede para entrar. Você aceita ou recusa cada pedido.', {
              campanha: vmin('campanha'),
            })}
          </p>
        )}
        <div className="fc">
          <label className="flb" htmlFor="cmpTexto">
            {t('Mensagem')}
          </label>
          <textarea
            id="cmpTexto"
            className="inp"
            rows={2}
            maxLength={220}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <Redes texto={mensagem} url={d.url} pronta={pronta} />
        <CampoDoLink url={d.url} campo={campo} />
        {podeEnviarArquivo(pronta) && (
          <div className="linha">
            <button
              type="button"
              className="btn"
              id="cmpEnvia"
              onClick={() =>
                envia({ files: [pronta.arquivo], text: [mensagem, d.url].filter(Boolean).join('\n'), title: d.c.nome })
              }
            >
              {t('Enviar com a imagem')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Corpo({ cid }: Readonly<{ cid: number }>) {
  const [d, setD] = useState<Compartilhada | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    busca(cid)
      .then(setD)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [cid])
  useEffect(carrega, [carrega])
  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!d) return <CarregandoLista linhas={4} rotulo={t('Carregando a campanha')} />
  return <Opcoes d={d} />
}

export function abreCompartilhar(cid: number, origem?: Element | null): void {
  janela(t('Compartilhar a {{campanha}}', { campanha: vocabAgora().vmin('campanha') }), () => <Corpo cid={cid} />, {
    origem,
    classe: 'cmpsheet',
  })
}

export function BotaoCompartilhar({
  cid,
  id,
  classe = 'btn sec m',
}: Readonly<{ cid: number; id?: string; classe?: string }>) {
  return (
    <button type="button" className={classe} id={id} onClick={(e) => abreCompartilhar(cid, e.currentTarget)}>
      <IconeCompartilhar />
      {t('Compartilhar')}
    </button>
  )
}
