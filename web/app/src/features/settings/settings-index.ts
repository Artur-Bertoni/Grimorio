import { t } from '@/shared/i18n/i18n'
export const TERMOS_DAS_SECOES: Readonly<Record<string, readonly string[]>> = {
  get aparencia() {
    return [
      t('Claro ou escuro'),
      t('Modo escuro'),
      t('Modo claro'),
      t('Tema'),
      t('Cores'),
      t('Tema das campanhas'),
      t('Prévia do tema'),
      t('Tema surpresa a cada entrada'),
    ]
  },
  get movimento() {
    return [
      t('Intensidade'),
      t('Épico'),
      t('Equilibrado'),
      t('Mínimo'),
      t('Desligado'),
      t('Recomendado para este aparelho'),
      t('Animações'),
      t('Efeitos'),
      t('Partículas e ambiente'),
      t('Cursor do tema'),
      t('Tremor da tela'),
      t('Clarões'),
      t('Cenas de momentos'),
      t('Dados em 3D'),
      t('Murmúrio nos grandes momentos'),
      t('Sons do mundo'),
      t('Volume'),
      t('Em segundo plano'),
      t('Pausar sons e animações'),
    ]
  },
  get notificacoes() {
    return [
      t('Neste aparelho'),
      t('Notificações neste aparelho'),
      t('O que avisar'),
      t('E-mail'),
      t('Pedidos para entrar nas suas campanhas'),
      t('Resposta aos seus pedidos de entrada'),
      t('Datas das sessões'),
      t('Pedidos de amizade'),
      t('Mensagens de amigos'),
      t('Mensagens nos grupos'),
    ]
  },
  get privacidade() {
    return [
      t('Senha'),
      t('Alterar a senha'),
      t('Verificação em duas etapas'),
      t('Cobrir palavras ofensivas'),
      t('Contar meu uso de forma anônima'),
      t('Contagem de uso'),
    ]
  },
  get tours() {
    return [
      t('Tours iniciais'),
      t('Tour inicial'),
      t('Guias'),
      t('Abas do mestre'),
      t('Abas dos jogadores'),
      t('Música medieval de fundo'),
      t('Atalhos de uma tecla'),
      t('Acessibilidade'),
    ]
  },
  get conta() {
    return [
      t('Nome na mesa'),
      t('Como a mesa te vê'),
      t('Login'),
      t('Trocar o login'),
      t('Perfil'),
      t('Foto'),
      t('Sobre você'),
      t('Sistemas que conheço'),
      t('Tema do perfil'),
      t('Mostrar todas as minhas campanhas no perfil'),
      t('Contato'),
      'WhatsApp',
      'Discord',
      'Google',
      t('E-mail'),
      t('Conquistas'),
      t('Insígnias'),
      t('Sair'),
    ]
  },
  get suporte() {
    return [t('Ajuda'), t('Relatar um problema'), t('Conte o que aconteceu')]
  },
  get sobre() {
    return [
      t('Apoie o Grimório'),
      t('Pix'),
      t('Instalar o app'),
      t('Guias para mestres'),
      t('Novidades'),
      t('Privacidade'),
      t('Termos de uso'),
      t('O site'),
    ]
  },
  get geral() {
    return [t('Identificação'), t('Nome'), t('Sistema de regras'), t('Capa'), t('Tema sugerido')]
  },
  get divulgacao() {
    return [
      t('Aparecer no Descobrir'),
      t('Descobrir'),
      t('Resumo para quem procura'),
      t('Vagas de jogadores'),
      t('Frequência'),
      t('Tema da divulgação'),
      t('Sair do Descobrir quando lotar'),
      t('Página pública'),
      t('Mostrar os resumos das sessões na página pública'),
      t('Avisos no Discord'),
      t('Endereço do webhook'),
    ]
  },
  get partes() {
    return [
      t('Biblioteca'),
      t('Visão dos jogadores'),
      t('Trilha sonora'),
      t('Iniciativa'),
      t('Momentos da mesa'),
      t('Ligar tudo'),
      t('Essencial'),
    ]
  },
  get jogadores() {
    return [
      t('Pedidos para entrar'),
      t('Quem está na campanha'),
      t('Rolagens dos jogadores'),
      t('Convidar'),
      t('Adicionar jogadores'),
      t('Link de convite'),
    ]
  },
  get avancado() {
    return [
      t('Vocabulário'),
      t('Busca'),
      t('Nome da IA'),
      t('Pacote da campanha'),
      t('Exportar'),
      t('Importar'),
      t('Substituir guia e mesa ao importar'),
      t('Zona de risco'),
      t('Apagar a campanha'),
      t('Sair desta campanha'),
    ]
  },
  get 'visao-geral'() {
    return [
      t('Pede atenção'),
      t('Serviços'),
      t('Armazenamento'),
      t('Liberar o volume'),
      t('Limite do bucket'),
      t('Espaço por campanha'),
    ]
  },
  get contas() {
    return [
      t('Procurar conta'),
      t('Contas'),
      t('Trocar senha'),
      t('Tornar admin'),
      t('Apoiador'),
      t('Bloquear conta'),
      t('Mandar mensagem'),
      t('Excluir conta'),
      t('Criada'),
    ]
  },
  get campanhas() {
    return [t('Procurar campanha'), t('Mestre'), t('Mídia'), t('Último acesso'), t('Sem mestre')]
  },
  get modelos() {
    return [t('Adicionar modelos'), t('Salvar como modelo'), t('Capa do modelo'), t('Como começar')]
  },
  get chamados() {
    return [
      t('Mensagens enviadas pelo Suporte'),
      t('Quais mensagens mostrar'),
      t('Resolvida'),
      t('Denúncias'),
      t('Ler uma conversa'),
      t('Registro de leituras'),
    ]
  },
  get integracoes() {
    return [
      t('IA (Anthropic)'),
      t('Chave da API da Anthropic'),
      t('Modelo'),
      t('E-mail'),
      t('Envio por'),
      'SMTP',
      'Resend',
      'Brevo',
      t('Remetente'),
      t('E-mail de teste'),
      'Discord',
      'Google',
      t('Client ID'),
      t('Client Secret'),
    ]
  },
  get uso() {
    return [t('Por tela'), t('Pessoas por dia'), t('Telas mais abertas')]
  },
  get bestiario() {
    return [
      t('Nível de imersão'),
      t('Eventos do jogo'),
      t('Tela cheia'),
      t('Avisos'),
      t('Janelas'),
      t('Sons'),
      t('Murmúrio'),
      t('Crítico'),
    ]
  },
}
