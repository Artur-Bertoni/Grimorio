import { useEffect, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaApp } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { MASCARA, falhou } from './common'

type Config = {
  iaConfigurada?: boolean
  iaModelo?: string
  suporteEmail?: string
  emailProvedor?: string
  smtpHost?: string
  smtpPorta?: string | number
  smtpUsuario?: string
  smtpRemetente?: string
  smtpSenhaSalva?: boolean
  emailChaveSalva?: boolean
  emailConfigurado?: boolean
}

const DICAS_EMAIL: Record<string, string> = {
  smtp: 'Gmail: smtp.gmail.com, porta 587, com senha de app. Se der "Couldn\'t connect", a hospedagem bloqueia SMTP: use Resend ou Brevo.',
  resend:
    'resend.com › API Keys › Create API Key. Sem domínio próprio, deixe o remetente vazio e use no Resend o mesmo e-mail que recebe o suporte.',
  brevo: 'brevo.com › SMTP e API › Chaves de API. Verifique o remetente em Remetentes e use o mesmo e-mail aqui.',
}

function segredo(v: string): string | null {
  return v === MASCARA ? null : v
}

type PropsSecreto = {
  id: string
  idRotulo?: string
  rotulo: string
  valor: string
  muda: (v: string) => void
  placeholder?: string
  className?: string
  hidden?: boolean
}

function CampoSecreto({ id, idRotulo, rotulo, valor, muda, placeholder, className, hidden }: Readonly<PropsSecreto>) {
  return (
    <label className={className ?? 'rotulo cresce'} id={idRotulo} hidden={hidden}>
      <span>{rotulo}</span>
      <input
        className="inp"
        id={id}
        type="password"
        autoComplete="new-password"
        placeholder={placeholder}
        value={valor}
        onChange={(e) => muda(e.target.value)}
        onFocus={(e) => {
          if (e.currentTarget.value === MASCARA) e.currentTarget.select()
        }}
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
      />
    </label>
  )
}

function Ia({ c }: Readonly<{ c: Config }>) {
  const [chave, setChave] = useState(c.iaConfigurada ? MASCARA : '')
  const [modelo, setModelo] = useState(c.iaModelo ?? '')
  const [salva, setSalva] = useState(!!c.iaConfigurada)

  async function grava(): Promise<void> {
    const k = segredo(chave)
    const corpo: Record<string, string> = { iaModelo: modelo }
    if (k !== null) corpo.iaApiKey = k
    try {
      await api('/api/admin/config', { method: 'PUT', body: corpo })
      if (k !== null) {
        const tem = !!k.trim()
        setSalva(tem)
        lojaApp.set((e) => ({ eu: e.eu ? { ...e.eu, iaConfigurada: tem } : e.eu }))
      }
      aviso('IA salva', 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  return (
    <section className="fld sis-sec" aria-labelledby="sisIaT">
      <h3 className="flb" id="sisIaT">
        IA (Anthropic)
      </h3>
      <div className="addrow">
        <CampoSecreto
          id="iaK"
          rotulo="Chave da API da Anthropic"
          placeholder="sk-ant-..."
          valor={chave}
          muda={setChave}
        />
        <label className="rotulo cresce">
          <span>Modelo</span>
          <input
            className="inp"
            id="iaM"
            placeholder="o padrão da versão"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn sec m"
          id="iaKs"
          onClick={() => {
            void grava()
          }}
        >
          Salvar
        </button>
      </div>
      <p className="sm muted" id="iaKst">
        {salva ? 'Chave salva.' : 'Nenhuma chave salva.'}
      </p>
    </section>
  )
}

function situacaoDoEmail(c: Config): string {
  const smtp = (c.emailProvedor ?? 'smtp') === 'smtp'
  const temSegredo = smtp ? c.smtpSenhaSalva : c.emailChaveSalva
  const base = c.emailConfigurado ? 'Envio configurado. ' : 'Envio não configurado. '
  if (!temSegredo) return base
  return base + 'Já há uma ' + (smtp ? 'senha' : 'chave') + ' salva.'
}

function Email({ c }: Readonly<{ c: Config }>) {
  const [f, setF] = useState({
    suporteEmail: c.suporteEmail ?? '',
    emailProvedor: c.emailProvedor || 'smtp',
    smtpHost: c.smtpHost ?? '',
    smtpPorta: String(c.smtpPorta ?? ''),
    smtpUsuario: c.smtpUsuario ?? '',
    smtpRemetente: c.smtpRemetente ?? '',
  })
  const [senha, setSenha] = useState(c.smtpSenhaSalva ? MASCARA : '')
  const [chave, setChave] = useState(c.emailChaveSalva ? MASCARA : '')
  const [estado, setEstado] = useState(situacaoDoEmail(c))
  const [testando, setTestando] = useState(false)
  const muda = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }))
  const smtp = f.emailProvedor === 'smtp'

  async function grava(): Promise<void> {
    const corpo: Record<string, string> = { ...f }
    const sn = segredo(senha)
    const ch = segredo(chave)
    if (sn !== null) corpo.smtpSenha = sn
    if (ch !== null) corpo.emailChave = ch
    try {
      await api('/api/admin/config', { method: 'PUT', body: corpo })
      aviso('E-mail salvo', 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  async function testa(): Promise<void> {
    setTestando(true)
    setEstado('Enviando o teste…')
    try {
      const r = await api<{ para?: string }>('/api/admin/suporte/teste', { method: 'POST' })
      setEstado('Teste enviado para ' + (r.para ?? '') + '. Confira também o spam.')
    } catch (e) {
      setEstado(mensagemDeErro(e) || 'Não deu.')
    } finally {
      setTestando(false)
    }
  }

  return (
    <section className="fld sis-sec" aria-labelledby="sisMailT">
      <h3 className="flb" id="sisMailT">
        E-mail
      </h3>
      <p className="sm muted m0">Para as mensagens de suporte e a redefinição de senha.</p>
      <div className="fgrid">
        <label className="rotulo fc fc-m">
          <span>E-mail que recebe o suporte</span>
          <input
            className="inp"
            id="smD"
            type="email"
            value={f.suporteEmail}
            onChange={(e) => muda('suporteEmail')(e.target.value)}
          />
        </label>
        <label className="rotulo fc fc-m">
          <span>Envio por</span>
          <select
            id="smV"
            className="inp"
            value={f.emailProvedor}
            onChange={(e) => muda('emailProvedor')(e.target.value)}
          >
            <option value="smtp">SMTP (Gmail, Outlook…)</option>
            <option value="resend">Resend (HTTPS, grátis)</option>
            <option value="brevo">Brevo (HTTPS, grátis)</option>
          </select>
        </label>
        <CampoSecreto
          id="smK"
          idRotulo="smKey"
          rotulo="Chave de API do provedor"
          className="rotulo fc fc-m"
          hidden={smtp}
          valor={chave}
          muda={setChave}
        />
        <div className="fgrid fc fc-g" id="smSmtp" hidden={!smtp}>
          <label className="rotulo fc fc-mg">
            <span>Servidor SMTP</span>
            <input
              className="inp"
              id="smH"
              placeholder="ex.: smtp.gmail.com"
              value={f.smtpHost}
              onChange={(e) => muda('smtpHost')(e.target.value)}
            />
          </label>
          <label className="rotulo fc fc-p">
            <span>Porta</span>
            <input
              className="inp"
              id="smP"
              type="number"
              value={f.smtpPorta}
              onChange={(e) => muda('smtpPorta')(e.target.value)}
            />
          </label>
          <label className="rotulo fc fc-m">
            <span>Usuário do SMTP</span>
            <input
              className="inp"
              id="smU"
              autoComplete="off"
              value={f.smtpUsuario}
              onChange={(e) => muda('smtpUsuario')(e.target.value)}
            />
          </label>
          <CampoSecreto id="smS" rotulo="Senha do SMTP" className="rotulo fc fc-m" valor={senha} muda={setSenha} />
        </div>
        <label className="rotulo fc fc-m">
          <span>Remetente</span>
          <input
            className="inp"
            id="smR"
            value={f.smtpRemetente}
            onChange={(e) => muda('smtpRemetente')(e.target.value)}
          />
        </label>
      </div>
      <div className="addrow">
        <button
          type="button"
          className="btn sec m"
          id="smOk"
          onClick={() => {
            void grava()
          }}
        >
          Salvar
        </button>
        <button
          type="button"
          className="btn fant m"
          id="smT"
          disabled={testando}
          onClick={() => {
            void testa()
          }}
        >
          Enviar e-mail de teste
        </button>
      </div>
      <p className="sm muted" id="smDica">
        {DICAS_EMAIL[f.emailProvedor] ?? ''}
      </p>
      <p className="sm muted" id="smSt" aria-live="polite">
        {estado}
      </p>
    </section>
  )
}

export function Integracoes() {
  const [c, setC] = useState<Config | null>(null)
  const [erro, setErro] = useState('')
  const [vez, setVez] = useState(0)

  useEffect(() => {
    api<Config>('/api/admin/config')
      .then(setC)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [vez])

  return (
    <>
      <p className="lead" data-monta>
        Serviços externos usados pelo Grimório. As chaves ficam só no servidor.
      </p>
      {erro && !c && (
        <ErroAoCarregar
          texto={'Não consegui ler: ' + erro}
          tentar={() => {
            setErro('')
            setVez((v) => v + 1)
          }}
        />
      )}
      {!erro && !c && <CarregandoLista />}
      {c && (
        <div data-monta>
          <Ia c={c} />
          <Email c={c} />
        </div>
      )}
    </>
  )
}
