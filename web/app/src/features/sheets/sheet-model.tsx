import { useState } from 'react'
import { Dica } from '@/shared/ui/hint'
import { edicaoAberta, fechaEdicao, abreEdicao, pedeFoco, TUDO } from '@/shared/edit/inline'
import { aviso, avisoAcao, janela } from '@/shared/layers/layers'
import { lojaApp, salvarMesa, useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { t } from '@/shared/i18n/i18n'
import { chaveFx, SecoesDaFicha, type CtxFicha } from './sheet'
import { camposDoModelo, formulaDaMesa, secaoNova, type CampoFicha, type FichaResumo } from './sheets'

const ID = 0
const DO_MODELO: FichaResumo = {
  id: ID,
  get nome() {
    return t('Modelo')
  },
}

/* ---------- MODELO DA FICHA ---------- */

function grava(campos: CampoFicha[]): void {
  salvarMesa({ fichaModelo: campos })
}

function CorpoDoModelo({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = useVocab()
  const mesa = useApp((e) => e.mesaBruta)
  const campos = camposDoModelo(mesa)
  const [formula, setFormula] = useState(() => formulaDaMesa(mesa))
  const ficha = vmin('ficha')
  const c = { campos }
  const x: CtxFicha = {
    f: DO_MODELO,
    c,
    cid: 0,
    mestre: true,
    modelo: true,
    muda: (nc) => grava(nc.campos),
    tira: (msg, nc) => {
      grava(nc.campos)
      avisoAcao(msg, t('Desfazer'), () => {
        grava(campos)
        aviso(t('Desfeito'), 'ok')
      })
    },
    tokensMudaram: () => undefined,
    fechar,
  }

  function novaSecao(): void {
    const n = secaoNova(c)
    const k = chaveFx(ID, 's:' + n)
    pedeFoco(k, 'sec', TUDO)
    grava([...campos, { sec: n, rot: '', tipo: 'texto', val: '', max: '' }])
    abreEdicao(k)
  }

  return (
    <div id="fxModCorpo">
      <div className="fxtopo fxmodtopo">
        <p className="lead m0">{t('Toda {{ficha}} nova nasce assim. As que já existem não mudam.', { ficha })}</p>
        <label className="fxmodf">
          <span className="flb">
            {t('Rolagem ao clicar num número')}{' '}
            <Dica
              id="fxFormulaD"
              texto={t('{v} vira o valor do campo. Ex.: 1d20+{v}. Vazio, o clique não rola nada.')}
              rotulo={t('Rolagem ao clicar num número')}
            />
          </span>
          <input
            className="inp"
            id="fxFormula"
            type="text"
            value={formula}
            autoComplete="off"
            onChange={(e) => {
              setFormula(e.target.value)
              salvarMesa({ fichaFormula: e.target.value.trim() })
            }}
          />
        </label>
      </div>
      <SecoesDaFicha x={x} formula="" />
      <div className="fxfim fxbase">
        <button type="button" className="btn sec m" id="fxModSec" onClick={novaSecao}>
          {t('+ Seção')}
        </button>
      </div>
    </div>
  )
}

export function abrirModeloDaFicha(origem?: Element | null): void {
  janela(
    t('Modelo da {{ficha}}', { ficha: vocabAgora().vmin('ficha') }),
    (fechar) => <CorpoDoModelo fechar={fechar} />,
    {
      larga: true,
      classe: 'fichasheet',
      origem,
      aoFechar: () => {
        if (edicaoAberta().startsWith(chaveFx(ID, ''))) fechaEdicao(false)
        const todos = camposDoModelo(lojaApp.get().mesaBruta)
        const limpo = todos.filter((x) => x.rot.trim())
        if (limpo.length !== todos.length) grava(limpo)
      },
    },
  )
}
