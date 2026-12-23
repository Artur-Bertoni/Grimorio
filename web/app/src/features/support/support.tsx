import { api } from '@/shared/lib/api'
import { campanhaAtual, vocabAgora } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { formulario, type CampoForm } from '@/shared/forms/form'

export const ASSUNTOS = ['Algo não funciona', 'Armazenamento cheio', 'Dúvida', 'Sugestão', 'Outro'] as const

export type PedidoSuporte = { assunto: string; mensagem: string; contato: string }

function contexto(): string {
  const c = campanhaAtual()
  const { V } = vocabAgora()
  const onde = c
    ? V('campanha') + ': ' + c.nome + ' (#' + c.id + ', ' + (c.papel === 'MESTRE' ? 'mestre' : 'jogador') + ')'
    : 'fora de campanha'
  return [onde, 'tela: ' + location.hash, 'navegador: ' + navigator.userAgent].join(' · ').slice(0, 1000)
}

export function camposSuporte(): CampoForm[] {
  return [
    { k: 'assunto', rot: 'Assunto', tipo: 'sel', ops: ASSUNTOS.map((a) => [a, a] as const) },
    {
      k: 'mensagem',
      rot: 'O que aconteceu',
      tipo: 'area',
      obrig: true,
      linhas: 7,
      ph: 'O que você estava fazendo, o que esperava e o que apareceu.',
      valida: (v) => (String(v ?? '').trim().length < 5 ? 'Escreva um pouco mais sobre o que aconteceu.' : ''),
    },
    {
      k: 'contato',
      rot: 'Seu e-mail para resposta',
      ph: 'voce@exemplo.com',
      auto: 'email',
      dica: 'Opcional.',
      larg: 'g',
    },
  ]
}

export async function enviaSuporte(p: PedidoSuporte): Promise<void> {
  await api('/api/suporte', {
    method: 'POST',
    body: { assunto: p.assunto, mensagem: p.mensagem.trim(), contato: p.contato.trim(), contexto: contexto() },
  })
  aviso('Mensagem enviada. Obrigado!', 'ok')
}

export function abrirSuporte(pre: Partial<PedidoSuporte> = {}, origem?: Element | null): void {
  const valor: PedidoSuporte = {
    assunto: pre.assunto ?? ASSUNTOS[0],
    mensagem: pre.mensagem ?? '',
    contato: pre.contato ?? '',
  }
  formulario('Falar com o suporte', camposSuporte(), valor, {
    rotSalvar: 'Enviar',
    rotOcupado: 'Enviando…',
    espera: true,
    origem,
    intro: (
      <>
        Quer ajudar a manter o Grimório no ar?{' '}
        <a href="/sobre#apoie" target="_blank" rel="noopener">
          Apoie o projeto
        </a>
        .
      </>
    ),
    salvar: enviaSuporte,
  })
}
