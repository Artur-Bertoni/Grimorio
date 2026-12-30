import { doSite } from '@/shared/i18n/site'
import { chave, t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { api } from '@/shared/lib/api'
import { campanhaAtual, vocabAgora } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { formulario, type CampoForm } from '@/shared/forms/form'

export const ASSUNTOS = [
  chave('Algo não funciona'),
  chave('Armazenamento cheio'),
  chave('Dúvida'),
  chave('Sugestão'),
  chave('Outro'),
] as const

export type PedidoSuporte = { assunto: string; mensagem: string; contato: string }

function contexto(): string {
  const c = campanhaAtual()
  const { V } = vocabAgora()
  const onde = c
    ? V('campanha') + ': ' + c.nome + ' (#' + c.id + ', ' + (c.papel === 'MESTRE' ? 'mestre' : 'jogador') + ')'
    : t('fora de campanha')
  return [onde, 'tela: ' + location.hash, 'navegador: ' + navigator.userAgent].join(' · ').slice(0, 1000)
}

export function camposSuporte(): CampoForm[] {
  return [
    { k: 'assunto', rot: t('Assunto'), tipo: 'sel', ops: ASSUNTOS.map((a) => [a, t(a)] as const) },
    {
      k: 'mensagem',
      rot: t('O que aconteceu'),
      tipo: 'area',
      obrig: true,
      linhas: 7,
      ph: t('O que você estava fazendo, o que esperava e o que apareceu.'),
      valida: (v) => (String(v ?? '').trim().length < 5 ? t('Escreva um pouco mais sobre o que aconteceu.') : ''),
    },
    {
      k: 'contato',
      rot: t('Seu e-mail para resposta'),
      ph: 'voce@exemplo.com',
      auto: 'email',
      dica: t('Opcional.'),
      larg: 'g',
    },
  ]
}

export async function enviaSuporte(p: PedidoSuporte): Promise<void> {
  await api('/api/suporte', {
    method: 'POST',
    body: { assunto: p.assunto, mensagem: p.mensagem.trim(), contato: p.contato.trim(), contexto: contexto() },
  })
  aviso(t('Mensagem enviada. Obrigado!'), 'ok')
}

export function abrirSuporte(pre: Partial<PedidoSuporte> = {}, origem?: Element | null): void {
  const valor: PedidoSuporte = {
    assunto: pre.assunto ?? ASSUNTOS[0],
    mensagem: pre.mensagem ?? '',
    contato: pre.contato ?? '',
  }
  formulario(t('Falar com o suporte'), camposSuporte(), valor, {
    rotSalvar: t('Enviar'),
    rotOcupado: t('Enviando…'),
    espera: true,
    origem,
    intro: (
      <>
        {frase(t('Quer ajudar a manter o Grimório no ar? <1>Apoie o projeto</1>.'), [
          (x) => (
            <a href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
              {x}
            </a>
          ),
        ])}
      </>
    ),
    salvar: enviaSuporte,
  })
}
