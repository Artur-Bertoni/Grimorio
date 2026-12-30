import { juntaLista } from '@/shared/lib/text'
import { t } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { FormDaConta } from './account-form'

/* ---------- REGRAS ---------- */

export const DICA_SENHA = () => t('8 caracteres ou mais. Uma frase fácil de lembrar funciona bem.')

export function faltaNaSenha(s: string, login = ''): string[] {
  const f: string[] = []
  if (Array.from(s).length < 8) f.push(t('ter 8 caracteres ou mais'))
  const lg = login.trim().toLowerCase()
  if (lg !== '' && s.trim().toLowerCase() === lg) f.push(t('ser diferente do login'))
  return f
}

export function avisoDaSenha(falta: readonly string[]): string {
  return falta.length ? t('A senha precisa {{falta}}.', { falta: juntaLista(falta) }) : ''
}

export function campoDaSenhaAtual(): CampoForm {
  return { k: 'atual', rot: t('Senha atual'), tipo: 'senha', obrig: true, auto: 'current-password', larg: 'g' }
}

/* ---------- PARTE DA TELA ---------- */

function trocaSenha(login: string, semSenha: boolean, origem: Element): void {
  formulario(
    semSenha ? t('Criar uma senha') : t('Alterar a senha'),
    [
      ...(semSenha ? [] : [campoDaSenhaAtual()]),
      {
        k: 'nova',
        rot: t('Senha nova'),
        tipo: 'senha',
        obrig: true,
        larg: 'g',
        dica: DICA_SENHA(),
        valida: (v) => avisoDaSenha(faltaNaSenha(String(v ?? ''), login)),
      },
      {
        k: 'repete',
        rot: t('Repita a nova'),
        tipo: 'senha',
        obrig: true,
        larg: 'g',
        valida: (v, w) => (v === w.nova ? '' : t('As duas senhas novas não são iguais.')),
      },
    ],
    { atual: '', nova: '', repete: '' },
    {
      espera: true,
      origem,
      rotSalvar: semSenha ? t('Criar a senha') : t('Trocar a senha'),
      rotOcupado: t('Trocando…'),
      salvar: async (c) => {
        await api('/api/perfil', { method: 'PUT', body: { senhaAtual: c.atual, senhaNova: c.nova } })
        await recarregaSessao().catch(() => undefined)
        aviso(semSenha ? t('Senha criada') : t('Senha trocada'), 'ok')
      },
    },
  )
}

export function SenhaDaConta() {
  const eu = useApp((e) => e.eu)
  if (!eu) return null
  const semSenha = eu.semSenha === true
  return (
    <FormDaConta titulo="cnSenhaT">
      <h3 className="flb" id="cnSenhaT">
        {semSenha ? t('Criar uma senha') : t('Senha')}
      </h3>
      {semSenha ? (
        <p className="sm muted m0" id="cnSemSenha">
          {eu.google
            ? t('Sua conta entra pelo Google. Com uma senha, você também entra pelo login.')
            : t('Sua conta entra pelo Discord. Com uma senha, você também entra pelo login.')}
        </p>
      ) : (
        <p className="sm muted m0">{t('Ao trocar a senha, os outros aparelhos saem da conta.')}</p>
      )}
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="cnSenha"
          onClick={(e) => trocaSenha(eu.login, semSenha, e.currentTarget)}
        >
          {semSenha ? t('Criar uma senha') : t('Alterar a senha')}
        </button>
      </div>
    </FormDaConta>
  )
}
