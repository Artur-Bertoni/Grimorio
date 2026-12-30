import { useState } from 'react'
import { t } from '@/shared/i18n/i18n'
import { ligaSorteio, sorteioAtual } from '@/theme/draw'
import { trancado } from '@/theme/seasons'
import { useSouAdmin } from '@/theme/season-texts'
import { TEMAS } from '@/theme/themes'

/* ---------- UM TEMA A CADA ENTRADA ---------- */

export function TemaSurpresa({ atual }: Readonly<{ atual: string }>) {
  const [de, setDe] = useState<string[] | null>(() => sorteioAtual()?.de ?? null)
  const admin = useSouAdmin()
  const ids = Object.keys(TEMAS).filter((k) => !trancado(k, admin))
  const ligado = de !== null
  const marcados = ids.filter((k) => de?.includes(k))
  const escolhidos = marcados.length ? marcados : ids

  function muda(novo: string[] | null): void {
    setDe(novo)
    ligaSorteio(novo, admin)
  }

  function alterna(id: string): void {
    const tem = escolhidos.includes(id)
    if (tem && escolhidos.length === 1) return
    const novo = tem ? escolhidos.filter((x) => x !== id) : ids.filter((x) => x === id || escolhidos.includes(x))
    muda(novo.length === ids.length ? [] : novo)
  }

  return (
    <div className="fld mt-4" data-monta>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="temaSurpresa"
          checked={ligado}
          aria-describedby="temaSurpresaD"
          onChange={(e) => muda(e.target.checked ? [] : null)}
        />
        <span>{t('Um tema surpresa a cada entrada')}</span>
        <span className="dica" id="temaSurpresaD">
          {t('Sorteia um tema quando você abre o Grimório e só repete depois que todos apareceram.')}
        </span>
      </label>
      {ligado && (
        <fieldset className="fchips m0 mt-3" id="temaSurpresaDe">
          <legend className="sm muted">{t('Sortear entre')}</legend>
          {ids.map((id) => (
            <button
              key={id}
              type="button"
              className="fchip"
              data-sorteio={id}
              aria-pressed={escolhidos.includes(id)}
              onClick={() => alterna(id)}
            >
              {TEMAS[id]?.nome}
            </button>
          ))}
          <button
            type="button"
            className="btn fant m"
            data-sorteio="todos"
            onClick={() => muda(de.length ? [] : ids.filter((x) => x === atual))}
          >
            {de.length ? t('Marcar todos') : t('Desmarcar todos')}
          </button>
        </fieldset>
      )}
    </div>
  )
}
