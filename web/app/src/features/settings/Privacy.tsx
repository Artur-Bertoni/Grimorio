import { useState } from 'react'
import { lerLocal } from '@/shared/state/store'
import { aviso } from '@/shared/layers/layers'

function Interruptor({
  id,
  ligado,
  muda,
  rotulo,
  dica,
}: Readonly<{ id: string; ligado: boolean; muda: (v: boolean) => void; rotulo: string; dica: string }>) {
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id={id}
        checked={ligado}
        aria-describedby={id + 'D'}
        onChange={(e) => muda(e.target.checked)}
      />
      <span>{rotulo}</span>
      <span className="dica" id={id + 'D'}>
        {dica}
      </span>
    </label>
  )
}

export function Privacidade() {
  const [metricas, setMetricas] = useState(() => lerLocal('grim_metricas') !== '0')
  const [atalhos, setAtalhos] = useState(() => lerLocal('grim_atalhos') !== '0')

  function grava(chave: string, ligado: boolean): void {
    try {
      localStorage.setItem(chave, ligado ? '1' : '0')
    } catch {
      aviso('Não consegui guardar a escolha neste aparelho.', 'erro')
    }
  }

  return (
    <>
      <div className="form" data-monta>
        <Interruptor
          id="pvMetricas"
          ligado={metricas}
          rotulo="Contar meu uso de forma anônima"
          dica="Ajuda a equipe do Grimório a saber o que é mais usado. Ninguém é identificado."
          muda={(v) => {
            setMetricas(v)
            grava('grim_metricas', v)
            aviso(v ? 'Contagem de uso ligada' : 'Contagem de uso desligada', 'ok')
          }}
        />
        <Interruptor
          id="pvAtalhos"
          ligado={atalhos}
          rotulo="Atalhos de uma tecla (a tecla / abre a busca)"
          dica="Desligue se usa leitor de tela ou comando de voz. Ctrl+K continua abrindo a busca."
          muda={(v) => {
            setAtalhos(v)
            grava('grim_atalhos', v)
            aviso(v ? 'Atalhos de uma tecla ligados' : 'Atalhos de uma tecla desligados', 'ok')
          }}
        />
      </div>
      <p className="sm muted mt-4" data-monta>
        Vale para este aparelho. Veja a{' '}
        <a className="dourado" href="/privacidade" target="_blank" rel="noopener">
          política de privacidade
        </a>{' '}
        e os{' '}
        <a className="dourado" href="/termos" target="_blank" rel="noopener">
          termos de uso
        </a>
        .
      </p>
    </>
  )
}
