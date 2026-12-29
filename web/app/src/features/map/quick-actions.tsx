import { useEffect, useState, type ReactNode } from 'react'
import { LAPIS } from '@/shared/edit/inline'
import { abrirFichaPorId } from '@/features/sheets/sheet'
import { formulario } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { IMG } from '@/shared/lib/media'
import { lojaGuia } from '@/shared/state/guide'
import { lojaApp, salvarMesa, useApp, useVocab } from '@/shared/state/state'
import { IconeOlho } from '@/shared/ui/icons'
import { BotaoMais } from '@/shared/ui/item-menu'
import { num, type Elemento, type MarcaToken } from './map-geometry'
import { CORES } from './map-options'
import {
  alvoRapido,
  camadaDe,
  camadaTrancada,
  desenha,
  ehPorta,
  gm,
  nomeDoTipo,
  presoPeloMapa,
  useMapa,
  variantesDe,
} from './map-state'
import { acaoSelecao, alternaPorta, mudaElemento, trocaVariante } from './map-actions'
import { editaElemento, editaMeuToken } from './map-forms'
import { alternaMarca, duplica, efeitosDe, naIniciativa, poeNaIniciativa, somaVida, vidaAgora } from './quick-state'

/* ---------- PEÇAS ---------- */

export function IconeCadeado({ fechado }: Readonly<{ fechado: boolean }>) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="7" width="10" height="7" rx="1" />
      <path d={fechado ? 'M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2M8 9.8v1.6' : 'M5.2 7V4.6a2.8 2.8 0 0 1 5.4-1M8 9.8v1.6'} />
    </svg>
  )
}

function muda(e: Elemento, corpo: Record<string, unknown>): void {
  mudaElemento(e, corpo, 'Não consegui salvar').catch(() => undefined)
}

type PropsBotao = {
  id: string
  titulo: string
  on?: boolean
  desligado?: boolean
  faz: (b: HTMLElement) => void
  children: ReactNode
}

function Botao({ id, titulo, on, desligado, faz, children }: Readonly<PropsBotao>) {
  return (
    <button
      type="button"
      className={'ibtn ico' + (on ? ' on' : '')}
      data-mpr={id}
      aria-pressed={on}
      disabled={desligado}
      title={titulo}
      aria-label={titulo}
      onClick={(ev) => faz(ev.currentTarget)}
    >
      {children}
    </button>
  )
}

/* ---------- TOKEN ---------- */

function Variantes({ e }: Readonly<{ e: Elemento }>) {
  const vars = variantesDe(e)
  if (vars.length < 2) return null
  const atual = e.dados.variante || vars[0]?.id
  return (
    <fieldset className="mpvars" aria-label={'Variações de ' + (e.dados.nome ?? '')}>
      {vars.map((v) => (
        <button
          key={v.id}
          type="button"
          className={v.id === atual ? 'mpvar on' : 'mpvar'}
          data-mpvar={v.id}
          aria-pressed={v.id === atual}
          title={v.nome || ''}
          aria-label={v.nome || 'Variação'}
          onClick={() => trocaVariante(e, v.id)}
        >
          <img src={IMG(v.img, 'mini')} alt="" draggable={false} />
        </button>
      ))}
    </fieldset>
  )
}

function Vida({ e, preso }: Readonly<{ e: Elemento; preso: boolean }>) {
  const [quanto, setQuanto] = useState('1')
  const max = num(e.dados.vidaMax, 0)
  if (max <= 0) return null
  const n = Math.max(1, Math.round(Number(quanto) || 1))
  return (
    <fieldset className="mprvida" aria-label="Vida" disabled={preso}>
      <button
        type="button"
        className="ibtn ico"
        data-mpr="dano"
        title={'Dano: tira ' + n}
        aria-label={'Dano: tira ' + n}
        onClick={() => somaVida(e, -n)}
      >
        −
      </button>
      <input
        type="number"
        min={1}
        max={9999}
        value={quanto}
        data-mpr="quanto"
        aria-label="Quanto de dano ou cura"
        title="Quanto de dano ou cura"
        onChange={(ev) => setQuanto(ev.target.value)}
      />
      <button
        type="button"
        className="ibtn ico"
        data-mpr="cura"
        title={'Cura: devolve ' + n}
        aria-label={'Cura: devolve ' + n}
        onClick={() => somaVida(e, n)}
      >
        +
      </button>
      <output title="Vida">
        {vidaAgora(e)}/{max}
      </output>
    </fieldset>
  )
}

function editaEfeitos(origem: HTMLElement): void {
  formulario<{ efeitos: MarcaToken[] }>(
    'Efeitos rápidos',
    [
      {
        k: 'efeitos',
        rot: 'Efeitos',
        tipo: 'grupo',
        um: 'efeito',
        novo: () => ({ t: '', c: 'aviso' }),
        campos: [
          { k: 't', rot: 'Nome', obrig: true },
          { k: 'c', rot: 'Cor', tipo: 'sel', ops: CORES },
        ],
      },
    ],
    { efeitos: efeitosDe(lojaApp.get().mesaBruta?.efeitos).map((m) => ({ ...m })) },
    { origem, salvar: (c) => salvarMesa({ efeitos: efeitosDe(c.efeitos ?? []) }) },
  )
}

function Efeitos({ e }: Readonly<{ e: Elemento }>) {
  const bruto = useApp((x) => x.mesaBruta?.efeitos)
  const marcas = e.dados.marcas ?? []
  const lista = efeitosDe(bruto)
  const todos = [...lista, ...marcas.filter((m) => !lista.some((x) => x.t === m.t))]
  return (
    <fieldset className="mprefeitos" aria-label="Efeitos">
      {todos.map((m) => {
        const on = marcas.some((x) => x.t === m.t)
        return (
          <button
            key={m.t}
            type="button"
            className={'ibtn' + (on ? ' on' : '')}
            data-mpefeito={m.t}
            data-cor={m.c}
            aria-pressed={on}
            onClick={() => muda(e, { dados: { marcas: alternaMarca(marcas, m) } })}
          >
            <span className="mprponto" aria-hidden="true" />
            {m.t}
          </button>
        )
      })}
      {gm() && (
        <button type="button" className="tbtn" data-mpr="lista" onClick={(ev) => editaEfeitos(ev.currentTarget)}>
          Editar a lista
        </button>
      )}
    </fieldset>
  )
}

/* ---------- BARRA ---------- */

function Tranca({ e }: Readonly<{ e: Elemento }>) {
  const on = !!e.bloqueado
  const porta = ehPorta(e)
  const travada = camadaTrancada(camadaDe(e)) || (presoPeloMapa(e) && !porta)
  const oque = porta ? ' a porta' : ''
  return (
    <Botao
      id="trancar"
      on={on}
      desligado={travada}
      titulo={(on ? 'Destrancar' : 'Trancar') + oque}
      faz={() => muda(e, { bloqueado: !on })}
    >
      <IconeCadeado fechado={on} />
    </Botao>
  )
}

function Mais({ e, preso, nome }: Readonly<{ e: Elemento; preso: boolean; nome: string }>) {
  const { vmin } = useVocab()
  const token = e.tipo === 'TOKEN'
  const poeIni = (): void => {
    const ok = poeNaIniciativa(lojaGuia.get().guia, e, nome)
    aviso(ok ? nome + ' entrou na iniciativa' : 'Crie uma ' + vmin('sessao') + ' antes', ok ? 'ok' : 'aviso')
  }
  return (
    <BotaoMais
      nome={nome}
      data-mpr="mais"
      acoes={[
        token && !naIniciativa(lojaGuia.get().guia, e) && { rotulo: 'Pôr na iniciativa', faz: poeIni },
        (token || e.tipo === 'DESENHO') && { rotulo: 'Duplicar', faz: () => duplica(e) },
        { rotulo: 'Para a frente', desligado: preso, faz: () => acaoSelecao('frente') },
        { rotulo: 'Para trás', desligado: preso, faz: () => acaoSelecao('tras') },
        { rotulo: 'Remover', perigo: true, desligado: preso, faz: () => acaoSelecao('remover') },
      ]}
    />
  )
}

function Barra({ e }: Readonly<{ e: Elemento }>) {
  const { Vm, vmin } = useVocab()
  const [efeitos, setEfeitos] = useState(false)
  const mestre = gm()
  const token = e.tipo === 'TOKEN'
  const porta = ehPorta(e)
  const porSi = !!e.bloqueado || camadaTrancada(camadaDe(e))
  const preso = porSi || presoPeloMapa(e)
  const visivel = e.visivel !== false
  const nome = e.dados.nome || e.dados.rotulo || (porta ? 'Porta' : nomeDoTipo(e))
  const nVars = variantesDe(e).length
  const fichaId = e.dados.fichaId

  useEffect(() => {
    desenha()
  }, [efeitos, nVars, e.dados.marcas])

  return (
    <fieldset className="mprcaixa" aria-label={'Ações rápidas: ' + nome}>
      {token && !preso && <Variantes e={e} />}
      <div className="mprlinha">
        {token && <Vida e={e} preso={preso} />}
        {token && (
          <button
            type="button"
            className={'ibtn' + (efeitos ? ' on' : '')}
            data-mpr="efeitos"
            aria-expanded={efeitos}
            disabled={preso}
            onClick={() => setEfeitos(!efeitos)}
          >
            Efeitos
          </button>
        )}
        {porta && (
          <button
            type="button"
            className="ibtn"
            data-mpr="porta"
            disabled={porSi}
            title={porSi ? 'Destranque para abrir ou fechar' : undefined}
            onClick={() => alternaPorta(e)}
          >
            {e.dados.aberta ? 'Fechar' : 'Abrir'}
          </button>
        )}
        {mestre && e.tipo === 'FOG' && (
          <button
            type="button"
            className="ibtn"
            data-mpr="nevoa"
            disabled={preso}
            onClick={() => muda(e, { dados: { revela: !e.dados.revela } })}
          >
            {e.dados.revela ? 'Cobrir' : 'Revelar'}
          </button>
        )}
        {mestre && (token || e.tipo === 'DESENHO') && (
          <Botao
            id="visivel"
            on={visivel}
            desligado={preso}
            titulo={(visivel ? 'Esconder dos ' : 'Mostrar aos ') + vmin('jogadores')}
            faz={() => muda(e, { visivel: !visivel })}
          >
            <IconeOlho aberto={visivel} />
          </Botao>
        )}
        {mestre && <Tranca e={e} />}
        {token && fichaId != null && (
          <button
            type="button"
            className="ibtn"
            data-mpr="ficha"
            onClick={() => {
              const { cid } = lojaApp.get()
              if (cid !== null) void abrirFichaPorId(cid, fichaId)
            }}
          >
            {Vm('ficha')}
          </button>
        )}
        <button
          type="button"
          className="edb ico"
          data-mpr="editar"
          title="Editar"
          aria-label={'Editar ' + nome}
          onClick={(ev) => (mestre ? editaElemento(e, ev.currentTarget) : editaMeuToken(e, ev.currentTarget))}
        >
          {LAPIS}
        </button>
        {mestre && <Mais e={e} preso={preso} nome={nome} />}
      </div>
      {token && efeitos && !preso && <Efeitos e={e} />}
    </fieldset>
  )
}

export function AcoesRapidas() {
  useMapa((x) => x.v)
  const e = alvoRapido()
  return e ? <Barra key={e.id} e={e} /> : null
}
