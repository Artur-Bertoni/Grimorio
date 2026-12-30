import { useState, type ReactNode } from 'react'
import { fmt, formaDaArea, num, VISAO_PADRAO, type Elemento } from './map-geometry'
import {
  barraDoPincel,
  CAMADAS,
  casasDaBarra,
  CLIMAS,
  CORES,
  FOG_MODOS,
  FORMAS_FOG,
  modoDoPainel,
  PAREDES,
  PONTAS,
} from './map-options'
import { t } from '@/shared/i18n/i18n'
import {
  abrir,
  camadaDe,
  camadaNome,
  camadaOculta,
  camadaTrancada,
  desenha,
  ehSel,
  fogModo,
  gm,
  grade,
  MP,
  mudou,
  oculto,
  regras,
  selecionados,
  selecionaIds,
  trancado,
  unidade,
  useMapa,
  visaoPadrao,
} from './map-state'
import { acaoSelecao, alternaPorta, cobreTudo, revelaTudo, salvaRegras, trancaCamada } from './map-actions'
import { IMG } from '@/shared/lib/media'
import { useVocab, vocabAgora } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { editaElemento, editaMapa } from './map-forms'
import { confirmar } from '@/shared/layers/confirm'
import { aviso, janela } from '@/shared/layers/layers'
import { fixaArea } from './engine/input'
import { LAPIS } from '@/shared/edit/inline'

type Props = {
  novoMapa: (origem: Element) => void
  novoToken: (origem: HTMLElement) => void
  centraliza: (e: Elemento) => void
}

const CHAVE_SECOES = 'grim_mapa_abertas'

function secoes(): Record<string, boolean> {
  try {
    return JSON.parse(lerLocal(CHAVE_SECOES) || '{}') as Record<string, boolean>
  } catch {
    return {}
  }
}

function guardaSecao(id: string, aberta: boolean): void {
  const o = secoes()
  if ((o[id] ?? true) === aberta) return
  if (aberta) delete o[id]
  else o[id] = false
  gravarLocal(CHAVE_SECOES, JSON.stringify(o))
}

function Secao({
  id,
  titulo,
  chip,
  form,
  children,
}: Readonly<{ id: string; titulo: ReactNode; chip?: ReactNode; form?: boolean; children: ReactNode }>) {
  const [aberta] = useState(() => secoes()[id] !== false)
  return (
    <details
      className={'mpsec' + (form ? ' form' : '')}
      data-mp-sec={id}
      open={aberta}
      onToggle={(e) => guardaSecao(id, e.currentTarget.open)}
    >
      <summary className="mptit">
        {titulo}
        {chip != null && <span className="chip">{chip}</span>}
      </summary>
      {children}
    </details>
  )
}

function salvaFog(mais: Record<string, unknown>): void {
  salvaRegras(mais).catch(() => undefined)
}

function Lapis({ e, nome }: Readonly<{ e: Elemento; nome: string }>) {
  return (
    <button
      type="button"
      className="edb ico"
      data-mp-ed={e.id}
      title={t('Editar {{nome}}', { nome })}
      aria-label={t('Editar {{nome}}', { nome })}
      onClick={(ev) => editaElemento(e, ev.currentTarget)}
    >
      {LAPIS}
    </button>
  )
}

function ItemSel({
  e,
  nome,
  centraliza,
  img,
  children,
}: Readonly<{ e: Elemento; nome: string; centraliza: (e: Elemento) => void; img?: string; children?: ReactNode }>) {
  const sel = ehSel(e.id)
  return (
    <li className={'mpitem' + (sel ? ' sel' : '')}>
      <button
        type="button"
        className="mpnome"
        data-mp-sel={e.id}
        aria-pressed={sel}
        title={(e.tipo === 'TOKEN' ? t('Centralizar') + ' ' : t('Selecionar') + ' ') + nome}
        onClick={() => {
          selecionaIds([e.id])
          centraliza(e)
          desenha()
          mudou()
        }}
      >
        {img ? (
          <img className="mpava" src={img} alt="" loading="lazy" />
        ) : (
          <span className="mpava" aria-hidden="true" />
        )}
        <span className="cresce">{nome}</span>
      </button>
      {children}
    </li>
  )
}

/* ---------- SECOES ---------- */

function Mapas({ novoMapa }: Readonly<Pick<Props, 'novoMapa'>>) {
  const { Vm, vmin } = useVocab()
  return (
    <Secao id="mapas" titulo={Vm('mapas')} chip={MP.lista.length}>
      <button type="button" className="btn sec m mpnovo" data-mp-novo onClick={(e) => novoMapa(e.currentTarget)}>
        {t('Novo {{mapa}}', { mapa: vmin('mapa') })}
      </button>
      <ul className="mplista">
        {MP.lista.map((m) => (
          <li key={m.id} className={'mpitem' + (m.id === MP.id ? ' aberto' : '')}>
            <button
              type="button"
              className="mpnome"
              data-mp-abre={m.id}
              aria-current={m.id === MP.id ? 'true' : undefined}
              onClick={() => {
                void abrir(m.id)
              }}
            >
              <span className="cresce">{m.nome}</span>
            </button>
            {m.ativo && <span className="chip ok">{t('Ativo')}</span>}
          </li>
        ))}
      </ul>
    </Secao>
  )
}

function Camadas() {
  return (
    <ul className="mplista">
      {CAMADAS.map((c) => {
        const n = MP.els.filter((e) => (e.tipo === 'TOKEN' || e.tipo === 'DESENHO') && camadaDe(e) === c).length
        const oc = camadaOculta(c)
        const tr = camadaTrancada(c)
        const nome = camadaNome(c)
        return (
          <li key={c} className="mpitem mpcam">
            <span className="cresce mpcnome">
              {nome}
              <span className="muted sm"> · {n}</span>
            </span>
            <button
              type="button"
              className={'ibtn' + (oc ? ' on' : '')}
              data-mp-cvis={c}
              aria-pressed={oc}
              title={t('Esconder {{nome}} só para você', { nome })}
              onClick={() => {
                MP.ocultas[c] = !MP.ocultas[c]
                desenha()
                mudou()
              }}
            >
              {oc ? t('Oculta') : t('Visível')}
            </button>
            <button
              type="button"
              className={'ibtn' + (tr ? ' on' : '')}
              data-mp-ctr={c}
              aria-pressed={tr}
              title={t('Trancar {{nome}}: ninguém mexe no que está nela', { nome })}
              onClick={() => trancaCamada(c)}
            >
              {tr ? t('Trancada') : t('Solta')}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Selecao() {
  const sels = selecionados()
  if (!sels.length) return null
  const tudoTrancado = sels.every((e) => e.bloqueado)
  const tudoVisivel = sels.every((e) => e.visivel !== false)
  return (
    <Secao id="sel" titulo={t('Seleção')} chip={sels.length} form>
      <div className="mpacoes">
        <button type="button" className="btn sec m" data-mp-sacao="trancar" onClick={() => acaoSelecao('trancar')}>
          {tudoTrancado ? t('Destrancar') : t('Trancar')}
        </button>
        <button type="button" className="btn sec m" data-mp-sacao="visivel" onClick={() => acaoSelecao('visivel')}>
          {tudoVisivel ? t('Esconder') : t('Mostrar')}
        </button>
        <button
          type="button"
          className="btn sec m"
          data-mp-sacao="frente"
          title={t('Para cima de tudo o que está no mapa (])')}
          onClick={() => acaoSelecao('frente')}
        >
          {t('Para a frente')}
        </button>
        <button
          type="button"
          className="btn sec m"
          data-mp-sacao="tras"
          title={t('Para baixo de tudo o que está no mapa ([)')}
          onClick={() => acaoSelecao('tras')}
        >
          {t('Para trás')}
        </button>
        <button type="button" className="btn dang m" data-mp-sacao="remover" onClick={() => acaoSelecao('remover')}>
          {t('Remover')}
        </button>
      </div>
      <label>
        <span>{t('Camada')}</span>
        <select
          id="mpSelCamada"
          value=""
          onChange={(e) => {
            if (e.target.value) acaoSelecao('camada', e.target.value)
          }}
        >
          <option value="">{t('Mover para…')}</option>
          {CAMADAS.map((c) => (
            <option key={c} value={c}>
              {camadaNome(c)}
            </option>
          ))}
        </select>
      </label>
    </Secao>
  )
}

function EstiloDesenho() {
  const { vmin } = useVocab()
  const e = MP.estilo
  const temArea = !!MP.area && !!formaDaArea(MP.area, grade())
  return (
    <Secao id="des" titulo={t('Estilo do desenho')} form>
      <label>
        <span>{t('Cor')}</span>
        <select
          id="mpDesCor"
          defaultValue={e.cor}
          onChange={(ev) => {
            e.cor = ev.target.value
          }}
        >
          {CORES().map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>{t('Espessura')}</span>
        <input
          id="mpDesEsp"
          type="number"
          min={1}
          max={12}
          defaultValue={e.esp}
          onChange={(ev) => {
            const n = Math.min(12, Math.max(1, Math.round(Number(ev.target.value) || 3)))
            e.esp = n
          }}
        />
      </label>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="mpDesPre"
          defaultChecked={e.preench > 0}
          onChange={(ev) => {
            e.preench = ev.target.checked ? 0.25 : 0
          }}
        />
        <span>{t('Preencher')}</span>
      </label>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="mpDesVis"
          defaultChecked={e.vis}
          onChange={(ev) => {
            e.vis = ev.target.checked
          }}
        />
        <span>{t('Visível para os {{jogadores}}', { jogadores: vmin('jogadores') })}</span>
      </label>
      {temArea && (
        <button type="button" className="btn sec m" data-mp-fixa onClick={fixaArea}>
          {t('Fixar a área no {{mapa}}', { mapa: vmin('mapa') })}
        </button>
      )}
    </Secao>
  )
}

function textoDaNevoa(fog: string, vmin: (k: string) => string): string {
  if (fog === 'nenhum')
    return t('O {{mapa}} aparece inteiro para os {{jogadores}}.', { mapa: vmin('mapa'), jogadores: vmin('jogadores') })
  if (fog === 'manual') return t('Só o que você revelar com áreas e com o pincel.')
  return t('O que os personagens enxergam, mais as áreas que você revelar.')
}

async function esquecerExplorado(): Promise<void> {
  const sim = await confirmar(t('Todos voltam a ver só o que está à vista.'), {
    titulo: t('Esquecer o que foi explorado?'),
    sim: t('Esquecer'),
  })
  if (!sim) return
  const gravou = await salvaRegras({ fogMemoria: true, fogVer: num(regras().fogVer, 0) + 1 }).then(
    () => true,
    () => false,
  )
  if (gravou) aviso(t('Explorado esquecido'), 'ok')
}

function Nevoa() {
  const { vmin } = useVocab()
  const fog = fogModo()
  const r = regras()
  const memoria = !!r.fogMemoria
  return (
    <>
      <label>
        <span>{t('Névoa')}</span>
        <select id="mpFogModo" value={fog} onChange={(e) => salvaFog({ fog: e.target.value })}>
          {FOG_MODOS().map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <p className="muted sm">{textoDaNevoa(fog, vmin)}</p>
      {fog === 'visao' && (
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="mpFogMemoria"
            checked={memoria}
            onChange={(e) => salvaFog({ fogMemoria: e.target.checked })}
          />
          <span>{t('Lembrar o que já foi explorado')}</span>
        </label>
      )}
      {fog === 'visao' && memoria && (
        <div className="mpacoes">
          <button
            type="button"
            className="btn sec m"
            id="mpFogEsquece"
            onClick={() => {
              void esquecerExplorado()
            }}
          >
            {t('Esquecer o explorado')}
          </button>
        </div>
      )}
      {fog === 'visao' && (
        <label>
          <span>{t('Alcance padrão da visão (casas)')}</span>
          <input
            id="mpVisaoPadrao"
            type="number"
            min={1}
            max={100}
            step={0.5}
            defaultValue={visaoPadrao()}
            key={visaoPadrao()}
            onBlur={(e) => {
              const n = Math.min(100, Math.max(1, Number(e.target.value) || VISAO_PADRAO))
              if (n !== visaoPadrao()) salvaFog({ visaoPadrao: n })
            }}
          />
        </label>
      )}
      {fog !== 'nenhum' && (
        <div className="mpacoes">
          <button
            type="button"
            className="btn sec m"
            id="mpFogRevela"
            onClick={() => {
              revelaTudo().catch(() => undefined)
            }}
          >
            {t('Revelar tudo')}
          </button>
          <button
            type="button"
            className="btn sec m"
            id="mpFogCobre"
            onClick={() => {
              cobreTudo().catch(() => undefined)
            }}
          >
            {t('Cobrir tudo')}
          </button>
        </div>
      )}
      <label>
        <span>{t('Clima')}</span>
        <select id="mpClima" value={r.clima || 'nenhum'} onChange={(e) => salvaFog({ clima: e.target.value })}>
          {CLIMAS().map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

function FerramentaDeNevoa() {
  const { vmin } = useVocab()
  const pincel = MP.ferramenta === 'pincel'
  return (
    <Secao id="pincel" titulo={pincel ? t('Pincel de névoa') : t('Nova área de névoa')} form>
      {fogModo() === 'nenhum' && (
        <div className="mpnota">
          <p className="muted sm">{t('A névoa está desligada neste {{mapa}}.', { mapa: vmin('mapa') })}</p>
          <button
            type="button"
            className="btn sec m"
            data-mp-ajustes
            onClick={(e) => abreAjustesDoMapa(e.currentTarget)}
          >
            {t('Ligar nos ajustes')}
          </button>
        </div>
      )}
      <label>
        <span>{pincel ? t('O pincel') : t('A área')}</span>
        <select
          id="mpFogAcao"
          defaultValue={MP.fogRevela ? 'revela' : 'cobre'}
          onChange={(e) => {
            MP.fogRevela = e.target.value === 'revela'
            desenha()
          }}
        >
          <option value="revela">{t('Revela')}</option>
          <option value="cobre">{t('Cobre de novo')}</option>
        </select>
      </label>
      {pincel ? (
        <OpcoesDoPincel />
      ) : (
        <label>
          <span>{t('Forma da área')}</span>
          <select
            id="mpFogForma"
            defaultValue={MP.fogForma}
            onChange={(e) => {
              MP.fogForma = e.target.value
            }}
          >
            {FORMAS_FOG().map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="muted sm">
        {pincel
          ? t('Arraste por cima do {{mapa}} para revelar ou cobrir.', { mapa: vmin('mapa') })
          : t('Desenhe a área no {{mapa}}.', { mapa: vmin('mapa') })}
      </p>
    </Secao>
  )
}

const PINCEL_MIN = 0.25
const PINCEL_MAX = 30
const PINCEL_PASSO = 0.25

function TamanhoDoPincel() {
  const [casas, setCasas] = useState(String(MP.pincel.casas))
  const muda = (v: string) => {
    setCasas(v)
    const n = Number(v)
    if (!v || !Number.isFinite(n)) return
    MP.pincel.casas = Math.min(PINCEL_MAX, Math.max(PINCEL_MIN, n))
    desenha()
  }
  const nome = t('Diâmetro (casas)')
  return (
    <div className="mpdiam">
      <label htmlFor="mpPincelCasas">{nome}</label>
      <div className="mpdiamlin">
        <div className="volrow">
          <input
            type="range"
            id="mpPincelBarra"
            aria-label={nome}
            min={0}
            max={100}
            value={barraDoPincel(MP.pincel.casas)}
            onChange={(e) => muda(String(casasDaBarra(Number(e.target.value))))}
          />
        </div>
        <input
          id="mpPincelCasas"
          type="number"
          min={PINCEL_MIN}
          max={PINCEL_MAX}
          step={PINCEL_PASSO}
          value={casas}
          onChange={(e) => muda(e.target.value)}
          onBlur={() => setCasas(String(MP.pincel.casas))}
        />
      </div>
    </div>
  )
}

function OpcoesDoPincel() {
  const p = MP.pincel
  return (
    <>
      <TamanhoDoPincel />
      <label>
        <span>{t('Formato')}</span>
        <select
          id="mpPincelPonta"
          defaultValue={p.ponta}
          onChange={(e) => {
            p.ponta = e.target.value
            desenha()
          }}
        >
          {PONTAS().map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>{t('Borda')}</span>
        <select
          id="mpPincelBorda"
          defaultValue={p.suave ? 'macia' : 'firme'}
          onChange={(e) => {
            p.suave = e.target.value === 'macia'
          }}
        >
          <option value="macia">{t('Macia')}</option>
          <option value="firme">{t('Firme')}</option>
        </select>
      </label>
    </>
  )
}

function BotaoPorta({ e, nome }: Readonly<{ e: Elemento; nome: string }>) {
  const aberta = !!e.dados.aberta
  return (
    <button
      type="button"
      className={'ibtn' + (aberta ? ' on' : '')}
      data-mp-porta={e.id}
      aria-pressed={aberta}
      title={(aberta ? t('Fechar') + ' ' : t('Abrir') + ' ') + nome}
      onClick={() => alternaPorta(e)}
    >
      {aberta ? t('Aberta') : t('Fechada')}
    </button>
  )
}

function Portas({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const portas = MP.els
    .filter((e) => e.tipo === 'PAREDE')
    .map((e, i) => ({ e, nome: t('Porta {{i}}', { i: i + 1 }) }))
    .filter((x) => x.e.dados.kind === 'porta')
  if (!portas.length) return null
  return (
    <Secao id="portas" titulo={t('Portas')} chip={portas.length}>
      <ul className="mplista">
        {portas.map(({ e, nome }) => (
          <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
            <BotaoPorta e={e} nome={nome} />
          </ItemSel>
        ))}
      </ul>
    </Secao>
  )
}

function Paredes({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const paredes = MP.els.filter((e) => e.tipo === 'PAREDE')
  return (
    <Secao id="paredes" titulo={t('Paredes')} chip={paredes.length || undefined} form>
      <label>
        <span>{t('Próxima parede (W)')}</span>
        <select
          id="mpParedeKind"
          defaultValue={MP.paredeKind}
          onChange={(e) => {
            MP.paredeKind = e.target.value
          }}
        >
          {PAREDES().map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <p className="muted sm">
        {t('Parede barra o movimento e a visão; janela, só o movimento; porta fechada, os dois.')}
      </p>
      {paredes.length > 0 && (
        <ul className="mplista">
          {paredes.map((e, i) => {
            const k = e.dados.kind || 'parede'
            const nome = (PAREDES().find((o) => o[0] === k)?.[1] ?? t('Parede')) + ' ' + (i + 1)
            const porta = k === 'porta'
            return (
              <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
                {porta && <BotaoPorta e={e} nome={nome} />}
                {trancado(e) && <span className="chip">{t('Trancada')}</span>}
                <Lapis e={e} nome={nome} />
              </ItemSel>
            )
          })}
        </ul>
      )}
    </Secao>
  )
}

function Areas({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const areas = MP.els.filter((e) => e.tipo === 'FOG')
  if (!areas.length) return null
  return (
    <Secao id="areas" titulo={t('Áreas de névoa')} chip={areas.length}>
      <ul className="mplista">
        {areas.map((e, i) => {
          const d = e.dados
          const f =
            d.forma === 'traco' ? t('Pincel') : (FORMAS_FOG().find((o) => o[0] === d.forma)?.[1] ?? t('Retângulo'))
          const nome = (d.revela ? t('Revela') : t('Cobre')) + ' · ' + f.toLowerCase() + ' ' + (i + 1)
          return (
            <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
              {trancado(e) && <span className="chip">{t('Trancada')}</span>}
              <Lapis e={e} nome={nome} />
            </ItemSel>
          )
        })}
      </ul>
    </Secao>
  )
}

const NOME_FORMA: Record<string, string> = {
  get linha() {
    return t('Linha')
  },
  get circulo() {
    return t('Círculo')
  },
  get retangulo() {
    return t('Retângulo')
  },
  get poligono() {
    return t('Polígono')
  },
  get marca() {
    return t('Marcação')
  },
  get livre() {
    return t('Desenho livre')
  },
}

function Desenhos({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const l = MP.els.filter((e) => e.tipo === 'DESENHO')
  if (!l.length) return null
  return (
    <Secao id="desenhos" titulo={t('Desenhos')} chip={l.length}>
      <ul className="mplista">
        {l.map((e) => {
          const d = e.dados
          const nome = (NOME_FORMA[d.forma ?? ''] ?? t('Desenho')) + (d.rotulo ? ' · ' + d.rotulo : '')
          return (
            <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
              {trancado(e) && <span className="chip">{t('Trancado')}</span>}
              {e.visivel === false && <span className="chip">{t('Oculto')}</span>}
              <Lapis e={e} nome={nome} />
            </ItemSel>
          )
        })}
      </ul>
    </Secao>
  )
}

function Tokens({ centraliza, novoToken }: Readonly<Pick<Props, 'centraliza' | 'novoToken'>>) {
  const { Vm, vmin } = useVocab()
  const mestre = gm()
  const l = MP.els.filter((e) => e.tipo === 'TOKEN' && !oculto(e))
  return (
    <Secao id="tokens" titulo={Vm('tokens')} chip={l.length}>
      {mestre && (
        <button
          type="button"
          className="btn sec m mpnovo"
          id="mpToken"
          aria-haspopup="menu"
          aria-expanded="false"
          onClick={(e) => novoToken(e.currentTarget)}
        >
          {t('Novo {{token}}', { token: vmin('token') })}
        </button>
      )}
      {l.length > 0 ? (
        <ul className="mplista">
          {l.map((e) => {
            const d = e.dados
            const nome = d.nome || Vm('token')
            const max = num(d.vidaMax, 0)
            const desl = num(d.desl, 0)
            return (
              <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza} img={d.img ? IMG(d.img, 'mini') : ''}>
                {max > 0 && (
                  <span className="chip" title={t('Vida')}>
                    {fmt(num(d.vida, 0))}/{fmt(max)}
                  </span>
                )}
                {(d.marcas ?? []).map((m, i) => (
                  <span key={m.t + i /* NOSONAR */} className="chip">
                    {m.t}
                  </span>
                ))}
                {mestre && trancado(e) && <span className="chip">{t('Trancado')}</span>}
                {e.daVez && <span className="chip ok">{t('Na vez')}</span>}
                {desl > 0 && (
                  <span className="chip" title={t('Deslocamento que resta neste turno, do total por turno')}>
                    {fmt(Math.max(0, desl - num(d.usado, 0)))}/{fmt(desl)} {unidade()}
                  </span>
                )}
                {e.visivel === false && <span className="chip">{t('Oculto')}</span>}
                {e.meu && !mestre && <span className="chip ok">{t('Seu')}</span>}
                {(mestre || e.meu) && <Lapis e={e} nome={nome} />}
              </ItemSel>
            )
          })}
        </ul>
      ) : (
        <p className="muted sm">
          {mestre
            ? t('Nenhum {{token}} ainda.', { token: vmin('token') })
            : t('Nenhum {{token}} à vista.', { token: vmin('token') })}
        </p>
      )}
    </Secao>
  )
}

/* ---------- PAINEL ---------- */

function SecoesDaFerramenta({ novoMapa, novoToken, centraliza }: Readonly<Props>) {
  const mestre = gm()
  const temSel = mestre && selecionados().length > 0
  const modo = mestre ? modoDoPainel(MP.ferramenta, temSel) : 'geral'
  return (
    <div className="mpmodo" data-mp-modo={modo}>
      {modo === 'nevoa' && (
        <>
          <FerramentaDeNevoa />
          <Areas centraliza={centraliza} />
        </>
      )}
      {modo === 'desenho' && (
        <>
          <EstiloDesenho />
          <Desenhos centraliza={centraliza} />
        </>
      )}
      {modo === 'paredes' && <Paredes centraliza={centraliza} />}
      {(modo === 'selecao' || (modo === 'geral' && temSel)) && <Selecao />}
      {modo === 'geral' && (
        <>
          <Tokens centraliza={centraliza} novoToken={novoToken} />
          {mestre && <Portas centraliza={centraliza} />}
          {mestre && <Mapas novoMapa={novoMapa} />}
        </>
      )}
    </div>
  )
}

export function PainelDoMapa(props: Readonly<Props>) {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  const conexao = useMapa((e) => e.modo)
  return (
    <>
      <SecoesDaFerramenta {...props} />
      {conexao === 'polling' && (
        <output className="muted sm mpaviso">
          {t('Conexão instável: o {{mapa}} se atualiza a cada 3 segundos.', { mapa: vmin('mapa') })}
        </output>
      )}
    </>
  )
}

/* ---------- AJUSTES DO MAPA ---------- */

function AjustesDoMapa() {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  if (!MP.mapa) return <p className="muted sm">{t('Nenhum {{mapa}} aberto.', { mapa: vmin('mapa') })}</p>
  return (
    <div className="mpajustes">
      <section className="mpajsec">
        <h3 className="mpajtit">{t('O {{mapa}}', { mapa: vmin('mapa') })}</h3>
        <p className="muted sm">{t('Nome, {{cena}} ligada, imagem, grade e medidas.', { cena: vmin('cena') })}</p>
        <div className="mpacoes">
          <button type="button" className="btn sec m" id="mpEd" onClick={(e) => editaMapa(e.currentTarget)}>
            {t('Editar o {{mapa}}', { mapa: vmin('mapa') })}
          </button>
        </div>
      </section>
      <section className="mpajsec form" data-mp-aj="visao">
        <h3 className="mpajtit">{t('Névoa e clima')}</h3>
        <Nevoa />
      </section>
      <section className="mpajsec" data-mp-aj="camadas">
        <h3 className="mpajtit">{t('Camadas')}</h3>
        <p className="muted sm">{t('Esconder vale só para você; trancar vale para todos.')}</p>
        <Camadas />
      </section>
    </div>
  )
}

export function abreAjustesDoMapa(origem?: Element | null): void {
  const { vmin } = vocabAgora()
  janela(t('Ajustes do {{mapa}}', { mapa: vmin('mapa') }), () => <AjustesDoMapa />, { origem, larga: true })
}
