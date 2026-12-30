import { t } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { bloqueia, lojaSocial } from './social-state'

/* ---------- DENUNCIA ---------- */

type Alvo = { id: number; nome: string }

type OndeFoi = { conversa?: boolean; grupo?: number; mensagem?: number }

function motivos(): [string, string][] {
  return [
    ['', t('Escolha o motivo')],
    ['ofensa', t('Ofensas ou assédio')],
    ['odio', t('Discurso de ódio ou preconceito')],
    ['ameaca', t('Ameaça ou violência')],
    ['menor', t('Risco a criança ou adolescente')],
    ['sexual', t('Conteúdo sexual indesejado')],
    ['golpe', t('Golpe, spam ou venda')],
    ['falsa', t('Finge ser outra pessoa')],
    ['perfil', t('Foto, nome ou texto impróprio no perfil')],
    ['outro', t('Outro motivo')],
  ]
}

function anexos(daMensagem: boolean): [string, string][] {
  return daMensagem
    ? [
        ['1', t('Só esta mensagem')],
        ['10', t('Esta e as 9 anteriores')],
        ['30', t('Esta e as 29 anteriores')],
      ]
    : [
        ['0', t('Nenhuma')],
        ['10', t('As 10 últimas')],
        ['30', t('As 30 últimas')],
      ]
}

function depois(alvo: Alvo): void {
  if (lojaSocial.get().bloqueados.some((b) => b.id === alvo.id)) {
    aviso(t('Denúncia enviada. A equipe vai olhar.'), 'ok')
    return
  }
  avisoAcao(
    t('Denúncia enviada. A equipe vai olhar.'),
    t('Bloquear {{nome}}', { nome: alvo.nome }),
    () => void bloqueia(alvo.id),
    { tipo: 'ok', duracao: 9000 },
  )
}

export function abreDenuncia(alvo: Alvo, onde: OndeFoi, origem?: Element | null): void {
  const daMensagem = onde.mensagem !== undefined
  const campos: CampoForm[] = [
    {
      k: 'tipo',
      rot: t('O que aconteceu'),
      tipo: 'sel',
      obrig: true,
      larg: 'g',
      ops: motivos(),
      valida: (v) => (v ? '' : t('Escolha o motivo.')),
    },
    {
      k: 'texto',
      rot: t('Conte mais'),
      tipo: 'area',
      linhas: 4,
      ph: t('Opcional'),
      valida: (v) => (String(v ?? '').length > 2000 ? t('Use até 2000 letras.') : ''),
    },
  ]
  if (daMensagem || onde.conversa)
    campos.push({
      k: 'quantas',
      rot: t('Mensagens anexadas'),
      tipo: 'sel',
      larg: 'g',
      ops: anexos(daMensagem),
      dica: t('Só as mensagens que você anexar podem ser lidas pela equipe.'),
    })
  formulario(
    t('Denunciar {{nome}}', { nome: alvo.nome }),
    campos,
    { tipo: '', texto: '', quantas: daMensagem ? '10' : '0' },
    {
      espera: true,
      origem,
      intro: <p className="sm muted m0">{t('A pessoa não fica sabendo que foi você.')}</p>,
      rotSalvar: t('Enviar a denúncia'),
      rotOcupado: t('Enviando…'),
      salvar: async (c) => {
        await api('/api/usuarios/' + alvo.id + '/denuncia', {
          method: 'POST',
          body: {
            tipo: c.tipo,
            texto: c.texto,
            grupo: onde.grupo,
            mensagem: onde.mensagem,
            quantas: Number(c.quantas) || 0,
          },
        })
        depois(alvo)
      },
    },
  )
}
