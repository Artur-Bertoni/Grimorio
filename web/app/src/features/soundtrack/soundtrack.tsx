import { compara } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { abrirArquivos } from '@/features/library/open-book'
import {
  carregaCatalogo,
  categoriasDaTrilha,
  corDaCategoria,
  SEM_CATEGORIA,
  useBiblioteca,
  type FaixaCatalogo,
} from '@/shared/state/catalog'
import { IconeParar, IconeTocar } from '@/shared/ui/icons'
import {
  alternaLoop,
  alternaParaMesa,
  alternaPausa,
  audioAtual,
  mudaVolume,
  nomeDoMundo,
  parar,
  tocar,
  tocarMundo,
  usePlayer,
  vaiPara,
} from './player'
import { useGuia } from '@/shared/state/guide'
import { useApp, useVocab } from '@/shared/state/state'
import { janela } from '@/shared/layers/layers'

/* ---------- POSICAO ---------- */

function tempo(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m + ':' + String(r).padStart(2, '0')
}

function Posicao({ tocando }: Readonly<{ tocando: boolean }>) {
  const [t, setT] = useState({ atual: 0, total: 0 })
  const [arrasto, setArrasto] = useState<number | null>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const iv = setInterval(() => {
      const a = audioAtual()
      setT(a && Number.isFinite(a.duration) ? { atual: a.currentTime, total: a.duration } : { atual: 0, total: 0 })
    }, 250)
    return () => clearInterval(iv)
  }, [])

  const pct = arrasto ?? (t.total ? (t.atual / t.total) * 100 : 0)
  return (
    <div className={'seek' + (tocando ? ' toca' : '')}>
      <span className="tm" id="plT">
        {tempo(t.atual)}
      </span>
      <input
        ref={campo}
        type="range"
        id="plSeek"
        min="0"
        max="100"
        step="0.1"
        value={pct}
        aria-label={traduz('Posição')}
        aria-valuetext={traduz('{{tempo}} de {{tempo2}}', { tempo: tempo(t.atual), tempo2: tempo(t.total) })}
        style={{ '--pct': pct + '%' } as CSSProperties}
        onChange={(e) => setArrasto(Number(e.target.value))}
        onPointerUp={() => {
          if (arrasto !== null) {
            vaiPara(arrasto / 100)
            setArrasto(null)
          }
        }}
        onKeyUp={() => {
          if (arrasto !== null) {
            vaiPara(arrasto / 100)
            setArrasto(null)
          }
        }}
        onBlur={() => {
          if (arrasto !== null) {
            vaiPara(arrasto / 100)
            setArrasto(null)
          }
        }}
      />
      <span className="tm" id="plD">
        {tempo(t.total)}
      </span>
    </div>
  )
}

/* ---------- JANELA ---------- */

type Categoria = { nome: string; cor: string; faixas: FaixaCatalogo[] }

function porCategoria(lista: FaixaCatalogo[]): Categoria[] {
  const grupos = new Map<string, FaixaCatalogo[]>()
  for (const f of lista) {
    const c = f.cat || SEM_CATEGORIA()
    grupos.set(c, [...(grupos.get(c) ?? []), f])
  }
  const ordem = categoriasDaTrilha().map((c) => c.id)
  for (const c of grupos.keys()) if (!ordem.includes(c)) ordem.push(c)
  return ordem
    .map((c) => ({
      nome: c,
      cor: corDaCategoria(c),
      faixas: [...(grupos.get(c) ?? [])].sort((a, b) => compara(a.nome, b.nome)),
    }))
    .filter((c) => c.faixas.length > 0)
}

function Trilha({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = useVocab()
  const cid = useApp((e) => e.cid)
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const carregado = useBiblioteca((e) => e.carregado)
  const faixas = useBiblioteca((e) => e.listaFaixas)
  useGuia((e) => e.guia?.trilhaCategorias)
  const { nome, tocando, vol, loop, base, daMesa, paraMesa } = usePlayer((e) => e)

  useEffect(() => {
    if (cid !== null) carregaCatalogo(cid).catch(() => undefined)
  }, [cid])

  const cats = porCategoria(faixas)
  const tem = faixas.length > 0

  return (
    <>
      {carregado && !tem && mestre && (
        <div className="libbox">
          <p>{traduz('Nenhuma faixa enviada ainda.')}</p>
          {mestre ? (
            <button
              type="button"
              className="btn"
              id="libConn"
              onClick={() => {
                fechar()
                abrirArquivos('trilha')
              }}
            >
              {traduz('Enviar a trilha sonora')}
            </button>
          ) : (
            <p className="sm muted">{traduz('O {{mestre}} ainda não enviou a trilha.', { mestre: vmin('mestre') })}</p>
          )}
        </div>
      )}
      <div className={'nowbox' + (tem || !carregado || !mestre ? '' : ' mt-3')}>
        <div className="nowtitle" id="plNow">
          {nome || traduz('Nada tocando')}
        </div>
        <div className="ctrls">
          <button
            type="button"
            className="pbtn main"
            id="plPlay"
            aria-label={tocando ? traduz('Pausar') : traduz('Tocar')}
            title={tocando ? traduz('Pausar') : traduz('Tocar')}
            onClick={alternaPausa}
          >
            <IconeTocar tocando={tocando} />
          </button>
          <button
            type="button"
            className="pbtn"
            id="plStop"
            aria-label={traduz('Parar')}
            title={traduz('Parar')}
            onClick={parar}
          >
            <IconeParar />
          </button>
          {base ? (
            <span className="muted sm" id="plSemFim">
              {traduz('Sem fim · muda com o tema')}
            </span>
          ) : (
            <Posicao tocando={tocando} />
          )}
        </div>
        <div className="ctrls">
          <div className="volrow">
            <span>{traduz('Volume')}</span>
            <input
              type="range"
              id="plVol"
              min="0"
              max="100"
              value={Math.round(vol * 100)}
              aria-label={traduz('Volume')}
              style={{ '--pct': Math.round(vol * 100) + '%' } as CSSProperties}
              onChange={(e) => mudaVolume(Number(e.target.value) / 100)}
            />
          </div>
          {!base && !daMesa && (
            <button type="button" className="chip btn" id="plLoop" aria-pressed={loop} onClick={alternaLoop}>
              {loop ? traduz('Repetir ligado') : traduz('Repetir desligado')}
            </button>
          )}
          <span className="muted sm">{traduz('Troca suave de 1,8 s')}</span>
        </div>
        {mestre && (
          <div className="ctrls">
            <label className="sw">
              <input type="checkbox" role="switch" id="plMesa" checked={paraMesa} onChange={alternaParaMesa} />
              <span>{traduz('Tocar para a {{mesa}}', { mesa: vmin('mesa') })}</span>
            </label>
            <span className="muted sm">
              {paraMesa ? traduz('Todos ouvem o que você tocar.') : traduz('Só você ouve.')}
            </span>
          </div>
        )}
        {daMesa && (
          <p className="muted sm" id="plDaMesa">
            {traduz('Quem escolhe a faixa é o {{mestre}}. O volume é só seu.', { mestre: vmin('mestre') })}
          </p>
        )}
      </div>
      <div className="catgrid mt-4">
        <div className="catblk mundo">
          <b>{frase(traduz('<1/>Do mundo'), [() => <i aria-hidden="true" />])}</b>
          <div className="tracks">
            <button
              type="button"
              className={'trk' + (base ? ' on' : '')}
              data-trk="mundo"
              aria-pressed={base}
              onClick={() => {
                tocarMundo().catch(() => undefined)
              }}
            >
              <span className="eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>{nomeDoMundo()}</span>
            </button>
          </div>
          <p className="muted sm">{traduz('Toca por padrão e muda com o tema.')}</p>
        </div>
        {cats.map((c) => (
          <div key={c.nome} className="catblk" style={{ '--cor': c.cor } as CSSProperties}>
            <b>
              <i aria-hidden="true" />
              {c.nome} <span className="muted">({c.faixas.length})</span>
            </b>
            <div className="tracks">
              {c.faixas.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={'trk' + (f.nome === nome ? ' on' : '')}
                  data-trk={f.nome}
                  aria-pressed={f.nome === nome}
                  onClick={() => {
                    tocar(f.nome).catch(() => undefined)
                  }}
                >
                  <span className="eq" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>{f.nome}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function abrirTrilha(o: { origem?: Element | null; voltar?: () => void } = {}): void {
  janela(traduz('Trilha sonora'), (fechar) => <Trilha fechar={fechar} />, {
    larga: true,
    origem: o.origem,
    voltar: o.voltar,
  })
}
