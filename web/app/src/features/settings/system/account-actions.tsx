import { t } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { instante } from '@/shared/lib/calendar'
import { formulario } from '@/shared/forms/form'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { abrePainelSocial } from '@/features/social/social-panel'
import { pedeAmizade } from '@/features/social/social-state'
import type { AcaoDoItem } from '@/shared/ui/item-menu'
import { avisoDaSenha, DICA_SENHA, faltaNaSenha } from '@/features/settings/password'
import { falhou } from './common'

/* ---------- UMA CONTA ---------- */

export type Conta = {
  id: number
  nome: string
  login: string
  campanhas: number
  admin: boolean
  ativo: boolean
  foto?: string | null
  denuncias?: number
  apoiador?: boolean
  criadaEm?: number | null
  bloqueada?: boolean
  bloqueadaAte?: number | null
  bloqueioMotivo?: string
}

/* ---------- ACOES ---------- */

function trocaSenha(c: Conta, origem: Element): void {
  const valida = (v: unknown): string => avisoDaSenha(faltaNaSenha(typeof v === 'string' ? v : '', c.login))
  formulario(
    t('Nova senha de {{nome}}', { nome: c.nome }),
    [{ k: 'senha', rot: t('Nova senha'), tipo: 'senha', obrig: true, larg: 'g', dica: DICA_SENHA(), valida }],
    { senha: '' },
    {
      espera: true,
      origem,
      rotSalvar: t('Trocar a senha'),
      rotOcupado: t('Trocando…'),
      salvar: async (w) => {
        await api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { senha: w.senha } })
        aviso(t('Senha trocada'), 'ok')
      },
    },
  )
}

function bloqueiaConta(c: Conta, origem: Element, depois: () => void): void {
  formulario(
    t('Bloquear {{nome}}', { nome: c.nome }),
    [
      {
        k: 'ate',
        rot: t('Até quando'),
        tipo: 'data',
        comHora: true,
        minimo: Date.now(),
        larg: 'g',
        dica: t('Sem data, o bloqueio vale até você desbloquear.'),
        valida: (v) =>
          v && (instante(String(v)) ?? 0) <= Date.now() ? t('Escolha uma data que ainda não passou.') : '',
      },
      {
        k: 'motivo',
        rot: t('Motivo'),
        tipo: 'area',
        linhas: 4,
        obrig: true,
        dica: t('A pessoa lê este texto ao tentar entrar.'),
        valida: (v) => {
          const n = String(v ?? '').trim().length
          if (n < 5) return t('Escreva o motivo.')
          return n > 300 ? t('Use até 300 letras.') : ''
        },
      },
    ],
    { ate: '', motivo: '' },
    {
      espera: true,
      origem,
      intro: <p className="sm muted m0">{t('A conta sai na hora de todos os aparelhos.')}</p>,
      rotSalvar: t('Bloquear a conta'),
      rotOcupado: t('Bloqueando…'),
      salvar: async (w) => {
        await api('/api/admin/usuarios/' + c.id + '/bloqueio', {
          method: 'POST',
          body: { ate: w.ate ? instante(w.ate) : null, motivo: w.motivo },
        })
        aviso(t('Conta bloqueada'), 'ok')
        depois()
      },
    },
  )
}

async function faz(pedido: Promise<unknown>, ok: string, depois: () => void): Promise<void> {
  try {
    await pedido
    aviso(ok, 'ok')
    depois()
  } catch (e) {
    falhou(e)
  }
}

async function mudaAdmin(c: Conta, depois: () => void): Promise<void> {
  if (!c.admin) {
    const sim = await confirmar(t('Quem administra vê todas as contas, as integrações e as denúncias.'), {
      titulo: t('Tornar {{nome}} admin?', { nome: c.nome }),
      sim: t('Tornar admin'),
    })
    if (!sim) return
  }
  await faz(
    api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { admin: !c.admin } }),
    c.admin ? t('Deixou de ser admin') : t('Agora é admin'),
    depois,
  )
}

async function exclui(c: Conta, aviso2: string, depois: () => void): Promise<void> {
  const sim = await confirmar(aviso2, {
    titulo: t('Excluir a conta de {{nome}}?', { nome: c.nome }),
    sim: t('Excluir a conta'),
  })
  if (sim) await faz(api('/api/admin/usuarios/' + c.id, { method: 'DELETE' }), t('Conta excluída'), depois)
}

export function acoesDaConta(
  c: Conta,
  o: Readonly<{ eu: number | undefined; avisoDeExcluir: string; depois: () => void }>,
): (AcaoDoItem | false)[] {
  const outra = c.id !== o.eu
  return [
    outra && {
      rotulo: t('Mandar mensagem'),
      faz: (a) => abrePainelSocial(a, c.id, { id: c.id, nome: c.nome, foto: c.foto }),
    },
    outra && { rotulo: t('Adicionar amigo'), faz: () => void pedeAmizade({ id: c.id }) },
    { rotulo: t('Trocar senha'), faz: (a) => trocaSenha(c, a) },
    outra && { rotulo: c.admin ? t('Tirar admin') : t('Tornar admin'), faz: () => void mudaAdmin(c, o.depois) },
    outra &&
      !c.admin &&
      !!c.bloqueada && {
        rotulo: t('Desbloquear'),
        faz: () =>
          void faz(
            api('/api/admin/usuarios/' + c.id + '/bloqueio', { method: 'DELETE' }),
            t('Conta desbloqueada'),
            o.depois,
          ),
      },
    outra &&
      !c.admin && {
        rotulo: c.bloqueada ? t('Mudar o bloqueio') : t('Bloquear'),
        perigo: true,
        faz: (a) => bloqueiaConta(c, a, o.depois),
      },
    outra && !c.admin && { rotulo: t('Excluir'), perigo: true, faz: () => void exclui(c, o.avisoDeExcluir, o.depois) },
  ]
}
