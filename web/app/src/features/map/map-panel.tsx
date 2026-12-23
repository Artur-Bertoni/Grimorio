import { useState, type ReactNode } from 'react'
import { fmt, formaDaArea, num, VISAO_PADRAO, type Elemento } from './map-geometry'
import { CAMADAS, CLIMAS, CORES, FOG_MODOS, FORMAS_FOG, PAREDES, PONTAS } from './map-options'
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
import { useVocab } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { editaElemento } from './map-forms'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { fixaArea } from './engine/input'
import { LAPIS } from '@/shared/edit/inline'

type Props = { novoMapa: (origem: Element) => void; centraliza: (e: Elemento) => void }

const SECOES_PADRAO: Record<string, boolean> = {
  mapas: true,
  camadas: false,
  sel: true,
  des: false,
  visao: false,
  pincel: false,
  paredes: false,
  areas: false,
  desenhos: false,
  tokens: true,
}

function secoes(): Record<string, boolean> {
  try {
    return { ...SECOES_PADRAO, ...(JSON.parse(lerLocal('grim_mapa_secoes') || '{}') as Record<string, boolean>) }
  } catch {
    return { ...SECOES_PADRAO }
  }
}

function guardaSecao(id: string, aberta: boolean): void {
  const o = secoes()
  if (o[id] === aberta) return
  o[id] = aberta
  gravarLocal('grim_mapa_secoes', JSON.stringify(o))
}

function Secao({
  id,
  titulo,
  chip,
  form,
  children,
}: Readonly<{ id: string; titulo: ReactNode; chip?: ReactNode; form?: boolean; children: ReactNode }>) {
  const [aberta] = useState(() => !!secoes()[id])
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
      title={'Editar ' + nome}
      aria-label={'Editar ' + nome}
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
        title={(e.tipo === 'TOKEN' ? 'Centralizar ' : 'Selecionar ') + nome}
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
            {m.ativo && <span className="chip ok">Ativo</span>}
          </li>
        ))}
      </ul>
      <button type="button" className="btn sec m mpnovo" data-mp-novo onClick={(e) => novoMapa(e.currentTarget)}>
        Novo {vmin('mapa')}
      </button>
    </Secao>
  )
}

function Camadas() {
  return (
    <Secao id="camadas" titulo="Camadas">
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
                title={'Esconder ' + nome + ' só para você'}
                onClick={() => {
                  MP.ocultas[c] = !MP.ocultas[c]
                  desenha()
                  mudou()
                }}
              >
                {oc ? 'Oculta' : 'Visível'}
              </button>
              <button
                type="button"
                className={'ibtn' + (tr ? ' on' : '')}
                data-mp-ctr={c}
                aria-pressed={tr}
                title={'Trancar ' + nome + ': ninguém mexe no que está nela'}
                onClick={() => trancaCamada(c)}
              >
                {tr ? 'Trancada' : 'Solta'}
              </button>
            </li>
          )
        })}
      </ul>
    </Secao>
  )
}

function Selecao() {
  const sels = selecionados()
  if (!sels.length) return null
  const tudoTrancado = sels.every((e) => e.bloqueado)
  const tudoVisivel = sels.every((e) => e.visivel !== false)
  return (
    <Secao id="sel" titulo="Seleção" chip={sels.length} form>
      <div className="mpacoes">
        <button type="button" className="btn sec m" data-mp-sacao="trancar" onClick={() => acaoSelecao('trancar')}>
          {tudoTrancado ? 'Destrancar' : 'Trancar'}
        </button>
        <button type="button" className="btn sec m" data-mp-sacao="visivel" onClick={() => acaoSelecao('visivel')}>
          {tudoVisivel ? 'Esconder' : 'Mostrar'}
        </button>
        <button
          type="button"
          className="btn sec m"
          data-mp-sacao="frente"
          title="Para cima de tudo o que está no mapa (])"
          onClick={() => acaoSelecao('frente')}
        >
          Para a frente
        </button>
        <button
          type="button"
          className="btn sec m"
          data-mp-sacao="tras"
          title="Para baixo de tudo o que está no mapa ([)"
          onClick={() => acaoSelecao('tras')}
        >
          Para trás
        </button>
        <button type="button" className="btn dang m" data-mp-sacao="remover" onClick={() => acaoSelecao('remover')}>
          Remover
        </button>
      </div>
      <label>
        <span>Camada</span>
        <select
          id="mpSelCamada"
          value=""
          onChange={(e) => {
            if (e.target.value) acaoSelecao('camada', e.target.value)
          }}
        >
          <option value="">Mover para…</option>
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
    <Secao id="des" titulo="Estilo do desenho" form>
      <label>
        <span>Cor</span>
        <select
          id="mpDesCor"
          defaultValue={e.cor}
          onChange={(ev) => {
            e.cor = ev.target.value
          }}
        >
          {CORES.map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Espessura</span>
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
        <span>Preencher</span>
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
        <span>Visível para os {vmin('jogadores')}</span>
      </label>
      {temArea && (
        <button type="button" className="btn sec m" data-mp-fixa onClick={fixaArea}>
          Fixar a área no {vmin('mapa')}
        </button>
      )}
    </Secao>
  )
}

function textoDaNevoa(fog: string, vmin: (k: string) => string): string {
  if (fog === 'nenhum') return 'O ' + vmin('mapa') + ' aparece inteiro para os ' + vmin('jogadores') + '.'
  if (fog === 'manual') return 'Só o que você revelar com áreas e com o pincel.'
  return 'O que os personagens enxergam, mais as áreas que você revelar.'
}

async function esquecerExplorado(): Promise<void> {
  const sim = await confirmar('Todos voltam a ver só o que está à vista.', {
    titulo: 'Esquecer o que foi explorado?',
    sim: 'Esquecer',
  })
  if (!sim) return
  const gravou = await salvaRegras({ fogMemoria: true, fogVer: num(regras().fogVer, 0) + 1 }).then(
    () => true,
    () => false,
  )
  if (gravou) aviso('Explorado esquecido', 'ok')
}

function Nevoa() {
  const { vmin } = useVocab()
  const fog = fogModo()
  const r = regras()
  const memoria = !!r.fogMemoria
  let chip: string | undefined
  if (fog !== 'nenhum') chip = fog === 'visao' ? 'Visão' : 'Manual'
  return (
    <Secao id="visao" titulo="Névoa e clima" chip={chip} form>
      <label>
        <span>Névoa</span>
        <select id="mpFogModo" value={fog} onChange={(e) => salvaFog({ fog: e.target.value })}>
          {FOG_MODOS.map(([v, t]) => (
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
          <span>Lembrar o que já foi explorado</span>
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
            Esquecer o explorado
          </button>
        </div>
      )}
      {fog === 'visao' && (
        <label>
          <span>Alcance padrão da visão (casas)</span>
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
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="mpFogComo"
            checked={MP.comoJogador}
            onChange={(e) => {
              MP.comoJogador = e.target.checked
              desenha()
              mudou()
            }}
          />
          <span>Ver como os {vmin('jogadores')} veem</span>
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
            Revelar tudo
          </button>
          <button
            type="button"
            className="btn sec m"
            id="mpFogCobre"
            onClick={() => {
              cobreTudo().catch(() => undefined)
            }}
          >
            Cobrir tudo
          </button>
        </div>
      )}
      <label>
        <span>Área e pincel</span>
        <select
          id="mpFogAcao"
          defaultValue={MP.fogRevela ? 'revela' : 'cobre'}
          onChange={(e) => {
            MP.fogRevela = e.target.value === 'revela'
            desenha()
          }}
        >
          <option value="revela">Revelam</option>
          <option value="cobre">Cobrem de novo</option>
        </select>
      </label>
      <label>
        <span>Forma da área (N)</span>
        <select
          id="mpFogForma"
          defaultValue={MP.fogForma}
          onChange={(e) => {
            MP.fogForma = e.target.value
          }}
        >
          {FORMAS_FOG.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Clima</span>
        <select id="mpClima" value={r.clima || 'nenhum'} onChange={(e) => salvaFog({ clima: e.target.value })}>
          {CLIMAS.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
    </Secao>
  )
}

function PincelDeNevoa() {
  const p = MP.pincel
  return (
    <Secao id="pincel" titulo="Pincel de névoa" form>
      <label>
        <span>Diâmetro (casas)</span>
        <input
          id="mpPincelCasas"
          type="number"
          min={0.25}
          max={30}
          step={0.25}
          defaultValue={p.casas}
          onChange={(e) => {
            p.casas = Math.min(30, Math.max(0.25, Number(e.target.value) || 2))
            desenha()
          }}
        />
      </label>
      <label>
        <span>Formato</span>
        <select
          id="mpPincelPonta"
          defaultValue={p.ponta}
          onChange={(e) => {
            p.ponta = e.target.value
            desenha()
          }}
        >
          {PONTAS.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Borda</span>
        <select
          id="mpPincelBorda"
          defaultValue={p.suave ? 'macia' : 'firme'}
          onChange={(e) => {
            p.suave = e.target.value === 'macia'
          }}
        >
          <option value="macia">Macia</option>
          <option value="firme">Firme</option>
        </select>
      </label>
      <p className="muted sm">Arraste com o pincel (F) para revelar ou cobrir.</p>
    </Secao>
  )
}

function Paredes({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const paredes = MP.els.filter((e) => e.tipo === 'PAREDE')
  return (
    <Secao id="paredes" titulo="Paredes" chip={paredes.length || undefined} form>
      <label>
        <span>Próxima parede (W)</span>
        <select
          id="mpParedeKind"
          defaultValue={MP.paredeKind}
          onChange={(e) => {
            MP.paredeKind = e.target.value
          }}
        >
          {PAREDES.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <p className="muted sm">Parede barra o movimento e a visão; janela, só o movimento; porta fechada, os dois.</p>
      {paredes.length > 0 && (
        <ul className="mplista">
          {paredes.map((e, i) => {
            const k = e.dados.kind || 'parede'
            const nome = (PAREDES.find((o) => o[0] === k)?.[1] ?? 'Parede') + ' ' + (i + 1)
            const porta = k === 'porta'
            const aberta = !!e.dados.aberta
            return (
              <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
                {porta && (
                  <button
                    type="button"
                    className={'ibtn' + (aberta ? ' on' : '')}
                    data-mp-porta={e.id}
                    aria-pressed={aberta}
                    title={(aberta ? 'Fechar ' : 'Abrir ') + nome}
                    onClick={() => alternaPorta(e)}
                  >
                    {aberta ? 'Aberta' : 'Fechada'}
                  </button>
                )}
                {trancado(e) && <span className="chip">Trancada</span>}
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
    <Secao id="areas" titulo="Áreas de névoa" chip={areas.length}>
      <ul className="mplista">
        {areas.map((e, i) => {
          const d = e.dados
          const f = d.forma === 'traco' ? 'Pincel' : (FORMAS_FOG.find((o) => o[0] === d.forma)?.[1] ?? 'Retângulo')
          const nome = (d.revela ? 'Revela' : 'Cobre') + ' · ' + f.toLowerCase() + ' ' + (i + 1)
          return (
            <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
              {trancado(e) && <span className="chip">Trancada</span>}
              <Lapis e={e} nome={nome} />
            </ItemSel>
          )
        })}
      </ul>
    </Secao>
  )
}

const NOME_FORMA: Record<string, string> = {
  linha: 'Linha',
  circulo: 'Círculo',
  retangulo: 'Retângulo',
  poligono: 'Polígono',
  marca: 'Marcação',
  livre: 'Desenho livre',
}

function Desenhos({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const l = MP.els.filter((e) => e.tipo === 'DESENHO')
  if (!l.length) return null
  return (
    <Secao id="desenhos" titulo="Desenhos" chip={l.length}>
      <ul className="mplista">
        {l.map((e) => {
          const d = e.dados
          const nome = (NOME_FORMA[d.forma ?? ''] ?? 'Desenho') + (d.rotulo ? ' · ' + d.rotulo : '')
          return (
            <ItemSel key={e.id} e={e} nome={nome} centraliza={centraliza}>
              {trancado(e) && <span className="chip">Trancado</span>}
              {e.visivel === false && <span className="chip">Oculto</span>}
              <Lapis e={e} nome={nome} />
            </ItemSel>
          )
        })}
      </ul>
    </Secao>
  )
}

function Tokens({ centraliza }: Readonly<Pick<Props, 'centraliza'>>) {
  const { Vm, vmin } = useVocab()
  const mestre = gm()
  const l = MP.els.filter((e) => e.tipo === 'TOKEN' && !oculto(e))
  return (
    <Secao id="tokens" titulo={Vm('tokens')} chip={l.length}>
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
                  <span className="chip" title="Vida">
                    {fmt(num(d.vida, 0))}/{fmt(max)}
                  </span>
                )}
                {(d.marcas ?? []).map((m, i) => (
                  <span key={m.t + i /* NOSONAR */} className="chip">
                    {m.t}
                  </span>
                ))}
                {mestre && trancado(e) && <span className="chip">Trancado</span>}
                {e.daVez && <span className="chip ok">Na vez</span>}
                {desl > 0 && (
                  <span className="chip" title="Deslocamento que resta neste turno, do total por turno">
                    {fmt(Math.max(0, desl - num(d.usado, 0)))}/{fmt(desl)} {unidade()}
                  </span>
                )}
                {e.visivel === false && <span className="chip">Oculto</span>}
                {e.meu && !mestre && <span className="chip ok">Seu</span>}
                {(mestre || e.meu) && <Lapis e={e} nome={nome} />}
              </ItemSel>
            )
          })}
        </ul>
      ) : (
        <p className="muted sm">
          {mestre
            ? 'Nenhum ' + vmin('token') + ' ainda. Use “+ ' + Vm('token') + '” no alto.'
            : 'Nenhum ' + vmin('token') + ' à vista.'}
        </p>
      )}
    </Secao>
  )
}

export function PainelDoMapa({ novoMapa, centraliza }: Readonly<Props>) {
  const { vmin } = useVocab()
  useMapa((e) => e.v)
  const modo = useMapa((e) => e.modo)
  const mestre = gm()
  return (
    <>
      {mestre && <Mapas novoMapa={novoMapa} />}
      {mestre && <Camadas />}
      {mestre && <Selecao />}
      {mestre && <EstiloDesenho />}
      {mestre && <Nevoa />}
      {mestre && <PincelDeNevoa />}
      {mestre && <Paredes centraliza={centraliza} />}
      {mestre && <Areas centraliza={centraliza} />}
      {mestre && <Desenhos centraliza={centraliza} />}
      <Tokens centraliza={centraliza} />
      {modo === 'polling' && (
        <output className="muted sm mpaviso">Conexão instável: o {vmin('mapa')} se atualiza a cada 3 segundos.</output>
      )}
    </>
  )
}
